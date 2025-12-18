// API service for calling backend endpoints
// This replaces direct Gemini API calls with secure backend calls

const API_BASE = '/api';

interface ThemeConfigResponse {
  config: {
    name: string;
    primaryColor: string;
    secondaryColor: string;
    textColor: string;
    fontFamily: 'sans' | 'serif';
    backgroundOverlayOpacity: number;
  };
  imagePrompt: string;
}

interface ImageResponse {
  imageUrl: string;
  fallback?: boolean;
  error?: string;
}

interface LinkAnalysisResponse {
  title: string;
  description: string;
  fallback?: boolean;
}

export const apiService = {
  async generateTheme(prompt: string): Promise<ThemeConfigResponse> {
    const response = await fetch(`${API_BASE}/ai/generate-theme`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to generate theme');
    }

    return response.json();
  },

  async generateImage(prompt: string): Promise<string> {
    const response = await fetch(`${API_BASE}/ai/generate-image`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      throw new Error('Failed to generate image');
    }

    const data: ImageResponse = await response.json();
    return data.imageUrl;
  },

  async analyzeLink(url: string): Promise<LinkAnalysisResponse> {
    const response = await fetch(`${API_BASE}/ai/analyze-link`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
    });

    if (!response.ok) {
      throw new Error('Failed to analyze link');
    }

    return response.json();
  },

  async generateBanner(context: string): Promise<string> {
    const response = await fetch(`${API_BASE}/ai/generate-banner`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ context }),
    });

    if (!response.ok) {
      throw new Error('Failed to generate banner');
    }

    const data: ImageResponse = await response.json();
    return data.imageUrl;
  },

  // Calendar API methods
  async createCalendar(theme: any, days: any[], config?: any): Promise<{
    shareCode: string;
    shareUrl: string;
    calendar: any;
  }> {
    const response = await fetch(`${API_BASE}/calendars/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ theme, days, config }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create calendar');
    }

    return response.json();
  },

  async getCalendar(shareCode: string): Promise<{
    config: any;
    theme: any;
    days: any[];
    meta: {
      totalDays: number;
      configuredDays: number;
      availableToday: number;
      availableDayIds: number[];
    };
  } | null> {
    const response = await fetch(`${API_BASE}/calendars/${shareCode}`);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      throw new Error('Failed to get calendar');
    }

    return response.json();
  },

  async updateCalendar(shareCode: string, updates: {
    theme?: any;
    days?: any[];
    config?: any;
  }): Promise<{ success: boolean; calendar: any }> {
    const response = await fetch(`${API_BASE}/calendars/update`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shareCode, ...updates }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update calendar');
    }

    return response.json();
  },
};

export default apiService;
