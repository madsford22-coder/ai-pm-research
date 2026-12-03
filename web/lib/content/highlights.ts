import fs from 'fs';
import path from 'path';

export type HighlightSlot = 'strategic' | 'underrepresented' | 'product';

export interface Highlight {
  slot: HighlightSlot;
  source: string;
  headline: string;
  why: string;
  url: string;
  date: string;
  issueUrl: string;
}

export interface MonthlySnapshot {
  month: string; // YYYY-MM
  monthLabel: string; // "December"
  highlights: Highlight[];
}

const SLOTS: HighlightSlot[] = ['strategic', 'underrepresented', 'product'];

function highlightsDir(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'updates', 'highlights'),
    path.resolve(process.cwd(), '..', 'updates', 'highlights'),
  ];
  return candidates.find((d) => fs.existsSync(d)) ?? null;
}

function readMonth(dir: string, file: string): Record<string, any> | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  } catch {
    return null;
  }
}

/**
 * Latest month's three highlights. If the latest month is missing a slot
 * (early in the month), that slot is filled from the previous month.
 */
export function getMonthlySnapshot(): MonthlySnapshot | null {
  const dir = highlightsDir();
  if (!dir) return null;
  const files = fs
    .readdirSync(dir)
    .filter((f) => /^\d{4}-\d{2}\.json$/.test(f))
    .sort()
    .reverse();
  if (files.length === 0) return null;

  const months = files.slice(0, 2).map((f) => readMonth(dir, f)).filter(Boolean) as Record<string, any>[];
  if (months.length === 0) return null;

  const highlights: Highlight[] = [];
  for (const slot of SLOTS) {
    const pick = months.map((m) => m[slot]).find((p) => p && p.url && p.headline);
    if (pick) highlights.push({ slot, ...pick });
  }
  if (highlights.length === 0) return null;

  const month = String(months[0].month || files[0].replace('.json', ''));
  const [y, m] = month.split('-').map(Number);
  const monthLabel = new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    timeZone: 'UTC',
  });
  return { month, monthLabel, highlights };
}
