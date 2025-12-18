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

interface UpdateCalendarRequest {
  shareCode: string;
  theme?: ThemeConfig;
  days?: DayData[];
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

// Update an existing calendar
async function updateCalendar(
  shareCode: string,
  updates: {
    theme?: ThemeConfig;
    days?: DayData[];
    config?: Partial<CalendarConfig>;
  }
): Promise<StoredCalendar | null> {
  const existing = await getCalendar(shareCode);
  if (!existing) return null;

  const updated: StoredCalendar = {
    config: {
      ...existing.config,
      ...updates.config,
      updatedAt: new Date().toISOString(),
    },
    theme: updates.theme || existing.theme,
    days: updates.days ? updates.days.map(d => ({ ...d, isOpen: false })) : existing.days,
  };

  const blob = await getBlob();
  if (blob) {
    // Store as JSON file in Blob storage (overwrites existing)
    await blob.put(`calendars/${shareCode}.json`, JSON.stringify(updated), {
      access: 'public',
      contentType: 'application/json',
    });
  } else {
    inMemoryStorage.set(shareCode, updated);
  }

  return updated;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'PUT') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { shareCode, theme, days, config } = req.body as UpdateCalendarRequest;

  if (!shareCode) {
    return res.status(400).json({ error: 'Missing share code' });
  }

  try {
    // Check if calendar exists
    const existing = await getCalendar(shareCode);
    if (!existing) {
      console.log(`Calendar not found: ${shareCode}`);
      return res.status(404).json({ error: 'Calendar not found', shareCode });
    }

    const updated = await updateCalendar(shareCode, { theme, days, config });

    if (!updated) {
      console.log(`Failed to update calendar: ${shareCode}`);
      return res.status(500).json({ error: 'Failed to update calendar', shareCode });
    }

    return res.status(200).json({
      success: true,
      calendar: updated,
    });
  } catch (error) {
    console.error('Failed to update calendar:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return res.status(500).json({ error: 'Failed to update calendar', details: errorMessage });
  }
}
