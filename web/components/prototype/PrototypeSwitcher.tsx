'use client';
// PROTOTYPE: floating variant switcher. Hidden in production builds.
import { useEffect } from 'react';
import { VARIANTS, VARIANT_NAMES, setVariant, useVariant } from './useVariant';

export default function PrototypeSwitcher() {
  const v = useVariant();
  const i = VARIANTS.indexOf(v);
  const go = (d: number) => setVariant(VARIANTS[(i + d + VARIANTS.length) % VARIANTS.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input,textarea,[contenteditable]')) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  if (process.env.NODE_ENV === 'production') return null;
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-[#111] text-white text-sm px-2 py-1.5 shadow-2xl ring-1 ring-white/20">
      <button onClick={() => go(-1)} className="w-7 h-7 rounded-full hover:bg-white/15" aria-label="Previous variant">←</button>
      <span className="px-1 whitespace-nowrap"><b>{v === 'current' ? 'Now' : v}</b> · {VARIANT_NAMES[v]}</span>
      <button onClick={() => go(1)} className="w-7 h-7 rounded-full hover:bg-white/15" aria-label="Next variant">→</button>
    </div>
  );
}
