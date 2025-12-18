import type { VercelRequest, VercelResponse } from '@vercel/node';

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

// Get a calendar by share code
async function getCalendar(shareCode: string): Promise<StoredCalendar | null> {
  const blob = await getBlob();
  if (blob) {
    try {
      // List blobs to find our calendar
      const { blobs } = await blob.list({ prefix: `calendars/${shareCode}.json` });
      if (blobs.length === 0) return null;

      // Fetch the blob content
      const response = await fetch(blobs[0].url);
      if (!response.ok) return null;

      return await response.json() as StoredCalendar;
    } catch (e) {
      console.log('Failed to get calendar from Blob:', e);
      return null;
    }
  } else {
    // Fallback to in-memory storage
    return inMemoryStorage.get(shareCode) || null;
  }
}

// Calculate which days are available based on time-gating
function getAvailableDays(calendar: StoredCalendar): number[] {
  if (calendar.config.timeGatingMode === 'all_available') {
    return calendar.days.map(d => d.id);
  }

  // True advent mode: Day N unlocks on startDate + (N-1) days
  const startDate = new Date(calendar.config.startDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  startDate.setHours(0, 0, 0, 0);

  const daysSinceStart = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));

  return calendar.days
    .filter(d => d.id <= daysSinceStart + 1)
    .map(d => d.id);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { code } = req.query;

  if (!code || typeof code !== 'string') {
    return res.status(400).json({ error: 'Missing share code' });
  }

  try {
    const calendar = await getCalendar(code);

    if (!calendar) {
      return res.status(404).json({ error: 'Calendar not found' });
    }

    const availableDays = getAvailableDays(calendar);
    const configuredDays = calendar.days.filter(d => d.link && d.link.trim() !== '').length;

    return res.status(200).json({
      config: calendar.config,
      theme: calendar.theme,
      days: calendar.days,
      meta: {
        totalDays: calendar.days.length,
        configuredDays,
        availableToday: availableDays.length,
        availableDayIds: availableDays,
      },
    });
  } catch (error) {
    console.error('Failed to get calendar:', error);
    return res.status(500).json({ error: 'Failed to get calendar' });
  }
}
