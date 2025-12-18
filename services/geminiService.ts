// This service now calls the backend API instead of Gemini directly
// The API key is safely stored server-side

import { ThemeConfig } from "../types";
import apiService from "./apiService";

export const generateThemeConfig = async (userPrompt: string): Promise<{ config: Partial<ThemeConfig>, imagePrompt: string }> => {
  try {
    const response = await apiService.generateTheme(userPrompt);
    return {
      config: response.config,
      imagePrompt: response.imagePrompt,
    };
  } catch (error) {
    console.error("Failed to generate theme config", error);
    throw error;
  }
};

export const generateThemeImage = async (imagePrompt: string): Promise<string> => {
  try {
    return await apiService.generateImage(imagePrompt);
  } catch (error) {
    console.error("Failed to generate image", error);
    return `https://picsum.photos/seed/${encodeURIComponent(imagePrompt)}/1080/1920`;
  }
};

export const analyzeLinkContent = async (url: string): Promise<{ title: string, description: string }> => {
  try {
    return await apiService.analyzeLink(url);
  } catch (error) {
    console.error("Failed to analyze link", error);
    return { title: "Exclusive Content", description: "Click to reveal your surprise!" };
  }
};

export const generateBannerImage = async (context: string): Promise<string> => {
  try {
    return await apiService.generateBanner(context);
  } catch (error) {
    console.error("Failed to generate banner", error);
    return `https://picsum.photos/seed/${encodeURIComponent(context)}/800/400`;
  }
};
