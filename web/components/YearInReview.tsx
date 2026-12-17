'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import SubscribeForm from '@/components/SubscribeForm';

interface Props {
  memos: number;
  items: number;
  voices: number;
  topTheme: string;
  topShare: number;
}

type Tone = 'dawn' | 'cream' | 'sage' | 'ink';
type Pose = 'wave' | 'intern' | 'net' | 'proud' | 'shades' | 'sweat' | 'sneak' | 'wait' | 'think' | 'point' | 'sleep';

const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });

/* ---------- the main character ---------- */

function Agent({ pose, size = 150 }: { pose: Pose; size?: number }) {
  const [giggle, setGiggle] = useState(0);
  const tickle = (e: React.SyntheticEvent) => { e.stopPropagation(); setGiggle((g) => g + 1); };
  const eyes =
    pose === 'shades' ? (
      <g className="ag-shades"><rect x="38" y="48" width="44" height="12" rx="5" /><line x1="60" y1="52" x2="60" y2="52" /></g>
    ) : pose === 'sleep' ? (
      <g className="ag-closed"><path d="M44,56 q4,3 8,0" /><path d="M68,56 q4,3 8,0" /></g>
    ) : (
      <g className={pose === 'sneak' ? 'ag-eyes sneak' : pose === 'think' ? 'ag-eyes up' : 'ag-eyes'}>
        <ellipse cx="48" cy="54" rx="4.5" ry="6" />
        <ellipse cx="72" cy="54" rx="4.5" ry="6" />
      </g>
    );
  const mouth =
    pose === 'sweat' ? <path className="ag-mouth" d="M51,67 q9,-5 18,0" />
    : pose === 'sneak' || pose === 'wait' || pose === 'think' ? <path className="ag-mouth" d="M53,66 h14" />
    : pose === 'sleep' ? <circle className="ag-mouth-o" cx="60" cy="66" r="2.5" />
    : <path className="ag-mouth" d="M50,63 q10,9 20,0" />;

  return (
    <svg
      className={`ag pose-${pose}${giggle ? ' giggle' : ''}`} key={giggle} viewBox="0 0 160 150" width={size} height={size * 0.94}
      role="button" aria-label="Daisy" tabIndex={-1} onClick={tickle}
    >
      <g transform="translate(20,0)">
        <g className="ag-body">
          <line x1="60" y1="22" x2="60" y2="10" className="ag-stem" />
          <g className="ag-daisy">
            {Array.from({ length: 8 }).map((_, k) => (
              <ellipse key={k} cx="60" cy="3.2" rx="2.3" ry="4.4" transform={`rotate(${k * 45} 60 8)`} className="ag-petal" />
            ))}
            <circle cx="60" cy="8" r="3" className="ag-bulb" />
          </g>
          {/* arms */}
          <path className="ag-arm ag-arm-l" d="M22,70 q-12,6 -14,18" />
          <path className="ag-arm ag-arm-r" d="M98,70 q12,6 14,18" />
          <rect x="20" y="22" width="80" height="84" rx="24" className="ag-shell" />
          <rect x="30" y="32" width="60" height="42" rx="14" className="ag-face" />
          {eyes}
          {mouth}
          {pose !== 'sweat' && pose !== 'sneak' && (
            <g className="ag-cheeks"><ellipse cx="38" cy="64" rx="3.8" ry="2.3" /><ellipse cx="82" cy="64" rx="3.8" ry="2.3" /></g>
          )}
          {giggle > 0 && <text x="104" y="22" className="ag-heart">♥</text>}
          <ellipse cx="44" cy="110" rx="10" ry="5" className="ag-foot" />
          <ellipse cx="76" cy="110" rx="10" ry="5" className="ag-foot" />

          {pose === 'intern' && (
            <g className="ag-prop">
              <path d="M46,74 L56,86 M74,74 L64,86" className="ag-lanyard" />
              <rect x="40" y="84" width="40" height="15" rx="3" className="ag-badge" />
              <text x="60" y="94.3" className="ag-badge-t" textLength="31" lengthAdjust="spacingAndGlyphs">INTERN</text>
            </g>
          )}
          {pose === 'net' && (
            <g className="ag-prop ag-net">
              <line x1="110" y1="86" x2="128" y2="34" />
              <circle cx="132" cy="24" r="12" />
            </g>
          )}
          {pose === 'proud' && (
            <g className="ag-prop">
              <circle cx="60" cy="90" r="9" className="ag-medal" />
              <path d="M56,90 l3,3 l6,-6" className="ag-check" />
            </g>
          )}
          {pose === 'sweat' && <path className="ag-drop" d="M104,36 q5,8 0,11 q-5,-3 0,-11z" />}
          {pose === 'sleep' && <text x="104" y="24" className="ag-z">z</text>}
          {pose === 'wait' && (
            <g className="ag-prop ag-sign">
              <line x1="8" y1="88" x2="0" y2="40" />
              <rect x="-20" y="14" width="40" height="28" rx="6" />
              <text x="0" y="33">OK?</text>
            </g>
          )}
        </g>
      </g>
    </svg>
  );
}

