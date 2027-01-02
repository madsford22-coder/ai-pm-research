const fs = require('fs');
const path = require('path');
const { listStories, xPostDate, publishedDate, checkMemo, codeChecks, parseVerdicts, judge, removeStories, runFinalCheck } = require('../lib/final-check');
const { matchTerms, findUncovered } = require('../../src/pipelines/launch-sweep');

const read = d => fs.readFileSync(path.join(__dirname, '..', '..', 'updates', 'daily', '2026', `${d}.md`), 'utf-8');
const TODAY = '2026-12-26';
const memo26 = read(TODAY);
const earlier = [read('2026-12-25'), read('2026-12-24')];
const claude = (...answers) => {
  let n = 0;
  return { messages: { create: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(answers[Math.min(n++, answers.length - 1)]) }] }) } };
};
const KARPATHY = { id: 'D3', first_published: '2026-01-26', evidence_url: 'https://x.com/karpathy/status/2015883857489522876', repeat_of: null };
const DATED = ['D1', 'D2'].map(id => ({ id, first_published: '2026-12-23', evidence_url: 'https://example.com/post', repeat_of: null }));
const noDate = async () => null;

describe('Dec 26 memo', () => {
  test('GPT-Ada catch-up is caught without a model, other catch-ups stay', () => {
    const problems = codeChecks(listStories(memo26), earlier, TODAY);
    expect(problems.map(p => p.id)).toEqual(['Q1']);
    expect(problems[0].reason).toContain('GPT-Ada');
  });

  test('the launch sweep no longer reports GPT-Ada as missed', () => {
    expect(matchTerms('GPT-Ada (OpenAI Voyager)')).toContain('gpt-ada');
    expect(findUncovered([{ lab: 'OpenAI', model: 'GPT-Ada (OpenAI Voyager)' }], earlier.join('\n').toLowerCase())).toEqual([]);
  });

  test('both stories leave every part of the memo when no rewrite is possible', async () => {
    const { content, report } = await runFinalCheck({ content: memo26, previousMemos: earlier, today: TODAY, anthropic: claude([KARPATHY, ...DATED]), pageDate: noDate });
    expect(report.removed).toHaveLength(2);
    expect(content).not.toMatch(/Karpathy|GPT-Ada/);
    expect(content).toContain('### Notion - New Research');
    expect(content).toContain('## Quick Hits');
    expect(content).toContain('Aion 1.0 Instruct');
    expect(content).toContain('## Sit With This');
    expect(content.startsWith('---\ntitle: "')).toBe(true);
  });
});

describe('dates and repeats', () => {
  const stories = listStories(memo26);

  test('reads the date inside an X post link', () => {
    expect(xPostDate('https://x.com/karpathy/status/2004607146781278521')).toBe('2025-12-26');
    expect(xPostDate('https://x.com/karpathy')).toBeNull();
    const old = listStories(memo26.replace('2135423469009678683', '2004607146781278521'));
    expect(codeChecks(old, [], TODAY).map(p => p.id)).toEqual(['D3']);
  });

  test('ignores an old date with no evidence, and dates inside 14 days', () => {
    expect(judge([{ ...KARPATHY, evidence_url: null }], stories, [], TODAY)).toEqual([]);
    expect(judge([{ ...KARPATHY, first_published: '2026-12-12' }], stories, [], TODAY)).toEqual([]);
    expect(judge([{ ...KARPATHY, first_published: '2026-12-11' }], stories, [], TODAY)).toHaveLength(1);
  });

  test('a repeat must point at a real story, and only the later copy goes', () => {
    const past = [{ id: 'P1', date: '2026-12-11', title: 'Notion - A year of workspace data' }];
    expect(judge([{ id: 'D1', repeat_of: 'P1' }], stories, past, TODAY)[0].reason).toContain('2026-12-11');
    expect(judge([{ id: 'D1', repeat_of: 'P99' }], stories, past, TODAY)).toEqual([]);
    expect(judge([{ id: 'D1', repeat_of: 'Q1' }, { id: 'Q1', repeat_of: 'D1' }], stories, past, TODAY).map(p => p.id)).toEqual(['Q1']);
  });

  test('finds the answer after prose that contains brackets', () => {
    expect(parseVerdicts('I checked [D1] and [D3].\n[{"id":"D1"}]')).toEqual([{ id: 'D1' }]);
    expect(parseVerdicts('no answer')).toBeNull();
  });
});

