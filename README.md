# Dog or Cat Classifier

A Next.js web application that uses Google's Gemini API to classify images as either a dog or a cat.

## Features

- Upload images of dogs or cats
- Real-time image preview
- AI-powered classification using Gemini API
- Beautiful, modern UI
- Confidence level display

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create `.env.local` file:**
   Create a `.env.local` file in the root directory with your Gemini API key:
   ```
   GEMINI_API_KEY=IzaSyCUx1qT9ros5ThvuEkCn0IyO-2Jul-aYY4
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```

4. **Open your browser:**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. Click "Choose Image" to select a dog or cat image
2. Preview the selected image
3. Click "Classify Image" to analyze
4. View the result with confidence level

## Tech Stack

- **Next.js 14** - React framework
- **TypeScript** - Type safety
- **Google Gemini API** - AI image classification
- **React** - UI library

## Project Structure

```
├── app/
│   ├── api/
│   │   └── classify/
│   │       └── route.ts    # API endpoint for image classification
│   ├── globals.css          # Global styles
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Main page component
├── public/                  # Static assets
├── .env.local               # Environment variables (create this)
├── next.config.js           # Next.js configuration
└── package.json             # Dependencies
```

# ikea-poc
