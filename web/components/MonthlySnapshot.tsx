import type { MonthlySnapshot as Snapshot, HighlightSlot } from '@/lib/content/highlights';

const SLOT_META: Record<HighlightSlot, { label: string; dot: string }> = {
  strategic: { label: 'Strategy', dot: 'bg-[#5a7a3a] dark:bg-[#8db870]' },
  underrepresented: { label: 'Underrepresented voice', dot: 'bg-[#b0643c] dark:bg-[#e0a37c]' },
  product: { label: 'PM craft', dot: 'bg-[#a17a1a] dark:bg-[#dcb658]' },
};

function shortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export default function MonthlySnapshot({ snapshot }: { snapshot: Snapshot | null }) {
  if (!snapshot || snapshot.highlights.length === 0) return null;

  return (
    <section aria-labelledby="monthly-snapshot-heading">
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h2
          id="monthly-snapshot-heading"
          className="text-lg sm:text-xl font-bold text-[#1c1917] dark:text-[#f5f0ea]"
        >
          {snapshot.monthLabel} snapshot
        </h2>
        <p className="hidden sm:block text-xs text-[#78716c] dark:text-[#a8a29e]">Top 3 so far, updated daily</p>
      </div>
      <ul className="grid gap-3 md:grid-cols-3">
        {snapshot.highlights.map((h) => {
          const meta = SLOT_META[h.slot];
          return (
            <li
              key={h.slot}
              className="group relative flex flex-col bg-white dark:bg-[#1e1c16] border border-[#e7e3dd] dark:border-[#2e2b24] rounded-xl p-4 hover:border-[#c8d8b8] dark:hover:border-[#4a6830] hover:shadow-md hover:shadow-[#c8d8b8]/30 dark:hover:shadow-none transition-all duration-200"
            >
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase text-[#78716c] dark:text-[#a8a29e] mb-2">
                <span className={`inline-block w-1.5 h-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                {meta.label}
              </p>
              <h3 className="text-[15px] font-semibold leading-snug text-[#1c1917] dark:text-[#f5f0ea] line-clamp-3">
                <a
                  href={h.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="after:absolute after:inset-0 after:rounded-xl focus:outline-none focus-visible:underline group-hover:text-[#4a6830] dark:group-hover:text-[#a3cc83] transition-colors"
                >
                  {h.headline}
                </a>
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[#57534e] dark:text-[#b8b3aa] line-clamp-2">
                {h.why}
              </p>
              <div className="mt-auto pt-3 flex items-center justify-between gap-2 text-xs text-[#a8a29e] dark:text-[#78716c]">
                <span className="truncate">{h.source}</span>
                <a
                  href={h.issueUrl}
                  className="relative z-10 shrink-0 text-[#5a7a3a] dark:text-[#8db870] hover:underline"
                >
                  {shortDate(h.date)} memo
                </a>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
