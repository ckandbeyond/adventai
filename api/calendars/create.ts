import type { VercelRequest, VercelResponse } from '@vercel/node';
import { nanoid } from 'nanoid';

interface ThemeConfig {
  name?: string;
  title?: string;
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  fontFamily: 'sans' | 'serif';
  backgroundImageUrl?: string;
  backgroundOverlayOpacity?: number;
}

interface DayData {
  id: number;
  title: string;
  description: string;
  link: string;
  contentType: 'free' | 'paid' | 'rewarded';
  bannerUrl?: string;
  isOpen: boolean;
}

interface CalendarConfig {
  id: string;
  shareCode: string;
  startDate: string;
  timeGatingMode: 'all_available' | 'true_advent';
  defaultPriceCents: number;
  createdAt: string;
  updatedAt: string;
}

interface StoredCalendar {
  config: CalendarConfig;
  theme: ThemeConfig;
  days: DayData[];
}

interface CreateCalendarRequest {
  theme: ThemeConfig;
  days: DayData[];
  config?: Partial<CalendarConfig>;
}

// In-memory storage fallback for local development
const inMemoryStorage = new Map<string, StoredCalendar>();

// Check if Blob is available
const isBlobAvailable = (): boolean => {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
};

// Lazy load Blob to avoid errors when not configured
let blobModule: any = null;
const getBlob = async () => {
  if (!blobModule && isBlobAvailable()) {
    try {
      blobModule = await import('@vercel/blob');
    } catch (e) {
      console.log('Failed to load @vercel/blob:', e);
    }
  }
  return blobModule;
};

// Generate a unique share code (8 characters, URL-safe)
function generateShareCode(): string {
  return nanoid(8);
}

// Store a new calendar
async function createCalendar(
  theme: ThemeConfig,
  days: DayData[],
  options?: Partial<CalendarConfig>
): Promise<StoredCalendar> {
  const shareCode = generateShareCode();
  const now = new Date().toISOString();

  const config: CalendarConfig = {
    id: nanoid(),
    shareCode,
    startDate: options?.startDate || now,
    timeGatingMode: options?.timeGatingMode || 'all_available',
    defaultPriceCents: options?.defaultPriceCents || 0,
    createdAt: now,
    updatedAt: now,
  };

  const calendar: StoredCalendar = {
    config,
    theme,
    days: days.map(d => ({ ...d, isOpen: false })), // Reset open state for fans
  };

  const blob = await getBlob();
  if (blob) {
    // Store as JSON file in Blob storage
    await blob.put(`calendars/${shareCode}.json`, JSON.stringify(calendar), {
      access: 'public',
      contentType: 'application/json',
    });
  } else {
    // Fallback to in-memory storage
    console.log('Using in-memory storage (Blob not configured)');
    inMemoryStorage.set(shareCode, calendar);
  }

  return calendar;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { theme, days, config } = req.body as CreateCalendarRequest;

  if (!theme || !days || !Array.isArray(days)) {
    return res.status(400).json({ error: 'Missing required fields: theme and days' });
  }

  try {
    const calendar = await createCalendar(theme, days, config);

    return res.status(200).json({
      shareCode: calendar.config.shareCode,
      shareUrl: `${req.headers.origin || 'https://adventai.vercel.app'}/c/${calendar.config.shareCode}`,
      calendar,
    });
  } catch (error) {
    console.error('Failed to create calendar:', error);
    return res.status(500).json({ error: 'Failed to create calendar' });
  }
}
