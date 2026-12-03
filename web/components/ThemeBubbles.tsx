'use client';
// Packed bubbles of the year's themes. Layout is computed on the server (lib/content/themes.ts).
import { useRef, useState } from 'react';
import type { BubbleNode, Theme } from '@/lib/content/themes';

function lines(name: string): string[] {
  if (name.length <= 9 || !name.includes(' ')) return [name];
  const w = name.split(' ');
  let best = [name], bd = Infinity;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(' '), b = w.slice(i).join(' ');
    const d = Math.max(a.length, b.length);
    if (d < bd) { bd = d; best = [a, b]; }
  }
  return best;
}

interface Props {
  nodes: BubbleNode[];
  themes: Theme[];
  year: number;
  total: number;
  w: number;
  h: number;
  layout?: 'wide' | 'card';
  showPct?: boolean;
}

export default function ThemeBubbles({ nodes, themes, year, total, w, h, layout = 'wide', showPct = true }: Props) {
  const byName = new Map(themes.map((t) => [t.name, t]));
  const shown = nodes.map((n) => byName.get(n.name)!.share);
  const maxShare = Math.max(...shown);
  const minShare = Math.min(...shown);
  const [hover, setHover] = useState<{ t: Theme; x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  return (
    <div ref={box} className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-auto" role="img" aria-label={`Themes across ${total} memos in ${year}`}>
        {nodes.map((n) => {
          const t = byName.get(n.name)!;
          const k = (t.share - minShare) / (maxShare - minShare || 1);
          const strong = k > 0.45;
          const one = [n.name], two = lines(n.name);
          const fit = (ls: string[]) => Math.min(layout === 'card' ? 14 : 18, n.r / 3.3, (2 * n.r - 8) / (Math.max(...ls.map((l) => l.length)) * 0.55));
          const f1 = fit(one), f2 = fit(two) * 0.92;
          const ls = f1 >= 11 || f1 >= f2 ? one : two;
          const fs = ls === one ? f1 : f2;
          const pct = showPct && n.r > (layout === 'card' ? 26 : 30);
          const rows = ls.length + (pct ? 1 : 0);
          const lh = fs * 1.15;
          const dim = hover && hover.t.name !== n.name;
          const txt = strong ? 'fill-white dark:fill-[#141310]' : 'fill-[#1c1917] dark:fill-[#f5f0ea]';
          return (
            <g
              key={n.name}
              transform={`translate(${n.x},${n.y})`}
              onMouseMove={(e) => {
                const r = box.current!.getBoundingClientRect();
                setHover({ t, x: e.clientX - r.left, y: e.clientY - r.top });
              }}
              onMouseLeave={() => setHover(null)}
              className="cursor-default"
            >
              <circle r={n.r} className="fill-[#4f6d33] dark:fill-[#8db870] transition-opacity" style={{ opacity: (0.28 + 0.72 * k) * (dim ? 0.45 : 1) }} />
              {fs >= 8 && ls.map((l, i) => (
                <text key={l} y={-(rows - 1) * lh / 2 + i * lh} dy="0.35em" textAnchor="middle" fontSize={fs} fontWeight={600} className={`${txt} pointer-events-none`}>{l}</text>
              ))}
              {fs >= 8 && pct && (
                <text y={-(rows - 1) * lh / 2 + ls.length * lh + 1} dy="0.35em" textAnchor="middle" fontSize={Math.min(13, fs * 0.85)} className={`${txt} pointer-events-none`} opacity={0.85}>
                  {Math.round(t.share * 100)}%
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {hover && (
        <div
          className="absolute pointer-events-none z-10 rounded-lg border border-[#e7e3dd] dark:border-[#2e2b24] bg-white dark:bg-[#1e1c16] px-3 py-2 text-xs leading-relaxed text-[#1c1917] dark:text-[#f5f0ea] shadow-lg whitespace-nowrap"
          style={{ left: Math.min(hover.x + 14, (box.current?.clientWidth || 300) - 220), top: hover.y + 14 }}
        >
          <div className="text-[13px] font-semibold">{hover.t.name}</div>
          <div>{Math.round(hover.t.share * 100)}% of {year} memos ({hover.t.count} of {total})</div>
          {hover.t.peak && <div className="text-[#78716c] dark:text-[#a8a29e]">Peak: {hover.t.peak}, in {Math.round(hover.t.peakShare * 100)}% of that month</div>}
        </div>
      )}
    </div>
  );
}
