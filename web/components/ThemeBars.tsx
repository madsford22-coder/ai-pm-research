// Compact top-themes list for the sidebar. Data comes from updates/themes/summary.json via the root layout.
import Link from 'next/link';
import type { Theme } from '@/lib/content/themes';

export interface SidebarThemes {
  year: number;
  total: number;
  themes: Theme[];
}

export default function ThemeBars({ data }: { data: SidebarThemes }) {
  const max = data.themes[0]?.share || 1;
  return (
    <div>
      <div className="flex items-baseline justify-between px-3 mb-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#78716c] dark:text-[#a8a29e]">{data.year} themes</p>
        <Link href="/themes" className="text-xs text-[#5a7a3a] dark:text-[#8db870] hover:underline">See all</Link>
      </div>
      <ul className="space-y-1.5 px-3">
        {data.themes.slice(0, 5).map((t) => (
          <li key={t.name} title={`${t.name}: in ${Math.round(t.share * 100)}% of memos (${t.count} of ${data.total})${t.peak ? `. Peak ${t.peak}.` : ''}`}>
            <div className="flex justify-between text-[13px] text-[#44403c] dark:text-[#c8c4bc]">
              <span>{t.name}</span>
              <span className="tabular-nums text-[#a8a29e] dark:text-[#78716c]">{Math.round(t.share * 100)}%</span>
            </div>
            <div className="mt-0.5 h-1 rounded-full bg-[#ece8e1] dark:bg-[#2e2b24]">
              <div className="h-1 rounded-full bg-[#5a7a3a] dark:bg-[#8db870]" style={{ width: `${(t.share / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
