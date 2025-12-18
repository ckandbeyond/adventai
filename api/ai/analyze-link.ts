import type { VercelRequest, VercelResponse } from '@vercel/node';
import { GoogleGenerativeAI } from "@google/generative-ai";
import * as dotenv from 'dotenv';

// Load environment variables from .env.local for local development
dotenv.config({ path: '.env.local' });

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { url } = req.body;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid URL' });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY not configured');
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent(`Analyze this URL: ${url}.
      I need a short, catchy title (max 5 words) and a fun description (max 20 words) for an advent calendar reveal.
      If the URL is a video, describe the video content. If it's a product, describe the item.

      Return ONLY a raw JSON object with the following structure, do not include markdown formatting:
      {
        "title": "string",
        "description": "string"
      }`);

    let text = result.response.text() || "{}";
    // Strip markdown code blocks if present
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();

    const data = JSON.parse(text);
    return res.status(200).json(data);
  } catch (error) {
    console.error("Failed to analyze link", error);
    return res.status(200).json({
      title: "Exclusive Content",
      description: "Click to reveal your surprise!",
      fallback: true
    });
  }
}
