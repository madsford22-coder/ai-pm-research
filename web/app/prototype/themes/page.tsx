// PROTOTYPE: full themes page. Not linked from production yet.
import ThemeBubbles from '@/components/prototype/ThemeBubbles';
import data from '@/lib/prototype/themes-data.json';

export const metadata = { title: '2026 themes (prototype)', robots: { index: false } };

export default function ThemesPrototype() {
  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-[#1c1917] dark:text-[#f5f0ea]">2026 themes</h1>
        <p className="text-sm text-[#78716c] dark:text-[#a8a29e] mt-1">What came up across {data.total} memos this year. Bigger means more memos mentioned it. Hover any bubble.</p>
      </div>
      <div className="rounded-xl border border-[#e7e3dd] dark:border-[#2e2b24] bg-white dark:bg-[#1e1c16] p-4">
        <ThemeBubbles layout="wide" />
      </div>
    </div>
  );
}
