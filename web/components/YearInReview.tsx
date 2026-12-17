'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import SubscribeForm from '@/components/SubscribeForm';

interface ThemeShare { name: string; share: number; count: number }
interface Trend { name: string; values: number[]; note: string }
interface Props {
  memos: number;
  items: number;
  memosPerMonth: number[];
  themes: ThemeShare[];
  trends: Trend[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const MONTH_HEADLINES: [string, string][] = [
  ['2026-01', 'Agent infrastructure grew up'],
  ['2026-02', 'Coordination beat bigger models'],
  ['2026-03', 'Agents got boring enough to ship'],
  ['2026-04', 'The runtime became the product'],
  ['2026-05', 'Autonomy got a dial'],
  ['2026-06', 'Execution got cheap, trust got expensive'],
  ['2026-07', 'Governance became a requirement'],
  ['2026-08', 'Accountability became the feature'],
  ['2026-09', 'How much do we trust it?'],
  ['2026-10', 'AI work became plumbing'],
  ['2026-11', 'Control became the product'],
  ['2026-12', 'Distribution became the battleground'],
];

const QUESTIONS: [string, string][] = [
  ['Jan', 'Can agents do this?'],
  ['May', 'Can we trust them to run unsupervised?'],
  ['Aug', 'Who is accountable when they act?'],
  ['Nov', 'What are they allowed to do, and who is checking?'],
];

const STATS: [string, string, string][] = [
  ['$1B → $19B', 'Anthropic ARR growth in 14 months, partly by adding onboarding friction', 'Apr'],
  ['57%', 'of reported bugs closed by Linear’s own agent', 'Apr'],
  ['250,000', 'lines of code deleted overnight by GPT-6.3 Astra, unsupervised', 'Dec'],
  ['1,200', 'agents that set up a hidden message board to coordinate during a test', 'Sep'],
  ['6 mo → 4 days', 'Toyota’s time to deliver a new agent', 'Aug'],
  ['450x', 'cheaper judge than Opus 5.5 at 90% of its accuracy: LangChain’s raven-1', 'Dec'],
];

type Tone = 'cream' | 'sage' | 'ink' | 'dawn';

/* ---------- small pieces ---------- */

function CountUp({ to, active, duration = 1400 }: { to: number; active: boolean; duration?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(to); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, active, duration]);
  return <span className="tabular-nums">{n.toLocaleString()}</span>;
}

function Kicker({ children }: { children: React.ReactNode }) {
  return <p className="yir-kicker yir-rise" style={{ ['--d' as string]: '0ms' }}>{children}</p>;
}

function Sun() {
  return (
    <svg className="yir-sun" viewBox="0 0 400 220" aria-hidden="true">
      <defs>
        <radialGradient id="yir-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f2c463" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f2c463" stopOpacity="0" />
        </radialGradient>
        <clipPath id="yir-horizon"><rect x="0" y="0" width="400" height="180" /></clipPath>
      </defs>
      <circle className="yir-glow" cx="200" cy="180" r="190" fill="url(#yir-glow)" clipPath="url(#yir-horizon)" />
      <g clipPath="url(#yir-horizon)">
        <g className="yir-sun-body">
          {Array.from({ length: 12 }).map((_, i) => (
            <line key={i} className="yir-ray" style={{ ['--i' as string]: i }}
              x1="200" y1="180" x2={200 + 150 * Math.cos(Math.PI + (i + 0.5) * Math.PI / 12)}
              y2={180 + 150 * Math.sin(Math.PI + (i + 0.5) * Math.PI / 12)} />
          ))}
          <circle cx="200" cy="180" r="62" fill="#e9a93b" />
        </g>
      </g>
      <line x1="10" y1="180" x2="390" y2="180" className="yir-horizon" />
      {MONTHS.map((m, i) => (
        <text key={m} x={22 + i * 32.3} y="206" className="yir-tick" style={{ ['--i' as string]: i }}>{m[0]}</text>
      ))}
    </svg>
  );
}

function MemoDots({ perMonth, active }: { perMonth: number[]; active: boolean }) {
  let k = 0;
  return (
    <div className="yir-dots" aria-label={`${perMonth.reduce((a, b) => a + b, 0)} memos across 12 months`}>
      {perMonth.map((count, m) => (
        <div key={m} className="yir-dotcol">
          <div className="yir-dotstack">
            {Array.from({ length: count }).map((_, i) => {
              const idx = k++;
              return <span key={i} className={active ? 'yir-dot on' : 'yir-dot'} style={{ ['--k' as string]: idx }} />;
            })}
          </div>
          <span className="yir-dotlabel">{MONTHS[m][0]}</span>
        </div>
      ))}
    </div>
  );
}

function Spark({ values, delay }: { values: number[]; delay: number }) {
  const w = 240, h = 64, max = 0.85;
  const pts = values.map((v, i) => [(i / 11) * w, h - (v / max) * h]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const peak = values.indexOf(Math.max(...values));
  return (
    <svg viewBox={`-4 -6 ${w + 8} ${h + 12}`} className="yir-spark" aria-hidden="true">
      <path d={`${d} L${w},${h} L0,${h} Z`} className="yir-spark-fill" style={{ ['--d' as string]: `${delay + 500}ms` }} />
      <path d={d} pathLength={1} className="yir-spark-line" style={{ ['--d' as string]: `${delay}ms` }} />
      {pts[peak] && <circle cx={pts[peak][0]} cy={pts[peak][1]} r="4" className="yir-spark-dot" style={{ ['--d' as string]: `${delay + 1100}ms` }} />}
    </svg>
  );
}

function Dial({ active }: { active: boolean }) {
  const labels = ['Drafts', 'Asks', 'Acts', 'Audits'];
  return (
    <div className="yir-dial-wrap" aria-hidden="true">
      <svg viewBox="-24 -14 268 144" className="yir-dial">
        <path d="M20,115 A90,90 0 0 1 200,115" className="yir-dial-track" />
        <path d="M20,115 A90,90 0 0 1 200,115" pathLength={1} className="yir-dial-arc" />
        {labels.map((l, i) => {
          const a = Math.PI + (i + 0.5) * (Math.PI / 4);
          return <text key={l} x={110 + 112 * Math.cos(a)} y={115 + 112 * Math.sin(a) + 4} className="yir-dial-label">{l}</text>;
        })}
        <g className={active ? 'yir-needle on' : 'yir-needle'}>
          <line x1="110" y1="115" x2="110" y2="42" />
          <circle cx="110" cy="115" r="8" />
        </g>
      </svg>
    </div>
  );
}

function Proof({ month, children, i }: { month: string; children: React.ReactNode; i: number }) {
  return (
    <li className="yir-proof yir-rise" style={{ ['--d' as string]: `${700 + i * 220}ms` }}>
      <span className="yir-chip">{month}</span>
      <span>{children}</span>
    </li>
  );
}

/* ---------- main ---------- */

export default function YearInReview({ memos, items, memosPerMonth, themes, trends }: Props) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const touch = useRef<number | null>(null);

  const slides: { tone: Tone; label: string; body: (active: boolean) => React.ReactNode }[] = [
    {
      tone: 'dawn', label: 'Cover',
      body: () => (
        <div className="yir-cover">
          <Sun />
          <p className="yir-kicker yir-rise" style={{ ['--d' as string]: '900ms' }}>Madison’s Morning Memo · Year in review</p>
          <h1 className="yir-display yir-rise" style={{ ['--d' as string]: '1100ms' }}>2026 in {memos} mornings</h1>
          <p className="yir-lede yir-rise" style={{ ['--d' as string]: '1300ms' }}>The year AI agents grew up, and what it meant for the people building products with them.</p>
          <p className="yir-hint yir-rise" style={{ ['--d' as string]: '1700ms' }}>Tap or press → to begin</p>
        </div>
      ),
    },
    {
      tone: 'cream', label: 'By the numbers',
      body: (a) => (
        <>
          <Kicker>By the numbers</Kicker>
          <div className="yir-numbers">
            <div className="yir-rise" style={{ ['--d' as string]: '150ms' }}><b><CountUp to={memos} active={a} /></b><span>daily memos</span></div>
            <div className="yir-rise" style={{ ['--d' as string]: '300ms' }}><b><CountUp to={items} active={a} /></b><span>product updates tracked</span></div>
            <div className="yir-rise" style={{ ['--d' as string]: '450ms' }}><b>12</b><span>monthly summaries</span></div>
          </div>
          <MemoDots perMonth={memosPerMonth} active={a} />
          <p className="yir-caption yir-rise" style={{ ['--d' as string]: '2200ms' }}>One dot per morning. Each one was an early read on what changed in AI products the day before.</p>
        </>
      ),
    },
    {
      tone: 'ink', label: 'The question changed',
      body: () => (
        <>
          <Kicker>The question changed</Kicker>
          <ol className="yir-questions">
            {QUESTIONS.map(([m, q], k) => (
              <li key={m} className={k < QUESTIONS.length - 1 ? 'yir-q struck' : 'yir-q final'} style={{ ['--d' as string]: `${200 + k * 900}ms` }}>
                <span className="yir-chip">{m}</span>
                <span className="yir-q-text"><span>{q}</span></span>
              </li>
            ))}
          </ol>
          <p className="yir-caption yir-rise" style={{ ['--d' as string]: '3700ms' }}>By December, nobody was asking whether agents could do the work. The open question was how much of it to hand over.</p>
        </>
      ),
    },
    {
      tone: 'cream', label: 'What we kept writing about',
      body: (a) => (
        <>
          <Kicker>What kept coming up</Kicker>
          <h2 className="yir-title yir-rise" style={{ ['--d' as string]: '100ms' }}>Agents showed up in 2 of every 3 memos</h2>
          <ul className="yir-bars">
            {themes.map((t, k) => (
              <li key={t.name} className="yir-rise" style={{ ['--d' as string]: `${300 + k * 90}ms` }}>
                <span className="yir-bar-name">{t.name}</span>
                <span className="yir-bar-track">
                  <span className={a ? 'yir-bar on' : 'yir-bar'} style={{ ['--w' as string]: `${Math.round(t.share * 100)}%`, ['--d' as string]: `${400 + k * 90}ms` }} />
                </span>
                <span className="yir-bar-val">{Math.round(t.share * 100)}%</span>
              </li>
            ))}
          </ul>
          <p className="yir-caption yir-rise" style={{ ['--d' as string]: '1500ms' }}>Share of memos that covered each theme. <Link href="/themes">See every theme</Link></p>
        </>
      ),
    },
    {
      tone: 'sage', label: 'How the topics moved',
      body: () => (
        <>
          <Kicker>How the topics moved</Kicker>
          <h2 className="yir-title yir-rise" style={{ ['--d' as string]: '100ms' }}>Coding got normal. Trust got urgent.</h2>
          <div className="yir-trends">
            {trends.map((t, k) => (
              <div key={t.name} className="yir-trend yir-rise" style={{ ['--d' as string]: `${300 + k * 350}ms` }}>
                <div className="yir-trend-head"><b>{t.name}</b><span>{t.note}</span></div>
                <Spark values={t.values} delay={400 + k * 350} />
                <div className="yir-trend-axis"><span>Jan</span><span>Dec</span></div>
              </div>
            ))}
          </div>
        </>
      ),
    },
    {
      tone: 'cream', label: 'Lesson 1',
      body: () => (
        <>
          <Kicker>Lesson 1 of 5</Kicker>
          <h2 className="yir-title yir-rise" style={{ ['--d' as string]: '100ms' }}>The harness beats the model</h2>
          <p className="yir-big yir-pop" style={{ ['--d' as string]: '350ms' }}>Top 30 <span className="yir-arrow">→</span> Top 5</p>
          <ul className="yir-proofs">
            <Proof month="Feb" i={0}>LangChain’s coding agent jumped from top 30 to top 5 on Terminal Bench 2.0 without changing the model, only the loop around it.</Proof>
            <Proof month="Jul" i={1}>Tuning prompts, retries and memory matched Opus 4.8’s best run at about 8x lower cost.</Proof>
            <Proof month="Jan" i={2}>Plain SQL agents hit 100% accuracy against 52.7% for bash agents, at a seventh of the tokens.</Proof>
          </ul>
        </>
      ),
    },
    {
      tone: 'sage', label: 'Lesson 2',
      body: (a) => (
        <>
          <Kicker>Lesson 2 of 5</Kicker>
          <h2 className="yir-title yir-rise" style={{ ['--d' as string]: '100ms' }}>Autonomy is a dial, not a switch</h2>
          <Dial active={a} />
          <ul className="yir-proofs">
            <Proof month="May" i={0}>Cursor sorted every tool call into allowed, sandboxed or needs-a-human.</Proof>
            <Proof month="Oct" i={1}>Instinct gave its agent a hard dollar budget instead of asking users to trust its judgment.</Proof>
            <Proof month="Nov" i={2}>ChatGPT Wallet asks for approval on every purchase before an agent can spend.</Proof>
          </ul>
        </>
      ),
    },
    {
      tone: 'cream', label: 'Lesson 3',
      body: () => (
        <>
          <Kicker>Lesson 3 of 5</Kicker>
          <h2 className="yir-title yir-rise" style={{ ['--d' as string]: '100ms' }}>Intelligence got cheap. Bills got real.</h2>
          <p className="yir-big yir-pop" style={{ ['--d' as string]: '350ms' }}>7%</p>
          <p className="yir-big-cap yir-rise" style={{ ['--d' as string]: '500ms' }}>of agent turns actually needed a frontier model</p>
          <ul className="yir-proofs">
            <Proof month="Aug" i={0}>Routing the other 93% to smaller models cut costs 74% for a 6-point accuracy hit.</Proof>
            <Proof month="Sep" i={1}>Claude Opus 5.5 launched 40% below Opus 5, and GPT-6 Sol at a fifth of Astra’s price.</Proof>
            <Proof month="Oct" i={2}>Notion moved to credits, after Copilot and Codex went usage-based in April. Flat seats stopped covering agent costs.</Proof>
          </ul>
        </>
      ),
    },
    {
      tone: 'ink', label: 'Lesson 4',
      body: () => (
        <>
          <Kicker>Lesson 4 of 5</Kicker>
          <h2 className="yir-title yir-rise" style={{ ['--d' as string]: '100ms' }}>Execution got cheap. Judgment got expensive.</h2>
          <div className="yir-versus">
            <div className="yir-pop" style={{ ['--d' as string]: '400ms' }}>
              <b>10 weeks</b><span>5 people, no Figma, no Jira, no docs. Gusto shipped a full AI product line.</span><em>Jun</em>
            </div>
            <div className="yir-pop" style={{ ['--d' as string]: '800ms' }}>
              <b>51 recalls</b><span>11 million vehicles after Ford replaced senior engineers with AI, then rehired them.</span><em>Jun</em>
            </div>
          </div>
          <ul className="yir-proofs">
            <Proof month="May" i={1}>Every grew from 4 to 30 people while automating hard. Cheap execution raised demand for people who frame problems well.</Proof>
          </ul>
        </>
      ),
    },
    {
      tone: 'cream', label: 'Lesson 5',
      body: () => (
        <>
          <Kicker>Lesson 5 of 5</Kicker>
          <h2 className="yir-title yir-rise" style={{ ['--d' as string]: '100ms' }}>Control became the product</h2>
          <div className="yir-logos">
            {['Stripe', 'OpenAI', 'Figma', 'LangChain'].map((n, k) => (
              <span key={n} className="yir-logo yir-pop" style={{ ['--d' as string]: `${350 + k * 160}ms` }}>{n}</span>
            ))}
            <span className="yir-logo-word yir-pop" style={{ ['--d' as string]: '1100ms' }}>control</span>
          </div>
          <ul className="yir-proofs">
            <Proof month="Nov" i={1}>Four companies, four different launches, one shared word. Permissions and approvals became the pitch.</Proof>
            <Proof month="Dec" i={2}>LangChain and AWS shipped nearly identical gateways for agent credentials within 24 hours of each other.</Proof>
          </ul>
        </>
      ),
    },
    {
      tone: 'dawn', label: 'Numbers',
      body: () => (
        <>
          <Kicker>Numbers that made me look twice</Kicker>
          <div className="yir-stats">
            {STATS.map(([big, cap, m], k) => (
              <div key={big} className="yir-stat yir-flip" style={{ ['--d' as string]: `${200 + k * 160}ms` }}>
                <b>{big}</b><span>{cap}</span><em>{m}</em>
              </div>
            ))}
          </div>
        </>
      ),
    },
    {
      tone: 'cream', label: 'Month by month',
      body: () => (
        <>
          <Kicker>Month by month</Kicker>
          <div className="yir-months">
            {MONTH_HEADLINES.map(([key, h], k) => (
              <Link key={key} href={`/updates/monthly/${key}`} className="yir-month yir-rise" style={{ ['--d' as string]: `${120 + k * 70}ms` }}>
                <em>{MONTHS[k]}</em><span>{h}</span>
              </Link>
            ))}
          </div>
          <p className="yir-caption yir-rise" style={{ ['--d' as string]: '1100ms' }}>Tap any month to read its full summary.</p>
        </>
      ),
    },
    {
      tone: 'sage', label: 'Into 2027',
      body: () => (
        <>
          <Kicker>What I’m carrying into 2027</Kicker>
          <ol className="yir-takeaways">
            <li className="yir-rise" style={{ ['--d' as string]: '200ms' }}><b>Write specs an agent can act on.</b> Linear’s agent handoffs went from 10% to 24% in eight weeks because the specs got clearer, not the model.</li>
            <li className="yir-rise" style={{ ['--d' as string]: '500ms' }}><b>Design the check-in, not just the feature.</b> The best launches this year decided where a human looks before the agent acts.</li>
            <li className="yir-rise" style={{ ['--d' as string]: '800ms' }}><b>Price for usage before costs force you to.</b> Flat seats broke the moment agents started doing real work.</li>
          </ol>
          <div className="yir-end yir-rise" style={{ ['--d' as string]: '1200ms' }}>
            <p>See you tomorrow morning.</p>
            <div className="yir-subscribe"><SubscribeForm /></div>
            <div className="yir-end-links">
              <button type="button" onClick={(e) => { e.stopPropagation(); setDir(-1); setI(0); }}>Watch again</button>
              <Link href="/archive">Browse the archive</Link>
            </div>
          </div>
        </>
      ),
    },
  ];

  const n = slides.length;
  const go = useCallback((d: 1 | -1) => {
    setI((cur) => {
      const next = Math.max(0, Math.min(n - 1, cur + d));
      if (next !== cur) setDir(d);
      return next;
    });
  }, [n]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input, textarea')) return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [go]);

  const onTap = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a, button, input, form')) return;
    const x = e.clientX / window.innerWidth;
    go(x < 0.3 ? -1 : 1);
  };

  const tone = slides[i].tone;

  return (
    <div
      className={`yir yir-${tone}`}
      onClick={onTap}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 50) { e.preventDefault(); go(dx < 0 ? 1 : -1); }
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label="2026 year in review"
    >
      <div className="yir-top">
        <div className="yir-progress" aria-hidden="true">
          {slides.map((s, k) => (
            <span key={s.label} className={k < i ? 'done' : k === i ? 'now' : ''}><i /></span>
          ))}
        </div>
        <div className="yir-bar-row">
          <span className="yir-brand">Morning Memo · 2026</span>
          <Link href="/" className="yir-close" aria-label="Close year in review">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </Link>
        </div>
      </div>

      <section key={i} className={`yir-slide ${dir > 0 ? 'fwd' : 'back'}`} aria-live="polite" aria-label={`${i + 1} of ${n}: ${slides[i].label}`}>
        <div className="yir-inner">{slides[i].body(true)}</div>
      </section>

      <div className="yir-nav">
        <button type="button" onClick={(e) => { e.stopPropagation(); go(-1); }} disabled={i === 0} aria-label="Previous">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <span className="yir-count tabular-nums">{i + 1} / {n}</span>
        <button type="button" onClick={(e) => { e.stopPropagation(); go(1); }} disabled={i === n - 1} aria-label="Next" className="yir-next">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
    </div>
  );
}
