import { nanoid } from 'nanoid';
import { StoredCalendar, CalendarConfig, ThemeConfig, DayData } from '../types';

// In-memory storage fallback for local development
const inMemoryStorage = new Map<string, StoredCalendar>();

// Check if KV is available
const isKvAvailable = (): boolean => {
  return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
};

// Lazy load KV to avoid errors when not configured
let kvModule: any = null;
const getKv = async () => {
  if (!kvModule && isKvAvailable()) {
    const { kv } = await import('@vercel/kv');
    kvModule = kv;
  }
  return kvModule;
};

// Generate a unique share code (8 characters, URL-safe)
export function generateShareCode(): string {
  return nanoid(8);
}

// Key patterns
const calendarKey = (shareCode: string) => `calendar:${shareCode}`;

// Store a new calendar
export async function createCalendar(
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

  const kv = await getKv();
  if (kv) {
    await kv.set(calendarKey(shareCode), calendar);
  } else {
    // Fallback to in-memory storage
    console.log('Using in-memory storage (KV not configured)');
    inMemoryStorage.set(calendarKey(shareCode), calendar);
  }

  return calendar;
}

// Get a calendar by share code
export async function getCalendar(shareCode: string): Promise<StoredCalendar | null> {
  const kv = await getKv();
  if (kv) {
    return await kv.get<StoredCalendar>(calendarKey(shareCode));
  } else {
    // Fallback to in-memory storage
    return inMemoryStorage.get(calendarKey(shareCode)) || null;
  }
}

// Update an existing calendar
export async function updateCalendar(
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

  const kv = await getKv();
  if (kv) {
    await kv.set(calendarKey(shareCode), updated);
  } else {
    inMemoryStorage.set(calendarKey(shareCode), updated);
  }

  return updated;
}

// Calculate which days are available based on time-gating
export function getAvailableDays(calendar: StoredCalendar): number[] {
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

// Get unlock date for a specific day
export function getDayUnlockDate(calendar: StoredCalendar, dayId: number): Date {
  const startDate = new Date(calendar.config.startDate);
  startDate.setHours(0, 0, 0, 0);
  startDate.setDate(startDate.getDate() + dayId - 1);
  return startDate;
}
