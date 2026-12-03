import fs from 'fs';
import path from 'path';
import GithubSlugger from 'github-slugger';

export type HighlightSlot = 'strategic' | 'underrepresented' | 'product';

export interface Highlight {
  slot: HighlightSlot;
  source: string;
  headline: string;
  why: string;
  url: string;
  date: string;
  issueUrl: string;
  memoUrl: string; // section of the memo this pick came from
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
 * Turn "/updates/daily/2026/2026-12-01" + source URL into a link to the exact
 * section of that memo the pick came from. Heading ids match rehype-slug
 * (github-slugger over every heading, in order). Quick Hits share one heading,
 * so those also get a text fragment that scrolls to and highlights the line.
 * Falls back to the memo itself if anything doesn't line up.
 */
function memoLink(issueUrl: string, sourceUrl: string): string {
  try {
    const dir = highlightsDir();
    if (!dir || !issueUrl) return issueUrl;
    const file = path.join(path.dirname(dir), issueUrl.replace(/^\/updates\//, '') + '.md');
    const md = fs.readFileSync(file, 'utf8').replace(/^---[\s\S]*?\n---\n/, '');
    const want = sourceUrl.replace(/\/+$/, '');
    const slugger = new GithubSlugger();
    let heading = '';
    let inCode = false;
    for (const line of md.split('\n')) {
      if (/^```/.test(line)) inCode = !inCode;
      if (inCode) continue;
      const h = line.match(/^#{1,6}\s+(.+?)\s*#*\s*$/);
      if (h) {
        const text = h[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '');
        heading = slugger.slug(text);
        continue;
      }
      if (!heading || !line.includes(want)) continue;
      const item = line.match(/^\s*[-*]\s+\*\*([^*]+)\*\*:?\s*(.*)$/);
      if (item) {
        // Quick hit: highlight from the bold source name to the first real word after it
        const name = item[1].trim();
        const word = (item[2].match(/[A-Za-z0-9]{4,}/) || [])[0];
        const frag = word ? `${encodeURIComponent(name)},${encodeURIComponent(word)}` : encodeURIComponent(name);
        return `${issueUrl}#${heading}:~:text=${frag}`;
      }
      return `${issueUrl}#${heading}`;
    }
  } catch {
    // fall through
  }
  return issueUrl;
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
    if (pick) highlights.push({ slot, ...pick, memoUrl: memoLink(pick.issueUrl, pick.url) });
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
