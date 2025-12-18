import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';

// Load environment variables from .env.local for local development
dotenv.config({ path: '.env.local' });

// Curated high-quality Unsplash images by theme (vertical/portrait suitable)
const themeImages: Record<string, string[]> = {
  christmas: [
    'https://images.unsplash.com/photo-1576919228236-a097c32a5cd4?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1512389142860-9c449e58a543?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1543589077-47d81606c1bf?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1482517967863-00e15c9b44be?w=1080&h=1920&fit=crop',
  ],
  winter: [
    'https://images.unsplash.com/photo-1491002052546-bf38f186af56?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1418985991508-e47386d96a71?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1517299321609-52687d1bc55a?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1478265409131-1f65c88f965c?w=1080&h=1920&fit=crop',
  ],
  cozy: [
    'https://images.unsplash.com/photo-1515362778563-6a8d0e44bc0b?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1544457070-4cd773b4d71e?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1080&h=1920&fit=crop',
  ],
  beach: [
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1080&h=1920&fit=crop',
  ],
  neon: [
    'https://images.unsplash.com/photo-1550684376-efcbd6e3f031?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1080&h=1920&fit=crop',
  ],
  nature: [
    'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1426604966848-d7adac402bff?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?w=1080&h=1920&fit=crop',
  ],
  space: [
    'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1534796636912-3b95b3ab5986?w=1080&h=1920&fit=crop',
  ],
  sunset: [
    'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1507400492013-162706c8c05e?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1472120435266-53107fd0c44a?w=1080&h=1920&fit=crop',
  ],
  mountains: [
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?w=1080&h=1920&fit=crop',
  ],
  aurora: [
    'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1483347756197-71ef80e95f73?w=1080&h=1920&fit=crop',
  ],
  flowers: [
    'https://images.unsplash.com/photo-1490750967868-88aa4486c946?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1518882605630-8b17f94a44d2?w=1080&h=1920&fit=crop',
  ],
  rain: [
    'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1428592953211-077101b2021b?w=1080&h=1920&fit=crop',
  ],
  abstract: [
    'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1557682250-33bd709cbe85?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1558591710-4b4a1ae0f04d?w=1080&h=1920&fit=crop',
  ],
  default: [
    'https://images.unsplash.com/photo-1576919228236-a097c32a5cd4?w=1080&h=1920&fit=crop',
    'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1080&h=1920&fit=crop',
  ],
};

// Keyword mappings for better theme detection
const keywordMappings: Record<string, string> = {
  // Winter/Christmas
  'snow': 'winter', 'cold': 'winter', 'frost': 'winter', 'ice': 'winter', 'snowy': 'winter',
  'holiday': 'christmas', 'festive': 'christmas', 'xmas': 'christmas', 'santa': 'christmas',
  // Warm/Cozy
  'warm': 'cozy', 'fireplace': 'cozy', 'cabin': 'cozy', 'hygge': 'cozy', 'comfort': 'cozy',
  // Beach/Summer
  'summer': 'beach', 'tropical': 'beach', 'ocean': 'beach', 'sea': 'beach', 'palm': 'beach', 'island': 'beach',
  // Neon/Cyber
  'cyberpunk': 'neon', 'future': 'neon', 'city': 'neon', 'urban': 'neon', 'tech': 'neon', 'digital': 'neon',
  // Nature/Forest
  'forest': 'nature', 'green': 'nature', 'tree': 'nature', 'woods': 'nature', 'jungle': 'nature', 'leaf': 'nature',
  // Space/Galaxy
  'galaxy': 'space', 'stars': 'space', 'cosmic': 'space', 'nebula': 'space', 'universe': 'space', 'celestial': 'space',
  // Sunset
  'sunset': 'sunset', 'sunrise': 'sunset', 'dusk': 'sunset', 'dawn': 'sunset', 'golden hour': 'sunset',
  // Mountains
  'mountain': 'mountains', 'peak': 'mountains', 'alpine': 'mountains', 'hill': 'mountains', 'cliff': 'mountains',
  // Aurora
  'aurora': 'aurora', 'northern lights': 'aurora', 'borealis': 'aurora',
  // Flowers
  'flower': 'flowers', 'floral': 'flowers', 'rose': 'flowers', 'garden': 'flowers', 'bloom': 'flowers', 'spring': 'flowers',
  // Rain
  'rain': 'rain', 'rainy': 'rain', 'storm': 'rain', 'thunder': 'rain', 'moody': 'rain',
  // Abstract
  'abstract': 'abstract', 'gradient': 'abstract', 'minimal': 'abstract', 'geometric': 'abstract',
};

const getThemeImage = (prompt: string): string => {
  const keywords = prompt.toLowerCase();

  // First, check for direct theme matches
  for (const theme of Object.keys(themeImages)) {
    if (theme !== 'default' && keywords.includes(theme)) {
      const images = themeImages[theme];
      return images[Math.floor(Math.random() * images.length)];
    }
  }

  // Then, check keyword mappings
  for (const [keyword, theme] of Object.entries(keywordMappings)) {
    if (keywords.includes(keyword)) {
      const images = themeImages[theme];
      if (images) {
        return images[Math.floor(Math.random() * images.length)];
      }
    }
  }

  // Default to christmas for advent calendar (or abstract for non-holiday themes)
  const defaultImages = keywords.includes('modern') || keywords.includes('minimal')
    ? themeImages.abstract
    : themeImages.christmas;
  return defaultImages[Math.floor(Math.random() * defaultImages.length)];
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { prompt } = req.body;

  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid prompt' });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.log('No API key, using Unsplash fallback');
    return res.status(200).json({
      imageUrl: getThemeImage(prompt),
      source: 'unsplash'
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    // Enhance the prompt for better mobile wallpaper results
    const enhancedPrompt = `Generate a stunning, high-quality mobile phone wallpaper image (9:16 portrait aspect ratio).

Theme: ${prompt}

Requirements:
- Beautiful, professional quality artwork
- Vertical composition suitable for mobile background
- Rich colors and dramatic lighting
- Visually striking and atmospheric
- Leave some space for UI overlay elements

Generate ONLY the image, no text.`;

    console.log('Generating image with Gemini, prompt:', prompt);

    // Use gemini-2.5-flash with image output capability
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: enhancedPrompt,
      config: {
        responseModalities: ['Text', 'Image'],
      },
    });

    // Check for images in the response
    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          const base64 = part.inlineData.data;
          const mimeType = part.inlineData.mimeType || 'image/png';

          console.log('Successfully generated image with Gemini');
          return res.status(200).json({
            imageUrl: `data:${mimeType};base64,${base64}`,
            source: 'gemini-2.0-flash'
          });
        }
      }
    }

    // Fallback if no image generated
    console.log('No image in Gemini response, using fallback');
    return res.status(200).json({
      imageUrl: getThemeImage(prompt),
      source: 'unsplash',
      reason: 'no_image_in_response'
    });

  } catch (error: any) {
    console.error("Failed to generate image with Gemini:", error?.message || error);

    // Fallback to Unsplash on any error
    return res.status(200).json({
      imageUrl: getThemeImage(prompt),
      source: 'unsplash',
      fallback: true,
      error: error?.message || 'Unknown error'
    });
  }
}
