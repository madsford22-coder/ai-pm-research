import { NextRequest, NextResponse } from 'next/server';
import { classifyUserAgent } from '@/lib/bots';
import { isCloudAddress, isOutdatedBrowser, isPreviewHost, visitSource } from '@/lib/visit-rules';
import {
  addCount,
  emptyPeople,
  hashVisitor,
  readDay,
  readRecentDays,
  SKIP_COOKIE,
  skipCookieOptions,
  todayUTC,
  writeDay,
} from '@/lib/visits';

export const dynamic = 'force-dynamic';

function clientIp(request: NextRequest): string {
  return (
    request.headers.get('x-nf-client-connection-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    'unknown'
  );
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) || {};
  const path = typeof body.path === 'string' ? body.path.slice(0, 200) : '/';
  if (path.startsWith('/api') || path === '/traffic' || path.startsWith('/_next')) {
    return NextResponse.json({ ok: true, skipped: true });
  }
  if (isPreviewHost(request.headers.get('host'))) {
    return NextResponse.json({ ok: true, skipped: true });
  }
  if (request.cookies.get(SKIP_COOKIE)) {
    const res = NextResponse.json({ ok: true, skipped: true });
    // Renew on each visit so the setting doesn't expire on a device in regular use
    res.cookies.set(SKIP_COOKIE, '1', skipCookieOptions);
    return res;
  }

  const ua = request.headers.get('user-agent') || '';
  const ip = clientIp(request);
  const { kind, name } = classifyUserAgent(ua);
  const day = todayUTC();
  const stats = await readDay(day);
  const visitor = hashVisitor(ip, ua, day);

  // Totals for every page load, unchanged so older days stay comparable
  stats.beacons += 1;
  if (!stats.visitors.includes(visitor) && stats.visitors.length < 2000) {
    stats.visitors.push(visitor);
    stats.unique = stats.visitors.length;
  }
  addCount(stats.paths, path);
  addCount(stats.named, name);
  if (kind === 'bot') stats.bots += 1;
  if (kind === 'preview') stats.previews += 1;
  if (kind === 'script') stats.scripts += 1;

  // Likely people: a normal browser that isn't on a cloud server
  const people = (stats.people ??= emptyPeople());
  if (kind === 'human') {
    if (isCloudAddress(ip)) {
      people.excludedCloud += 1;
    } else if (isOutdatedBrowser(ua)) {
      people.excludedOutdated += 1;
    } else {
      people.views += 1;
      if (!people.visitors.includes(visitor) && people.visitors.length < 2000) {
        people.visitors.push(visitor);
      }
      addCount(people.paths, path);
      const source = visitSource(body);
      if (source) addCount(people.sources, source);
    }
  }

  try {
    await writeDay(day, stats);
  } catch (err) {
    console.error('visit write failed', err);
  }

  return NextResponse.json({ ok: true });
}

export async function GET(request: NextRequest) {
  const days = await readRecentDays(30);
  return NextResponse.json({
    note: 'people = likely real readers. beacons/unique = every page load that ran JavaScript, including automated browsers. people is null for days before it was tracked.',
    thisDeviceSkipped: !!request.cookies.get(SKIP_COOKIE),
    days: days.map(({ day, stats }) => ({
      day,
      people: stats.people
        ? {
            visitors: stats.people.visitors.length,
            views: stats.people.views,
            paths: stats.people.paths,
            sources: stats.people.sources,
            excludedCloud: stats.people.excludedCloud,
            excludedOutdated: stats.people.excludedOutdated,
          }
        : null,
      beacons: stats.beacons,
      unique: stats.unique,
      bots: stats.bots,
      previews: stats.previews,
      scripts: stats.scripts,
      named: stats.named,
      paths: stats.paths,
    })),
  });
}
