import { createHash } from 'crypto';

export type PeopleStats = {
  views: number;
  visitors: string[];
  paths: Record<string, number>;
  sources: Record<string, number>;
  excludedCloud: number;
  excludedOutdated: number;
};

export type DayStats = {
  beacons: number;
  unique: number;
  bots: number;
  previews: number;
  scripts: number;
  visitors: string[];
  paths: Record<string, number>;
  named: Record<string, number>;
  /** Missing on days before likely readers were counted separately. */
  people?: PeopleStats;
};

export const SKIP_COOKIE = 'memo_skip_count';
export const skipCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 400,
};

export function emptyPeople(): PeopleStats {
  return { views: 0, visitors: [], paths: {}, sources: {}, excludedCloud: 0, excludedOutdated: 0 };
}

/** Add one to a tally, ignoring new keys once it holds 500. */
export function addCount(tally: Record<string, number>, key: string): void {
  if (Object.hasOwn(tally, key)) tally[key] += 1;
  else if (Object.keys(tally).length < 500) tally[key] = 1;
}

const EMPTY: DayStats = {
  beacons: 0,
  unique: 0,
  bots: 0,
  previews: 0,
  scripts: 0,
  visitors: [],
  paths: {},
  named: {},
};

export function todayUTC(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function getVisitStore() {
  try {
    const { getStore } = await import('@netlify/blobs');
    return getStore({ name: 'visits', consistency: 'strong' });
  } catch {
    return null;
  }
}

export function hashVisitor(ip: string, ua: string, day: string): string {
  const salt = process.env.VISIT_SALT || 'madison-memo-visits';
  return createHash('sha256').update(`${salt}|${day}|${ip}|${ua}`).digest('hex').slice(0, 12);
}

export function emptyDay(): DayStats {
  return {
    ...EMPTY,
    visitors: [],
    paths: {},
    named: {},
  };
}

export async function readDay(day: string): Promise<DayStats> {
  const store = await getVisitStore();
  if (!store) return emptyDay();
  try {
    const data = await store.get(day, { type: 'json' });
    if (!data || typeof data !== 'object') return emptyDay();
    return { ...emptyDay(), ...(data as Partial<DayStats>) };
  } catch {
    return emptyDay();
  }
}

export async function writeDay(day: string, stats: DayStats): Promise<void> {
  const store = await getVisitStore();
  if (!store) return;
  try {
    await store.setJSON(day, { ...stats, visitors: stats.visitors.slice(-2000) });
  } catch {
    // Local dev and missing Blobs config should not break page loads
  }
}

export async function readRecentDays(n = 30): Promise<{ day: string; stats: DayStats }[]> {
  const store = await getVisitStore();
  if (!store) return [];

  const out: { day: string; stats: DayStats }[] = [];
  const now = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    try {
      const data = await store.get(key, { type: 'json' });
      if (data && typeof data === 'object') {
        out.push({ day: key, stats: { ...emptyDay(), ...(data as Partial<DayStats>) } });
      }
    } catch {
      // skip unreadable days
    }
  }
  return out;
}
