'use client';
// PROTOTYPE: wraps Latest memos; variant B adds a themes bubble card beside them.
import ThemeBubbles from './ThemeBubbles';
import { useVariant } from './useVariant';
import Link from 'next/link';

export default function HomeProtoLayout({ children }: { children: React.ReactNode }) {
  const v = useVariant();
  if (v !== 'B') return <>{children}</>;
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
      <div className="min-w-0">{children}</div>
      <aside className="lg:sticky lg:top-24 rounded-xl border border-[#e7e3dd] dark:border-[#2e2b24] bg-white dark:bg-[#1e1c16] p-4">
        <div className="flex items-baseline justify-between mb-1">
          <h2 className="text-base font-bold text-[#1c1917] dark:text-[#f5f0ea]">2026 themes</h2>
          <Link href="/prototype/themes" className="text-xs text-[#5a7a3a] dark:text-[#8db870] hover:underline">See all</Link>
        </div>
        <p className="text-xs text-[#78716c] dark:text-[#a8a29e] mb-2">Share of memos that mention each theme. Hover for details.</p>
        <ThemeBubbles layout="card" />
      </aside>
    </div>
  );
}