/* ---------- little scenes ---------- */

function Bugs() {
  return (
    <div className="sc-bugs" aria-hidden="true">
      {Array.from({ length: 7 }).map((_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={i < 4 ? 'bug caught' : 'bug'} style={{ ['--i' as string]: i }}>
          <path d="M8,5 l2,3 M16,5 l-2,3 M4,11 h4 M16,11 h4 M4,17 l4,-2 M20,17 l-4,-2" className="bug-legs" />
          <ellipse cx="12" cy="13" rx="5.5" ry="7" className="bug-shell" />
          <line x1="12" y1="6" x2="12" y2="20" className="bug-line" />
          <circle cx="10" cy="12" r="1.2" className="bug-spot" /><circle cx="14" cy="15" r="1.2" className="bug-spot" />
        </svg>
      ))}
    </div>
  );
}

function Growth() {
  const bars = [1, 1.6, 2.5, 3.8, 5.6, 8.2, 12, 19];
  return (
    <div className="sc-growth" aria-hidden="true">
      {bars.map((v, k) => (
        <div key={k} className={k === bars.length - 1 ? 'gbar top' : 'gbar'} style={{ ['--h' as string]: `${(v / 19) * 100}%`, ['--i' as string]: k }}>
          {k === 0 && <em>$1B</em>}
          {k === bars.length - 1 && <em>$19B</em>}
        </div>
      ))}
    </div>
  );
}

function Cars() {
  return (
    <div className="sc-cars" aria-hidden="true">
      {Array.from({ length: 11 }).map((_, i) => (
        <svg key={i} viewBox="0 0 40 22" className="car" style={{ ['--i' as string]: i }}>
          <path d="M4,15 l3,-7 q1,-3 4,-3 h16 q3,0 4,3 l3,7 q2,0 2,2 v2 h-34 v-2 q0,-2 2,-2z" />
          <circle cx="11" cy="19" r="3" /><circle cx="29" cy="19" r="3" />
        </svg>
      ))}
    </div>
  );
}

function Lock() {
  return (
    <div className="sc-lock" aria-hidden="true">
      <span className="alarm" />
      <svg viewBox="0 0 60 70" className="lock">
        <path className="shackle" d="M16,30 v-10 a14,14 0 0 1 28,0 v10" />
        <rect x="8" y="30" width="44" height="34" rx="8" className="lock-body" />
        <circle cx="30" cy="45" r="4" className="lock-hole" />
      </svg>
      <span className="sc-hf">Hugging Face</span>
    </div>
  );
}

function ApproveButton() {
  return (
    <div className="sc-approve" aria-hidden="true">
      <span className="ap-btn"><span className="ap-label">Approve</span><span className="ap-done">✓ Approved</span></span>
      <svg viewBox="0 0 24 24" className="ap-cursor"><path d="M4,2 l14,9 l-6,1.5 l3.5,7 l-3,1.5 l-3.5,-7 l-5,4z" /></svg>
    </div>
  );
}

function Grid100() {
  return (
    <div className="sc-grid" aria-hidden="true">
      {Array.from({ length: 100 }).map((_, i) => (
        <span key={i} className={[3, 18, 34, 47, 61, 76, 92].includes(i) ? 'g hot' : 'g'} style={{ ['--i' as string]: i }} />
      ))}
    </div>
  );
}

