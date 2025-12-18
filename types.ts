export type ContentType = 'free' | 'paid' | 'rewarded';

export interface DayData {
  id: number;
  isOpen: boolean; // Persisted for fans
  contentType: ContentType;
  title: string;
  link: string;
  description: string;
  bannerUrl?: string; // Custom header image for the modal
  imageUrl?: string; // Optional custom image for the window cover
}

export interface ThemeConfig {
  name: string;
  title: string; // Display title of the app
  primaryColor: string; // Button backgrounds, highlights
  secondaryColor: string; // Window backgrounds
  textColor: string;
  fontFamily: 'sans' | 'serif';
  backgroundImageUrl?: string; // Generated or preset
  backgroundOverlayOpacity: number;
}

export interface AppState {
  mode: 'creator' | 'fan';
  days: DayData[];
  theme: ThemeConfig;
}

// Calendar configuration for server-side storage
export interface CalendarConfig {
  id: string;
  shareCode: string;
  startDate: string; // ISO date string
  timeGatingMode: 'all_available' | 'true_advent';
  defaultPriceCents: number; // Default price in cents (0 for free)
  createdAt: string;
  updatedAt: string;
}

// Full calendar data stored in KV
export interface StoredCalendar {
  config: CalendarConfig;
  theme: ThemeConfig;
  days: DayData[];
}

// API response for fetching a calendar
export interface CalendarResponse {
  config: CalendarConfig;
  theme: ThemeConfig;
  days: DayData[];
  meta: {
    totalDays: number;
    configuredDays: number;
    availableToday: number;
  };
}