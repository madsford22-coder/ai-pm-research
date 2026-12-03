import fs from 'fs';
import path from 'path';
import { hierarchy, pack } from 'd3-hierarchy';

export interface Theme {
  name: string;
  count: number;
  share: number;
  monthly: (number | null)[];
  peak: string | null;
  peakShare: number;
}

export interface ThemesSummary {
  year: number;
  total: number;
  updatedAt: string;
  months: string[];
  memosPerMonth: number[];
  themes: Theme[];
}

export interface BubbleNode {
  name: string;
  x: number;
  y: number;
  r: number;
}

function summaryPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'updates', 'themes', 'summary.json'),
    path.resolve(process.cwd(), '..', 'updates', 'themes', 'summary.json'),
  ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

/** Returns the current themes summary, or null if it hasn't been generated yet. */
export function getThemesSummary(): ThemesSummary | null {
  const p = summaryPath();
  if (!p) return null;
  try {
    const data = JSON.parse(fs.readFileSync(p, 'utf8')) as ThemesSummary;
    const themes = (data.themes || []).filter((t) => t.count > 0);
    if (!data.total || themes.length === 0) return null;
    return { ...data, themes };
  } catch {
    return null;
  }
}

/** Circle-pack the top themes into a w x h box. Area is proportional to count. */
export function packThemes(themes: Theme[], w: number, h: number, limit?: number): BubbleNode[] {
  const top = [...themes].sort((a, b) => b.count - a.count).slice(0, limit ?? themes.length);
  if (top.length === 0) return [];
  const size = Math.min(w, h);
  const root = hierarchy<{ children?: Theme[] } & Partial<Theme>>({ children: top })
    .sum((d) => d.count ?? 0)
    .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  pack<any>().size([size, size]).padding(3)(root as any);
  // Scale the packed cluster to fill the box instead of leaving a circle of empty corners.
  const leaves = root.leaves() as any[];
  const minX = Math.min(...leaves.map((n) => n.x - n.r)), maxX = Math.max(...leaves.map((n) => n.x + n.r));
  const minY = Math.min(...leaves.map((n) => n.y - n.r)), maxY = Math.max(...leaves.map((n) => n.y + n.r));
  const k = Math.min((w - 4) / (maxX - minX), (h - 4) / (maxY - minY));
  const ox = (w - (maxX - minX) * k) / 2, oy = (h - (maxY - minY) * k) / 2;
  const r1 = (v: number) => Math.round(v * 10) / 10;
  return leaves.map((n) => ({
    name: n.data.name as string,
    x: r1((n.x - minX) * k + ox),
    y: r1((n.y - minY) * k + oy),
    r: r1(n.r * k),
  }));
}