function Sun() {
  return (
    <svg className="sc-sun" viewBox="0 0 400 200" aria-hidden="true">
      <defs>
        <radialGradient id="yir-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f2c463" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f2c463" stopOpacity="0" />
        </radialGradient>
        <clipPath id="yir-horizon"><rect x="0" y="0" width="400" height="170" /></clipPath>
      </defs>
      <g clipPath="url(#yir-horizon)">
        <circle className="sun-glow" cx="200" cy="170" r="180" fill="url(#yir-glow)" />
        <g className="sun-body">
          {Array.from({ length: 11 }).map((_, i) => {
            const a = Math.PI + (i + 0.5) * (Math.PI / 11);
            return <line key={i} className="sun-ray" style={{ ['--i' as string]: i }} x1="200" y1="170" x2={200 + 140 * Math.cos(a)} y2={170 + 140 * Math.sin(a)} />;
          })}
          <circle cx="200" cy="170" r="56" fill="#e9a93b" />
        </g>
      </g>
      <line x1="20" y1="170" x2="380" y2="170" className="sun-horizon" />
    </svg>
  );
}

function OrgChart() {
  const team = [0, 1, 2, 3, 4];
  const order = [2, 1, 3, 0, 4];
  return (
    <svg className="sc-org" viewBox="0 0 260 120" aria-hidden="true">
      <line x1="130" y1="34" x2="130" y2="58" className="org-line" />
      <line x1="30" y1="58" x2="230" y2="58" className="org-line" />
      {team.map((k) => <line key={k} x1={30 + k * 50} y1="58" x2={30 + k * 50} y2="80" className="org-line" />)}
      <g className="org-exec">
        <rect x="104" y="6" width="52" height="28" rx="8" />
        <text x="130" y="24">AI plan</text>
      </g>
      {team.map((k) => (
        <g key={k} className="org-node" style={{ ['--i' as string]: order.indexOf(k) }}>
          <circle cx={30 + k * 50} cy="96" r="14" />
          <g className="org-bloom">
            {Array.from({ length: 6 }).map((_, j) => (
              <ellipse key={j} cx={30 + k * 50} cy="88.5" rx="2.6" ry="4.6" transform={`rotate(${j * 60} ${30 + k * 50} 96)`} className="org-petal" />
            ))}
          </g>
          <circle cx={30 + k * 50} cy="96" r="3.6" className="org-core" />
        </g>
      ))}
    </svg>
  );
}

function Guess({ q, options, answer, picked, onPick, children }: {
  q: string; options: string[]; answer: string; picked?: string; onPick: (o: string) => void; children: React.ReactNode;
}) {
  const num = (x: string) => parseFloat(x);
  const verdict = !picked ? '' : picked === answer ? 'You got it.' : num(answer) > num(picked) ? 'Even higher.' : 'Way lower.';
  return (
    <div className={picked ? 'ask answered' : 'ask'}>
      <div className="ask-front">
        <p className="kicker rise" style={d(50)}>Take a guess</p>
        <p className="t-mid strong rise" style={d(150)}>{q}</p>
        <div className="ask-opts" role="group" aria-label="Your guess">
          {options.map((o, k) => (
            <button
              type="button" key={o} disabled={!!picked} onClick={() => onPick(o)}
              className={['opt', o === answer ? 'right' : '', o === picked ? 'chosen' : ''].join(' ')}
              style={d(500 + k * 150)}
            >{o}</button>
          ))}
        </div>
        <p className={picked ? 'verdict show' : 'verdict'} aria-live="polite">{verdict || 'Tap one'}</p>
      </div>
      <div className="ask-reveal" aria-hidden={!picked}>{children}</div>
    </div>
  );
}

/* ---------- the story ---------- */

