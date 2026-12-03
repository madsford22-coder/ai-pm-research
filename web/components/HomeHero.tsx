import Image from 'next/image';

const linkClass =
  'text-[#78716c] dark:text-[#a8a29e] hover:text-[#5a7a3a] dark:hover:text-[#8db870] transition-colors';

export default function HomeHero({ latestUrl }: { latestUrl?: string }) {
  return (
    <div className="rounded-2xl overflow-hidden bg-[#f3f0ea] dark:bg-[#1e1c16] border border-[#e7e3dd] dark:border-[#2e2b24]">
      <div className="px-4 sm:px-7 py-4 sm:py-6 flex items-start gap-3 sm:gap-5">
        <div className="shrink-0 w-11 h-11 sm:w-16 sm:h-16 rounded-full overflow-hidden ring-2 ring-[#c8d8b8] dark:ring-[#4a6830]">
          <Image
            src="/madison.jpeg"
            alt="Madison Ford"
            width={64}
            height={64}
            className="w-full h-full object-cover object-top"
            priority
          />
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-medium tracking-widest uppercase text-[#78716c] dark:text-[#a8a29e] mb-1">
            Madison&apos;s Morning Memo
          </p>
          <h1 className="text-lg sm:text-2xl font-semibold text-[#1c1917] dark:text-[#f5f0ea] leading-snug">
            <span className="sm:hidden">Daily AI news for PMs.</span>
            <span className="hidden sm:inline">Daily AI product news and analysis for PMs building with AI.</span>
          </h1>
          <p className="hidden sm:block mt-2 text-sm sm:text-[15px] leading-relaxed text-[#44403c] dark:text-[#c8c4bc]">
            I&apos;m Madison Ford, a Senior PM building AI products at Rocket Money. I&apos;m not on
            social media, so I built this to stay informed without the endless scroll.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-2 text-sm">
            {latestUrl && (
              <a
                href={latestUrl}
                className="inline-flex items-center px-3.5 py-1.5 bg-[#5a7a3a] hover:bg-[#4a6830] text-white font-medium rounded-lg transition-colors"
              >
                Today&apos;s memo
              </a>
            )}
            <a href="mailto:madsford22@gmail.com" className={`hidden sm:inline ${linkClass}`}>
              Say hello
            </a>
            <a
              href="https://www.linkedin.com/in/madison-ford-31897872/"
              target="_blank"
              rel="noopener noreferrer"
              className={`hidden sm:inline ${linkClass}`}
            >
              LinkedIn
            </a>
            <a
              href="mailto:?subject=Madison's Morning Memo&body=Daily AI product news for product managers: https://madisoncford.com"
              className={linkClass}
            >
              Forward to a PM
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
