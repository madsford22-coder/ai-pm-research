import { NextResponse } from 'next/server';
import { SKIP_COOKIE, skipCookieOptions } from '@/lib/visits';

/** Stop counting visits from this browser. */
export async function POST() {
  const res = NextResponse.json({ thisDeviceSkipped: true });
  res.cookies.set(SKIP_COOKIE, '1', skipCookieOptions);
  return res;
}

/** Count visits from this browser again. */
export async function DELETE() {
  const res = NextResponse.json({ thisDeviceSkipped: false });
  res.cookies.set(SKIP_COOKIE, '', { ...skipCookieOptions, maxAge: 0 });
  return res;
}
