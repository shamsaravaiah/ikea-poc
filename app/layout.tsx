import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Dog or Cat Classifier',
  description: 'Upload an image to find out if it\'s a dog or a cat using Gemini AI',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

