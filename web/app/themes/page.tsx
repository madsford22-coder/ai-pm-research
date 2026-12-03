import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ThemeBubbles from '@/components/ThemeBubbles';
import { getThemesSummary, packThemes } from '@/lib/content/themes';
import { SITE_NAME, absoluteUrl } from '@/lib/seo';

export function generateMetadata(): Metadata {
  const s = getThemesSummary();
  const title = s ? `${s.year} themes` : 'Themes';
  return {
    title: `${title} | ${SITE_NAME}`,
    description: 'The topics that came up most across this year of AI PM memos.',
    alternates: { canonical: absoluteUrl('/themes') },
  };
}

const W = 720, H = 480;

export default function ThemesPage() {
  const s = getThemesSummary();
  if (!s) notFound();
  const nodes = packThemes(s.themes, W, H);
  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-[#1c1917] dark:text-[#f5f0ea]">{s.year} themes</h1>
        <p className="text-sm text-[#78716c] dark:text-[#a8a29e] mt-1">
          What came up across {s.total} memos this year. Bigger means more memos covered it. Hover any bubble. Updated after each daily memo.
        </p>
      </div>
      <div className="rounded-xl border border-[#e7e3dd] dark:border-[#2e2b24] bg-white dark:bg-[#1e1c16] p-4">
        <ThemeBubbles nodes={nodes} themes={s.themes} year={s.year} total={s.total} w={W} h={H} layout="wide" />
      </div>
    </div>
  );
}
