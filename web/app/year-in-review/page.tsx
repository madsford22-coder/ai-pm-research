import fs from 'fs';
import path from 'path';
import type { Metadata } from 'next';
import YearInReview from '@/components/YearInReview';
import { getThemesSummary } from '@/lib/content/themes';
import { SITE_NAME, absoluteUrl } from '@/lib/seo';
import './yir.css';

export const metadata: Metadata = {
  title: `2026 in review | ${SITE_NAME}`,
  description: 'A year of AI product research in one animated walkthrough: the themes, the lessons and the numbers that mattered for PMs in 2026.',
  alternates: { canonical: absoluteUrl('/year-in-review') },
};

/** Sums the "N daily updates tracked M items" footers from each 2026 monthly summary. */
function itemsTracked(): number {
  const dirs = [
    path.resolve(process.cwd(), 'updates', 'monthly'),
    path.resolve(process.cwd(), '..', 'updates', 'monthly'),
  ];
  const dir = dirs.find((d) => fs.existsSync(d));
  if (!dir) return 0;
  return fs
    .readdirSync(dir)
    .filter((f) => /^2026-\d{2}\.md$/.test(f))
    .reduce((sum, f) => {
      const m = fs.readFileSync(path.join(dir, f), 'utf8').match(/tracked (\d+) items/);
      return sum + (m ? Number(m[1]) : 0);
    }, 0);
}

export default function YearInReviewPage() {
  const s = getThemesSummary();
  const top = s ? [...s.themes].sort((a, b) => b.count - a.count)[0] : null;
  return (
    <YearInReview
      memos={s?.total ?? 0}
      items={itemsTracked()}
      topTheme={top?.name ?? 'Agents'}
      topShare={top?.share ?? 0}
    />
  );
}