describe('runFinalCheck', () => {
  const clean = memo26.replace(listStories(memo26)[2].raw, '').replace(/^- \*\*OpenAI \(Catch-up.*\n/m, '').replace(/, and Andrej Karpathy[\s\S]*?this week\./, '.');

  test('rewrites once, checks again and uses the clean draft untouched', async () => {
    const seen = [];
    const { content } = await runFinalCheck({
      content: memo26, previousMemos: earlier, today: TODAY, anthropic: claude([KARPATHY, ...DATED], DATED), pageDate: noDate,
      rewrite: async f => { seen.push(f); return clean; },
    });
    expect(seen).toHaveLength(1);
    expect(seen[0]).toContain('first published 2026-01-26');
    expect(content).toBe(clean);
  });

  test('if the search fails, code checks still apply and the memo still goes out', async () => {
    const down = { messages: { create: async () => { throw new Error('down'); } } };
    const { content, report } = await runFinalCheck({ content: memo26, previousMemos: earlier, today: TODAY, anthropic: down, pageDate: async () => '2026-12-23' });
    expect(report.modelError).toBe('down');
    expect(content).not.toContain('GPT-Ada');
    expect(content).toContain('Karpathy');
  });

  test('clears leftover mentions by story name when the company has another story', () => {
    const memo21 = read('2026-12-21');
    const story = listStories(memo21).find(x => x.title.includes('Gemini 3 Flash'));
    const out = removeStories(memo21, [{ id: story.id, kind: story.kind, story, name: 'Gemini 3 Flash', reason: 'old' }]);
    expect(out.split('### ')[0]).not.toContain('Gemini 3 Flash');
    expect(out).toContain('### Varun Mohan / Google');
  });

  test('refuses to send a memo with nothing left', () => {
    const all = listStories(memo26).map(story => ({ id: story.id, kind: story.kind, story, reason: 'x' }));
    expect(() => removeStories(memo26, all)).toThrow('nothing new to send');
  });
});

describe('Dec 29 memo: no confirmed date, no detailed story', () => {
  const DAY29 = '2026-12-29';
  const memo29 = read(DAY29);
  const LANGCHAIN = 'https://www.langchain.com/blog/towards-automating-eval-engineering';
  const found = (id, date) => ({ id, first_published: date, evidence_url: date && 'https://example.com/post', repeat_of: null });
  const run = (verdicts, pageDate) => runFinalCheck({ content: memo29, previousMemos: [], today: DAY29, anthropic: claude(verdicts), pageDate });
  const others = [found('D2', '2026-12-28'), found('D3', '2026-12-29')];

  test('the July 22 LangChain lead is dropped when the search finds no date', async () => {
    const { content, report } = await run([found('D1', null), ...others], noDate);
    expect(report.removed.map(p => p.reason)).toEqual(['no confirmed publication date']);
    expect(content).not.toMatch(/LangChain/);
    expect(content).toMatch(/^title: "AWS Bedrock/m);
    expect(content).toContain('### Google - Gemini Live');
    expect(content).toContain('Luma AI');
  });

  test('the source page date wins when the search calls it new', async () => {
    const { report } = await run([found('D1', DAY29), ...others], async u => (u === LANGCHAIN ? '2026-07-22' : null));
    expect(report.removed).toEqual([expect.objectContaining({ reason: `first published 2026-07-22 (${LANGCHAIN})` })]);
  });

  test('a recent source page date is enough without the search', async () => {
    const down = { messages: { create: async () => { throw new Error('down'); } } };
    const r = await checkMemo({ content: memo29, previousMemos: [], today: DAY29, anthropic: down, pageDate: async u => (u.includes('aws.amazon.com') ? '2026-12-28' : null) });
    expect(r.problems.map(p => p.id)).toEqual(['D1', 'D3']);
  });

  test('a date with no evidence, or in the future, does not count', async () => {
    const { report } = await run([{ ...found('D1', DAY29), evidence_url: null }, found('D2', '2027-02-01'), others[1]], noDate);
    expect(report.removed).toHaveLength(2);
  });

  test('Quick Hits with no confirmed date still run', async () => {
    const r = await checkMemo({ content: memo29, previousMemos: [], today: DAY29, anthropic: claude([found('D1', DAY29), ...others]), pageDate: noDate });
    expect(r.problems).toEqual([]);
  });

  test('reads the article date, not the modified date or another entry on the page', () => {
    const ld = o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
    expect(publishedDate(ld({ '@type': 'BlogPosting', dateModified: '2026-12-29T03:12:48.965Z', datePublished: '2026-07-22T16:55:00.000Z' }))).toBe('2026-07-22');
    expect(publishedDate('<meta property="article:published_time" content="2026-12-28T09:08:11-08:00">')).toBe('2026-12-28');
    expect(publishedDate(ld({ '@graph': [{ '@type': 'WebPage', datePublished: '2022-04-10' }] }))).toBeNull();
    expect(publishedDate(ld({ '@type': 'CollectionPage', mainEntity: { itemListElement: [{ datePublished: '2026-12-28' }] } }))).toBeNull();
    expect(publishedDate('<time>July 22, 2026</time>')).toBeNull();
  });
});

describe('Jan 2 memo: a rewrite must not lose confirmed stories', () => {
  const DAY = '2027-01-02';
  const item = (title, slug) => `### ${title}\n**Source:** https://example.com/${slug}\n\n**What happened:** Something.\n\n---\n\n`;
  const memo = (...items) => `---\ntitle: "Daily"\ndate: ${DAY}\n---\n\n## The Short Version\n\nNews.\n\n---\n\n${items.join('')}## Quick Hits\n\n- **Mastra**: Postmortem: https://example.com/mastra\n`;
  const GOOD = item('Simon Willison - 2026 in LLMs', 'good');
  const GOOD2 = item('LangChain - New evals', 'good2');
  const OLD1 = item('Notion - Next Era', 'old1');
  const OLD2 = item('Perplexity - Terms', 'old2');
  const pageDate = async u => (u.includes('/good') ? '2027-01-01' : '2026-11-05');
  const run = rewrite => runFinalCheck({ content: memo(OLD1, GOOD), previousMemos: [], today: DAY, anthropic: claude([{ id: 'Q1' }]), pageDate, rewrite });

  test('keeps the first draft when every rewrite is worse', async () => {
    const { content } = await run(async () => memo(OLD2));
    expect(content).toContain('### Simon Willison');
    expect(content).not.toMatch(/Next Era|### Perplexity/);
  });

  test('tells the rewrite what to keep and how old is too old, and tries twice at most', async () => {
    const seen = [];
    await run(async f => { seen.push(f); return memo(OLD2); });
    expect(seen).toHaveLength(2);
    expect(seen[0]).toMatch(/Keep each one[\s\S]*Simon Willison[\s\S]*on or after 2026-12-19[\s\S]*Notion - Next Era/);
    expect(seen[1]).toContain('Perplexity - Terms');
  });

  test('uses the rewrite when it has more confirmed stories', async () => {
    const { content } = await run(async () => memo(GOOD, GOOD2));
    expect(content).toBe(memo(GOOD, GOOD2));
  });

  test('a story rejected as old cannot return behind a new link', async () => {
    const DUO = item('Dare Obasanjo - Duolingo as the Cautionary Tale for AI Cost Cuts', 'old-duolingo');
    const DUO_AGAIN = item('Dare Obasanjo - Duolingo as the Cautionary Tale for AI-Driven Cost Cuts', 'good-duolingo-copy');
    const other = item('Dare Obasanjo - Neoclouds Look Weak', 'good-neoclouds');
    const { content } = await runFinalCheck({ content: memo(DUO, GOOD), previousMemos: [], today: DAY, anthropic: claude([{ id: 'Q1' }]), pageDate, rewrite: async () => memo(DUO_AGAIN, GOOD, other) });
    expect(content).not.toContain('Duolingo');
    expect(content).toContain('### Simon Willison');
    expect(content).toContain('### Dare Obasanjo - Neoclouds');
  });
});
