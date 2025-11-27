'use client';

import { useState, useRef } from 'react';

interface ClassificationResult {
  animal: 'dog' | 'cat' | 'unknown';
  confidence: 'high' | 'medium' | 'low';
}

export default function Home() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dropZoneRef = useRef<HTMLDivElement>(null);

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file');
      return;
    }

    // Clear old preview and results immediately
    setPreview(null);
    setResult(null);
    setError(null);
    
    // Set the new file
    setSelectedFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onload = (event) => {
      setPreview(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
      // Reset the input so the same file can be selected again if needed
      e.target.value = '';
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    // First, try to get files (from file system)
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      processFile(files[0]);
      return;
    }

    // If no files, try to get image from web (URL or HTML)
    try {
      let imageUrl: string | null = null;

      // Try to get URL from dataTransfer
      const htmlData = e.dataTransfer.getData('text/html');
      const urlData = e.dataTransfer.getData('text/uri-list');
      const textData = e.dataTransfer.getData('text/plain');

      // Extract image URL from HTML (e.g., <img src="...">)
      if (htmlData) {
        const imgMatch = htmlData.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (imgMatch) {
          imageUrl = imgMatch[1];
        }
      }

      // Use URL data if available
      if (!imageUrl && urlData) {
        imageUrl = urlData.split('\n')[0].trim();
      }

      // Use plain text if it looks like a URL
      if (!imageUrl && textData && (textData.startsWith('http://') || textData.startsWith('https://'))) {
        imageUrl = textData.trim();
      }

      // Check dataTransfer items for image URLs (async)
      if (!imageUrl && e.dataTransfer.items) {
        const urlPromises: Promise<string | null>[] = [];
        for (let i = 0; i < e.dataTransfer.items.length; i++) {
          const item = e.dataTransfer.items[i];
          if (item.kind === 'string' && (item.type === 'text/uri-list' || item.type === 'text/html')) {
            urlPromises.push(
              new Promise<string | null>((resolve) => {
                item.getAsString((str) => {
                  if (str) {
                    // Check if it's a URL
                    if (str.startsWith('http://') || str.startsWith('https://')) {
                      resolve(str.trim());
                    } else {
                      // Try to extract URL from HTML
                      const imgMatch = str.match(/<img[^>]+src=["']([^"']+)["']/i);
                      if (imgMatch) {
                        resolve(imgMatch[1]);
                      } else {
                        resolve(null);
                      }
                    }
                  } else {
                    resolve(null);
                  }
                });
              })
            );
          }
        }
        
        if (urlPromises.length > 0) {
          const urls = await Promise.all(urlPromises);
          imageUrl = urls.find(url => url !== null) || null;
        }
      }

      if (imageUrl) {
        await handleImageUrl(imageUrl);
      } else {
        setError('No image found. Please drag an image file or image from the web.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load image from web');
    }
  };

  const handleImageUrl = async (imageUrl: string) => {
    // Clear old preview and results immediately
    setPreview(null);
    setSelectedFile(null);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Fetch the image with CORS support
      const response = await fetch(imageUrl, { 
        mode: 'cors',
        credentials: 'omit'
      });
      
      if (!response.ok) {
        if (response.status === 0 || response.type === 'opaque') {
          throw new Error('CORS blocked: The image cannot be loaded due to cross-origin restrictions. Try downloading the image first, then drag it here.');
        }
        throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
      }

      const blob = await response.blob();
      
      // Check if it's an image
      if (!blob.type.startsWith('image/')) {
        throw new Error('The URL does not point to an image file');
      }

      // Convert blob to File
      const fileName = imageUrl.split('/').pop()?.split('?')[0] || 'image.jpg';
      const file = new File([blob], fileName, { type: blob.type });

      setSelectedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreview(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      if (err instanceof TypeError && err.message.includes('Failed to fetch')) {
        setError('CORS blocked: The image cannot be loaded due to cross-origin restrictions. Try downloading the image first, then drag it here.');
      } else {
        setError(err instanceof Error ? err.message : 'Failed to load image from web');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClassify = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);

      const response = await fetch('/api/classify', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to classify image');
      }

      const data: ClassificationResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🐾 Dog or Cat Classifier</h1>
      <p className="subtitle">Upload an image or drag from the web to find out if it&apos;s a dog or a cat!</p>

      <div className="upload-section">
        <div
          ref={dropZoneRef}
          className={`drop-zone ${isDragging ? 'dragging' : ''} ${preview ? 'has-preview' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            id="imageInput"
            className="imageInput"
            accept="image/*"
            onChange={handleFileChange}
          />
          {preview ? (
            <div className="preview-container">
              <img src={preview} alt="Preview" />
              <div className="change-image-text">Click or drag to change image</div>
            </div>
          ) : (
            <div className="drop-zone-content">
              <div className="drop-zone-icon">📁</div>
              <div className="drop-zone-text">
                <strong>Drag and drop your image here</strong>
                <span>from your computer or the web, or click to browse</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <button
        className="classify-btn"
        onClick={handleClassify}
        disabled={!selectedFile || loading}
      >
        {loading ? 'Classifying...' : 'Classify Image'}
      </button>

      {loading && (
        <div className="loading">Analyzing image...</div>
      )}

      {error && (
        <div className="result-container result-unknown" style={{ color: 'red' }}>
          Error: {error}
        </div>
      )}

      {result && (
        <div className={`result-container ${
          result.animal === 'dog' ? 'result-dog' :
          result.animal === 'cat' ? 'result-cat' :
          'result-unknown'
        }`}>
          <div>
            {result.animal === 'dog' && <div>🐕 It&apos;s a DOG!</div>}
            {result.animal === 'cat' && <div>🐱 It&apos;s a CAT!</div>}
            {result.animal === 'unknown' && (
              <div>❓ Unknown - Could not identify as dog or cat</div>
            )}
            <div className="confidence">Confidence: {result.confidence}</div>
          </div>
        </div>
      )}
    </div>
  );
}

