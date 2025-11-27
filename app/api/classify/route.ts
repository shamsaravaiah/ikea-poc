import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'IzaSyCUx1qT9ros5ThvuEkCn0IyO-2Jul-aYY4';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No image file provided' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const mimeType = file.type || 'image/jpeg';

    // Validate mime type
    if (!mimeType.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload an image.' },
        { status: 400 }
      );
    }

    // Convert to base64
    const base64Image = buffer.toString('base64');

    // Get the generative model - using gemini-1.5-flash (reliable and widely available)
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Create prompt
    const prompt = `Analyze this image and determine if it contains a dog or a cat. 
    Respond with ONLY a JSON object in this exact format:
    {
      "animal": "dog" or "cat",
      "confidence": "high" or "medium" or "low"
    }
    If the image does not contain a dog or cat, set animal to "unknown".`;

    // Generate content with proper image format
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType: mimeType
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();

    // Try to parse JSON from response
    let jsonResponse;
    try {
      // Extract JSON from response (in case there's extra text)
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        jsonResponse = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      // Fallback: try to determine from text
      const lowerText = text.toLowerCase();
      if (lowerText.includes('dog')) {
        jsonResponse = { animal: 'dog', confidence: 'medium' };
      } else if (lowerText.includes('cat')) {
        jsonResponse = { animal: 'cat', confidence: 'medium' };
      } else {
        jsonResponse = { animal: 'unknown', confidence: 'low' };
      }
    }

    return NextResponse.json(jsonResponse);
  } catch (error) {
    console.error('Error classifying image:', error);
    return NextResponse.json(
      {
        error: 'Classification service is down. Please try again later.'
      },
      { status: 503 }
    );
  }
}

