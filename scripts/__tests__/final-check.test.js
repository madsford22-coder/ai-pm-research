const fs = require('fs');
const path = require('path');
const { listStories, xPostDate, codeChecks, parseVerdicts, judge, removeStories, runFinalCheck } = require('../lib/final-check');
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
    const { content, report } = await runFinalCheck({ content: memo26, previousMemos: earlier, today: TODAY, anthropic: claude([KARPATHY]) });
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
      content: memo26, previousMemos: earlier, today: TODAY, anthropic: claude([KARPATHY], [{ id: 'D1', first_published: null }]),
      rewrite: async f => { seen.push(f); return clean; },
    });
    expect(seen).toHaveLength(1);
    expect(seen[0]).toContain('first published 2026-01-26');
    expect(content).toBe(clean);
  });

  test('if the search fails, code checks still apply and the memo still goes out', async () => {
    const down = { messages: { create: async () => { throw new Error('down'); } } };
    const { content, report } = await runFinalCheck({ content: memo26, previousMemos: earlier, today: TODAY, anthropic: down });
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
