import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import * as dotenv from 'dotenv';

// Load environment variables from .env.local for local development
dotenv.config({ path: '.env.local' });

const themeSchema = {
  type: SchemaType.OBJECT,
  properties: {
    primaryColor: { type: SchemaType.STRING, description: "A vibrant hex color for buttons and key UI elements. Must have good contrast." },
    secondaryColor: { type: SchemaType.STRING, description: "A complementary hex color for calendar window backgrounds. Should work well with primaryColor." },
    textColor: { type: SchemaType.STRING, description: "A hex color for text that ensures excellent readability. Use #ffffff for dark themes, #1a1a2e for light themes." },
    fontFamily: { type: SchemaType.STRING, description: "Either 'sans' for modern/playful themes or 'serif' for elegant/classic themes." },
    imagePrompt: { type: SchemaType.STRING, description: "A detailed, artistic prompt for generating a stunning mobile wallpaper background. Include style, mood, lighting, and specific visual elements." },
  },
  required: ["primaryColor", "secondaryColor", "textColor", "fontFamily", "imagePrompt"],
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
    console.error('GEMINI_API_KEY is not set');
    return res.status(500).json({ error: 'API key not configured' });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: themeSchema,
      },
    });

    const result = await model.generateContent(`You are an expert UI/UX designer creating a beautiful theme for a mobile advent calendar app.

Theme concept: "${prompt}"

Design Requirements:
1. PRIMARY COLOR: Choose a bold, eye-catching color that captures the theme's essence. This is used for buttons and interactive elements.
2. SECONDARY COLOR: Pick a complementary color for the calendar day windows/cards. It should harmonize with the primary color.
3. TEXT COLOR: Ensure maximum readability. Use white (#ffffff) for dark/rich backgrounds, or dark (#1a1a2e) for light backgrounds.
4. FONT: Use 'serif' for elegant, traditional, or sophisticated themes. Use 'sans' for modern, playful, or tech themes.
5. IMAGE PROMPT: Create a detailed prompt for generating a breathtaking 9:16 mobile wallpaper. Include:
   - Art style (e.g., "digital art", "watercolor", "3D render", "photograph")
   - Mood and atmosphere (e.g., "magical", "cozy", "ethereal", "vibrant")
   - Lighting (e.g., "golden hour", "soft glow", "neon lights", "moonlit")
   - Specific visual elements that match the theme
   - Ensure it would work well as a background (not too busy, good contrast areas)

Make the colors rich and saturated. Avoid dull or muddy colors. The theme should feel premium and polished.

Return as JSON.`);

    const data = JSON.parse(result.response.text() || "{}");

    return res.status(200).json({
      config: {
        name: prompt,
        primaryColor: data.primaryColor,
        secondaryColor: data.secondaryColor,
        textColor: data.textColor,
        fontFamily: data.fontFamily as 'sans' | 'serif',
        backgroundOverlayOpacity: 0.3,
      },
      imagePrompt: data.imagePrompt,
    });
  } catch (error) {
    console.error("Failed to generate theme config", error);

    // Enhanced fallback themes
    const fallbackThemes: Record<string, any> = {
      christmas: { primaryColor: "#d4403a", secondaryColor: "#1a472a", textColor: "#ffffff", fontFamily: "serif", imagePrompt: "Magical Christmas scene with softly glowing ornaments, pine branches dusted with snow, warm golden bokeh lights in background, cozy winter atmosphere, digital art style, 9:16 mobile wallpaper" },
      winter: { primaryColor: "#4a90d9", secondaryColor: "#1a2744", textColor: "#ffffff", fontFamily: "sans", imagePrompt: "Serene winter landscape with snow-covered mountains, northern lights dancing in deep blue sky, crystalline snowflakes, ethereal and peaceful mood, digital painting, 9:16 mobile wallpaper" },
      cozy: { primaryColor: "#e07c4c", secondaryColor: "#2d2418", textColor: "#f5f0e8", fontFamily: "serif", imagePrompt: "Cozy cabin interior with warm fireplace glow, soft blankets, steaming hot cocoa, fairy lights, hygge atmosphere, warm amber lighting, watercolor style, 9:16 mobile wallpaper" },
      cyberpunk: { primaryColor: "#ff00ff", secondaryColor: "#0a0a1a", textColor: "#00ffff", fontFamily: "sans", imagePrompt: "Futuristic cyberpunk cityscape with neon pink and cyan lights, rain-slicked streets reflecting holographic signs, dark atmospheric mood, synthwave aesthetic, 9:16 mobile wallpaper" },
      beach: { primaryColor: "#ff6b4a", secondaryColor: "#1a4d5c", textColor: "#ffffff", fontFamily: "sans", imagePrompt: "Tropical sunset beach scene with palm trees silhouetted against orange and pink sky, gentle waves, warm golden hour lighting, paradise vibes, 9:16 mobile wallpaper" },
      space: { primaryColor: "#9d4edd", secondaryColor: "#0d0221", textColor: "#ffffff", fontFamily: "sans", imagePrompt: "Deep space nebula with swirling purple and blue cosmic clouds, distant stars and galaxies, mysterious and awe-inspiring, high detail digital art, 9:16 mobile wallpaper" },
      default: { primaryColor: "#6366f1", secondaryColor: "#1e1e2f", textColor: "#ffffff", fontFamily: "sans", imagePrompt: "Abstract gradient background with soft purple and indigo tones, subtle geometric patterns, modern and elegant, minimal design, 9:16 mobile wallpaper" },
    };

    const promptLower = prompt.toLowerCase();
    let matchedTheme = 'default';

    for (const key of Object.keys(fallbackThemes)) {
      if (key !== 'default' && promptLower.includes(key)) {
        matchedTheme = key;
        break;
      }
    }

    // Check additional keywords
    if (matchedTheme === 'default') {
      if (promptLower.includes('neon') || promptLower.includes('future') || promptLower.includes('cyber')) {
        matchedTheme = 'cyberpunk';
      } else if (promptLower.includes('snow') || promptLower.includes('cold') || promptLower.includes('ice')) {
        matchedTheme = 'winter';
      } else if (promptLower.includes('warm') || promptLower.includes('cabin') || promptLower.includes('fire')) {
        matchedTheme = 'cozy';
      } else if (promptLower.includes('ocean') || promptLower.includes('tropical') || promptLower.includes('summer')) {
        matchedTheme = 'beach';
      } else if (promptLower.includes('galaxy') || promptLower.includes('stars') || promptLower.includes('cosmic')) {
        matchedTheme = 'space';
      } else if (promptLower.includes('holiday') || promptLower.includes('festive') || promptLower.includes('xmas')) {
        matchedTheme = 'christmas';
      }
    }

    const theme = fallbackThemes[matchedTheme];

    return res.status(200).json({
      config: {
        name: prompt,
        primaryColor: theme.primaryColor,
        secondaryColor: theme.secondaryColor,
        textColor: theme.textColor,
        fontFamily: theme.fontFamily,
        backgroundOverlayOpacity: 0.3,
      },
      imagePrompt: theme.imagePrompt,
      fallback: true,
    });
  }
}
