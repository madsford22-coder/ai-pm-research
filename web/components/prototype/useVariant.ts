'use client';
// PROTOTYPE: layout variants for the sidebar and themes. Not for production.
import { useEffect, useState } from 'react';

export const VARIANTS = ['current', 'A', 'B'] as const;
export type Variant = (typeof VARIANTS)[number];
export const VARIANT_NAMES: Record<Variant, string> = {
  current: 'Live site today',
  A: 'Compact months + theme bars in sidebar',
  B: 'Compact months + bubble card beside memos',
};

function read(): Variant {
  if (typeof window === 'undefined') return 'current';
  const v = new URLSearchParams(window.location.search).get('variant');
  return (VARIANTS as readonly string[]).includes(v || '') ? (v as Variant) : 'current';
}

export function setVariant(v: Variant) {
  const url = new URL(window.location.href);
  if (v === 'current') url.searchParams.delete('variant');
  else url.searchParams.set('variant', v);
  window.history.replaceState(null, '', url.toString());
  window.dispatchEvent(new Event('variantchange'));
}

export function useVariant(): Variant {
  const [v, setV] = useState<Variant>('current');
  useEffect(() => {
    const on = () => setV(read());
    on();
    window.addEventListener('variantchange', on);
    window.addEventListener('popstate', on);
    return () => {
      window.removeEventListener('variantchange', on);
      window.removeEventListener('popstate', on);
    };
  }, []);
  return v;
}
