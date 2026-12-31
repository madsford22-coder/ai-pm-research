'use client';

import { useEffect, useState } from 'react';

type People = {
  visitors: number;
  views: number;
  paths: Record<string, number>;
  sources: Record<string, number>;
  excludedCloud: number;
  excludedOutdated: number;
};

type DayRow = {
  day: string;
  people: People | null;
  beacons: number;
};

const muted = 'text-[#78716c] dark:text-[#a8a29e]';
const strong = 'text-[#292524] dark:text-[#e7e3dd]';

function topCounts(tallies: Record<string, number>[], limit = 10): [string, number][] {
  const total = new Map<string, number>();
  for (const tally of tallies) {
    for (const [key, n] of Object.entries(tally)) total.set(key, (total.get(key) || 0) + n);
  }
  return Array.from(total.entries()).sort((a, b) => b[1] - a[1]).slice(0, limit);
}

function CountList({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <section>
      <h2 className={`text-sm font-semibold mb-2 ${strong}`}>{title}</h2>
      {rows.length === 0 && <p className={`text-sm ${muted}`}>None yet.</p>}
      <ul className="space-y-1">
        {rows.map(([key, n]) => (
          <li key={key} className={`flex justify-between gap-4 text-sm ${strong}`}>
            <span className="break-all">{key}</span>
            <span>{n}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function TrafficPage() {
  const [days, setDays] = useState<DayRow[] | null>(null);
  const [skipped, setSkipped] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/visit', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((data) => {
        setDays(data.days || []);
        setSkipped(!!data.thisDeviceSkipped);
      })
      .catch(() => setError('Could not load visit stats.'));
  }, []);

  async function toggleSkip() {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/visit/skip', { method: skipped ? 'DELETE' : 'POST' });
      if (!res.ok) throw new Error();
      setSkipped((await res.json()).thisDeviceSkipped);
    } catch {
      setError('Could not save that setting.');
    } finally {
      setSaving(false);
    }
  }

  const tracked = (days || []).flatMap((d) => (d.people ? [d.people] : []));

  return (
    <div className="max-w-2xl mx-auto px-6 py-12 space-y-8">
      <header>
        <h1 className={`text-2xl font-bold mb-2 ${strong}`}>Likely readers</h1>
        <p className={`text-sm ${muted}`}>
          An estimate. It leaves out cloud servers, known bots, very old browsers, and devices you mark
          as yours. A reader who comes back on another day counts again.
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={toggleSkip}
          disabled={saving || !days}
          className={`min-h-10 px-4 rounded-lg border border-[#e7e3dd] dark:border-[#2e2b24] text-sm font-medium disabled:opacity-50 ${strong}`}
        >
          {skipped ? 'Count this device again' : "Don't count this device"}
        </button>
        <span className={`text-sm ${muted}`}>
          {skipped ? 'Your visits in this browser are not counted.' : 'Do this once in each browser you use.'}
        </span>
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400" role="alert">{error}</p>}
      {!days && !error && <p className={`text-sm ${muted}`}>Loading…</p>}
      {days && days.length === 0 && <p className={`text-sm ${muted}`}>No visits recorded yet.</p>}

      {days && days.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className={`text-xs border-b border-[#e7e3dd] dark:border-[#2e2b24] ${muted}`}>
                  <th className="py-2 pr-4 font-medium">Day (UTC)</th>
                  <th className="py-2 pr-4 font-medium">Likely readers</th>
                  <th className="py-2 pr-4 font-medium">Their page views</th>
                  <th className="py-2 pr-4 font-medium">Cloud servers</th>
                  <th className="py-2 pr-4 font-medium">Old browsers</th>
                  <th className="py-2 font-medium">All page loads</th>
                </tr>
              </thead>
              <tbody>
                {days.map(({ day, people, beacons }) => (
                  <tr key={day} className={`border-b border-[#e7e3dd] dark:border-[#2e2b24] ${strong}`}>
                    <td className="py-2 pr-4 whitespace-nowrap">{day}</td>
                    <td className="py-2 pr-4 font-semibold">{people?.visitors ?? '–'}</td>
                    <td className="py-2 pr-4">{people?.views ?? '–'}</td>
                    <td className="py-2 pr-4">{people?.excludedCloud ?? '–'}</td>
                    <td className="py-2 pr-4">{people?.excludedOutdated ?? '–'}</td>
                    <td className="py-2">{beacons}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={`text-xs mt-2 ${muted}`}>A dash means that day was recorded before readers were counted separately.</p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2">
            <CountList title="Where readers came from" rows={topCounts(tracked.map((p) => p.sources))} />
            <CountList title="What they read" rows={topCounts(tracked.map((p) => p.paths))} />
          </div>
        </>
      )}
    </div>
  );
}