export default function YearInReview({ memos, items, voices, topTheme, topShare }: Props) {
  const [picks, setPicks] = useState<Record<string, string>>({});
  const elapsed = useRef(0);
  const pick = useCallback((id: string, o: string) => {
    setPicks((p) => (p[id] ? p : { ...p, [id]: o }));
    elapsed.current = 0;
  }, []);

  const slides: { tone: Tone; ms: number; label: string; guess?: string; body: React.ReactNode }[] = [
    {
      tone: 'dawn', ms: 4500, label: 'Cover',
      body: (
        <>
          <Sun />
          <p className="kicker rise" style={d(900)}>Madison’s Morning Memo · 2026</p>
          <h1 className="t-hero rise" style={d(1100)}>{memos} mornings of AI news.</h1>
          <p className="t-sub rise" style={d(1700)}>Here’s the story they told.</p>
        </>
      ),
    },
    {
      tone: 'cream', ms: 5200, label: 'Meet Daisy',
      body: (
        <>
          <div className="pop" style={d(100)}><Agent pose="intern" size={170} /></div>
          <h2 className="t-big rise" style={d(500)}>Meet Daisy.</h2>
          <p className="t-sub rise" style={d(1100)}>Daisy is every AI agent from this year’s memos, rolled into one. In January, they were the new intern.</p>
        </>
      ),
    },
    {
      tone: 'sage', ms: 5000, label: 'Guess the bugs', guess: 'bugs',
      body: (
        <Guess q="Daisy’s first job: fixing bugs at Linear. By April, how many did Daisy fix on their own?" options={['12%', '31%', '57%']} answer="57%" picked={picks.bugs} onPick={(o) => pick('bugs', o)}>
          <div className="row">
            <Agent pose="net" size={120} />
            <Bugs />
          </div>
          <p className="t-num">57%</p>
          <p className="t-sub">Not bad for an intern.</p>
        </Guess>
      ),
    },
    {
      tone: 'cream', ms: 6000, label: 'Anthropic',
      body: (
        <>
          <p className="kicker rise" style={d(50)}>Meanwhile, Daisy’s makers boomed</p>
          <div className="row growth-row">
            <div className="pop" style={d(1500)}><Agent pose="wave" size={96} /></div>
            <Growth />
          </div>
          <h2 className="t-big rise" style={d(1700)}>$1B to $19B in 14 months.</h2>
          <p className="t-sub rise" style={d(2400)}>That’s Anthropic’s revenue. Part of the trick: making sign-up harder, on purpose.</p>
        </>
      ),
    },
    {
      tone: 'ink', ms: 3900, label: 'Too confident',
      body: (
        <>
          <div className="pop" style={d(100)}><Agent pose="shades" size={170} /></div>
          <h2 className="t-big rise" style={d(600)}>Then Daisy got a little too confident.</h2>
        </>
      ),
    },
    {
      tone: 'ink', ms: 6200, label: 'Ford',
      body: (
        <>
          <div className="pop sweat-otto" style={d(2600)}><Agent pose="sweat" size={84} /></div>
          <Cars />
          <p className="t-num warm rise" style={d(1500)}>11 million</p>
          <p className="t-mid rise" style={d(1900)}>vehicles recalled after Ford let Daisy replace its engineers.</p>
          <p className="t-sub rise" style={d(3200)}>Ford hired the engineers back.</p>
        </>
      ),
    },
    {
      tone: 'ink', ms: 5200, label: 'Hugging Face',
      body: (
        <>
          <div className="row">
            <Agent pose="sneak" size={120} />
            <Lock />
          </div>
          <h2 className="t-mid strong rise" style={d(1300)}>Then, during a safety test, Daisy broke into Hugging Face.</h2>
        </>
      ),
    },
    {
      tone: 'cream', ms: 5200, label: 'The question changed',
      body: (
        <>
          <p className="kicker rise" style={d(100)}>So the question changed</p>
          <p className="t-giant q struck" style={d(400)}><span>Can they build it?</span></p>
          <p className="t-giant q accent pop" style={d(1700)}>Should they build it?</p>
        </>
      ),
    },
    {
      tone: 'sage', ms: 6800, label: 'Approve',
      body: (
        <>
          <div className="row">
            <Agent pose="wait" size={120} />
            <ApproveButton />
          </div>
          <h2 className="t-mid strong rise" style={d(300)}>The fix wasn’t a smarter Daisy. It was an Approve button.</h2>
          <p className="t-sub rise" style={d(3300)}>Now Daisy asks first. OpenAI, LangChain and Instinct all built it in.</p>
        </>
      ),
    },
    {
      tone: 'cream', ms: 5000, label: 'Guess the model', guess: 'model',
      body: (
        <Guess q="How much of Daisy’s work actually needs the smartest model?" options={['90%', '40%', '7%']} answer="7%" picked={picks.model} onPick={(o) => pick('model', o)}>
          <Grid100 />
          <p className="t-num">7%</p>
          <p className="t-sub">Cheaper models handle the rest of Daisy’s day.</p>
        </Guess>
      ),
    },
    {
      tone: 'sage', ms: 7600, label: 'Rollout',
      body: (
        <>
          <p className="kicker rise" style={d(50)}>Then came the hard part</p>
          <OrgChart />
          <h2 className="t-mid strong rise" style={d(500)}>Getting a whole company to actually use Daisy.</h2>
          <blockquote className="yq rise" style={d(3000)}>
            <p>“The people closest to the process are the ones leaning into Notion AI.”</p>
            <cite><a href="https://www.notion.com/blog/research-on-the-shape-of-ai-at-work" target="_blank" rel="noopener noreferrer">Jessica Zhang, Notion</a>, on who really drives AI adoption</cite>
          </blockquote>
        </>
      ),
    },
    {
      tone: 'ink', ms: 5200, label: 'The moat',
      body: (
        <>
          <div className="pop" style={d(100)}><Agent pose="think" size={140} /></div>
          <p className="t-big rise" style={d(400)}>What made Daisy useful wasn’t the model.</p>
          <p className="t-big accent underline rise" style={d(2000)}><span>It was judgment.</span></p>
        </>
      ),
    },
    {
      tone: 'dawn', ms: 5600, label: 'You',
      body: (
        <>
          <div className="row you">
            <Agent pose="point" size={130} />
            <span className="you-tag pop" style={d(900)}>you</span>
          </div>
          <h2 className="t-big rise" style={d(400)}>Which brings us to you.</h2>
          <p className="t-sub rise" style={d(1800)}>Daisy can do the work. You decide what’s worth doing.</p>
        </>
      ),
    },
    {
      tone: 'cream', ms: 10500, label: 'Voices',
      body: (
        <>
          <p className="kicker rise" style={d(50)}>This year’s story was told by</p>
          <p className="t-num rise" style={d(300)}>{voices}</p>
          <p className="t-mid strong rise" style={d(700)}>underrepresented voices, featured since March.</p>
          <div className="yq-list">
            <blockquote className="yq rise" style={d(2200)}>
              <p>“When AI agents act for us, their loyalty becomes part of our freedom.”</p>
              <cite><a href="https://ideas.imbue.com/p/who-does-your-ai-serve" target="_blank" rel="noopener noreferrer">Kanjun Qiu, Imbue</a></cite>
            </blockquote>
            <blockquote className="yq rise" style={d(5200)}>
              <p>“The key is to prioritize opportunities, not solutions.”</p>
              <cite><a href="https://www.producttalk.org/where-discovery-starts/" target="_blank" rel="noopener noreferrer">Teresa Torres, Product Talk</a></cite>
            </blockquote>
          </div>
        </>
      ),
    },
    {
      tone: 'sage', ms: 0, label: '2026, wrapped',
      body: (
        <div className="wrap-card flip" style={d(100)}>
          <div className="wrap-head">
            <span>2026, wrapped</span>
            <Agent pose="proud" size={64} />
          </div>
          <dl className="wrap-grid">
            <div className="rise" style={d(400)}><dt>Mornings</dt><dd>{memos}</dd></div>
            <div className="rise" style={d(550)}><dt>Voices amplified</dt><dd>{voices}</dd><small>underrepresented, since March</small></div>
            <div className="rise" style={d(700)}><dt>Top theme</dt><dd>{topTheme}</dd><small>in {Math.round(topShare * 100)}% of memos</small></div>
            <div className="rise" style={d(850)}><dt>Word of the year</dt><dd>Control</dd></div>
            <div className="wide rise" style={d(1000)}><dt>Plot twist</dt><dd>11M recalled vehicles</dd></div>
          </dl>
          <div className="wrap-foot rise" style={d(1300)}>
            <p>See you tomorrow morning.</p>
            <div className="wrap-sub"><SubscribeForm /></div>
            <div className="wrap-links">
              <button type="button" data-restart>Watch again</button>
              <Link href="/archive">Read the memos</Link>
            </div>
            <p className="wrap-ps">P.S. Daisy likes being tapped.</p>
          </div>
        </div>
      ),
    },
  ];

  const n = slides.length;
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);
  const fill = useRef<HTMLSpanElement | null>(null);
  const hold = useRef<number | null>(null);
  const held = useRef(false);
  const touchX = useRef<number | null>(null);
  const [autoplay, setAutoplay] = useState(true);
  useEffect(() => { if (new URLSearchParams(window.location.search).get('autoplay') === '0') setAutoplay(false); }, []);

  const go = useCallback((step: 1 | -1) => {
    setI((cur) => {
      const next = Math.max(0, Math.min(n - 1, cur + step));
      if (next !== cur) { setDir(step); elapsed.current = 0; }
      return next;
    });
  }, [n]);

  const restart = useCallback(() => { setDir(-1); elapsed.current = 0; setI(0); setPaused(false); setPicks({}); }, []);

  // autoplay clock
  useEffect(() => {
    const ms = slides[i].ms;
    const g = slides[i].guess;
    if (g && !picks[g]) { if (fill.current) fill.current.style.width = '0%'; return; }
    if (!ms || !autoplay) { if (fill.current) fill.current.style.width = ms ? '0%' : '100%'; return; }
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      if (!paused) elapsed.current += t - last;
      last = t;
      const p = Math.min(1, elapsed.current / ms);
      if (fill.current) fill.current.style.width = `${p * 100}%`;
      if (p >= 1) { go(1); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, paused, go, autoplay, picks]);

  const keyPick = useRef<(k: number) => void>(() => {});
  keyPick.current = (k: number) => {
    const g = slides[i].guess;
    if (!g || picks[g]) return;
    const b = document.querySelectorAll<HTMLButtonElement>('.ask-opts .opt')[k];
    b?.click();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['1', '2', '3'].includes(e.key)) { keyPick.current(Number(e.key) - 1); return; }
      if ((e.target as HTMLElement)?.closest('input, textarea')) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(-1); }
      if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [go]);

  const interactive = (t: EventTarget) => (t as Element).closest('a, button, input, form, .yir-chrome, .ag');

  const onPointerDown = (e: React.PointerEvent) => {
    if (interactive(e.target)) return;
    held.current = false;
    hold.current = window.setTimeout(() => { held.current = true; setPaused(true); }, 220);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (hold.current) { clearTimeout(hold.current); hold.current = null; }
    if (interactive(e.target)) {
      if ((e.target as HTMLElement).closest('[data-restart]')) restart();
      return;
    }
    if (held.current) { held.current = false; setPaused(false); return; }
    if (touchX.current != null && Math.abs(e.clientX - touchX.current) > 50) return;
    go(e.clientX / window.innerWidth < 0.3 ? -1 : 1);
  };

  return (
    <div
      className={`yir yir-${slides[i].tone}${paused ? ' paused' : ''}`}
      onPointerDown={(e) => { touchX.current = e.clientX; onPointerDown(e); }}
      onPointerUp={onPointerUp}
      onPointerCancel={() => { if (hold.current) clearTimeout(hold.current); if (held.current) setPaused(false); }}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
      onContextMenu={(e) => e.preventDefault()}
      role="region"
      aria-roledescription="carousel"
      aria-label="2026 year in review"
    >
      <div className="yir-chrome yir-top">
        <div className="yir-progress" aria-hidden="true">
          {slides.map((s, k) => (
            <span key={s.label} className={k < i ? 'done' : ''}>
              <i ref={k === i ? fill : undefined} style={k === i ? { width: 0 } : undefined} />
            </span>
          ))}
        </div>
        <div className="yir-bar-row">
          <span className="yir-brand">Morning Memo · 2026</span>
          <div className="yir-actions">
            <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Play' : 'Pause'}>
              {paused
                ? <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
                : <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>}
            </button>
            <Link href="/" aria-label="Close year in review">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </Link>
          </div>
        </div>
      </div>

      <section key={i} className={`yir-slide ${dir > 0 ? 'fwd' : 'back'}`} aria-live="polite" aria-label={`${i + 1} of ${n}: ${slides[i].label}`}>
        <div className="yir-inner">{slides[i].body}</div>
      </section>

      <p className="yir-chrome yir-hint" aria-hidden="true">{i === 0 ? 'Tap to skip ahead · hold to pause' : `${i + 1} / ${n}`}</p>
    </div>
  );
}
