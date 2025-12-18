import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenAI } from '@google/genai';
import * as dotenv from 'dotenv';

// Load environment variables from .env.local for local development
dotenv.config({ path: '.env.local' });

// Curated banner images by category
const bannerImages: Record<string, string[]> = {
  video: [
    'https://images.unsplash.com/photo-1536240478700-b869070f9279?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?w=800&h=400&fit=crop',
  ],
  music: [
    'https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=800&h=400&fit=crop',
  ],
  recipe: [
    'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=800&h=400&fit=crop',
  ],
  gift: [
    'https://images.unsplash.com/photo-1513885535751-8b9238bd345a?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=800&h=400&fit=crop',
  ],
  discount: [
    'https://images.unsplash.com/photo-1607083206869-4c7672e72a8a?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&h=400&fit=crop',
  ],
  article: [
    'https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&h=400&fit=crop',
  ],
  surprise: [
    'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=800&h=400&fit=crop',
  ],
  default: [
    'https://images.unsplash.com/photo-1482517967863-00e15c9b44be?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1512389142860-9c449e58a543?w=800&h=400&fit=crop',
  ],
};

const getFallbackBanner = (context: string): string => {
  const keywords = context.toLowerCase();

  if (keywords.includes('video') || keywords.includes('youtube') || keywords.includes('watch')) {
    return bannerImages.video[Math.floor(Math.random() * bannerImages.video.length)];
  }
  if (keywords.includes('music') || keywords.includes('song') || keywords.includes('spotify') || keywords.includes('playlist')) {
    return bannerImages.music[Math.floor(Math.random() * bannerImages.music.length)];
  }
  if (keywords.includes('recipe') || keywords.includes('cook') || keywords.includes('food') || keywords.includes('bake')) {
    return bannerImages.recipe[Math.floor(Math.random() * bannerImages.recipe.length)];
  }
  if (keywords.includes('gift') || keywords.includes('present') || keywords.includes('shop')) {
    return bannerImages.gift[Math.floor(Math.random() * bannerImages.gift.length)];
  }
  if (keywords.includes('discount') || keywords.includes('sale') || keywords.includes('deal') || keywords.includes('coupon')) {
    return bannerImages.discount[Math.floor(Math.random() * bannerImages.discount.length)];
  }
  if (keywords.includes('article') || keywords.includes('blog') || keywords.includes('read') || keywords.includes('story')) {
    return bannerImages.article[Math.floor(Math.random() * bannerImages.article.length)];
  }
  if (keywords.includes('surprise') || keywords.includes('secret') || keywords.includes('reveal')) {
    return bannerImages.surprise[Math.floor(Math.random() * bannerImages.surprise.length)];
  }

  return bannerImages.default[Math.floor(Math.random() * bannerImages.default.length)];
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { context } = req.body;

  if (!context || typeof context !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid context' });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.log('No API key, using curated fallback');
    return res.status(200).json({
      imageUrl: getFallbackBanner(context),
      source: 'unsplash'
    });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    // Create an enhanced prompt for banner generation
    const bannerPrompt = `Create a beautiful header banner image for: "${context}".
Style: Modern, clean, visually appealing.
Aspect ratio: Wide banner (16:9).
Make it colorful and eye-catching but not too busy.
Professional quality, suitable for a web/app header.`;

    const response = await ai.models.generateImages({
      model: 'imagen-4.0-generate-001',
      prompt: bannerPrompt,
      config: {
        numberOfImages: 1,
        aspectRatio: '16:9', // Wide banner format
      },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
      const imageData = response.generatedImages[0].image;

      if (imageData?.imageBytes) {
        const base64 = imageData.imageBytes;
        const mimeType = imageData.mimeType || 'image/png';

        return res.status(200).json({
          imageUrl: `data:${mimeType};base64,${base64}`,
          source: 'imagen-4'
        });
      }
    }

    // Fallback if no image generated
    console.log('No banner generated by Imagen 4, using fallback');
    return res.status(200).json({
      imageUrl: getFallbackBanner(context),
      source: 'unsplash'
    });

  } catch (error) {
    console.error("Failed to generate banner with Imagen 4:", error);

    // Fallback to curated images
    return res.status(200).json({
      imageUrl: getFallbackBanner(context),
      source: 'unsplash',
      fallback: true
    });
  }
}
