'use client';
// Compact month chips grouped by year, replacing the long month list.
import Link from 'next/link';

const SHORT = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function MonthGrid({ months, pathname }: { months: { key: string; url: string }[]; pathname: string }) {
  const years = new Map<string, Map<number, string>>();
  for (const m of months) {
    const [y, mo] = m.key.split('-');
    if (!years.has(y)) years.set(y, new Map());
    years.get(y)!.set(Number(mo), m.url);
  }
  return (
    <div className="space-y-3 px-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#78716c] dark:text-[#a8a29e]">Monthly recaps</p>
      {[...years.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([y, ms], yi) => (
        <div key={y}>
          <p className="text-xs text-[#a8a29e] dark:text-[#78716c] mb-1">{y}</p>
          <div className="grid grid-cols-4 gap-1.5 lg:gap-1">
            {SHORT.map((s, i) => {
              const url = ms.get(i + 1);
              if (!url && yi > 0) return null;
              if (!url) return <span key={s} className="flex items-center justify-center min-h-[40px] lg:min-h-[26px] text-xs rounded text-[#d6d3ce] dark:text-[#3a3730]">{s}</span>;
              const active = pathname === url;
              return (
                <Link key={s} href={url} aria-current={active ? 'page' : undefined} className={`flex items-center justify-center min-h-[40px] lg:min-h-[26px] text-xs rounded font-medium transition-colors ${active ? 'bg-[#5a7a3a] text-white dark:bg-[#8db870] dark:text-[#141310]' : 'text-[#44403c] dark:text-[#c8c4bc] bg-[#f0ede8] dark:bg-[#24221b] hover:bg-[#e4eedb] dark:hover:bg-[#2a3a1e]'}`}>
                  {s}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
