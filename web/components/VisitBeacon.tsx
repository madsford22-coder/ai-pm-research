'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// True until the first page of a visit is sent; later pages are moves within the site
let landing = true;

export default function VisitBeacon() {
  const pathname = usePathname();

  useEffect(() => {
    if (!pathname || pathname.startsWith('/api') || pathname === '/traffic') return;

    const params = new URLSearchParams(window.location.search);
    const payload = JSON.stringify({
      path: pathname,
      landing,
      referrer: landing ? document.referrer : '',
      utmSource: params.get('utm_source') || '',
      utmMedium: params.get('utm_medium') || '',
    });
    landing = false;

    try {
      fetch('/api/visit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore
    }
  }, [pathname]);

  return null;
}
