const path = require('path');
const { launchSweepPipeline, matchTerms, findUncovered, parseLaunches, formatSweepMarkdown } = require('../launch-sweep');

const UPDATES = path.join(__dirname, '..', '..', '..', 'updates');
const fakeClaude = launches => ({
  messages: { create: async () => ({ content: [{ type: 'text', text: 'Here you go:\n' + JSON.stringify(launches) }] }) },
});

const NEON = { lab: 'Google', model: 'Gemini 4 Neon', date: '2026-11-18', what: 'New Gemini tier', url: 'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/' };

describe('launch sweep', () => {
  test('replay: the morning after Neon launched, the sweep flags it as uncovered', async () => {
    const result = await launchSweepPipeline({ anthropic: fakeClaude([NEON]), today: '2026-11-19', updatesDir: UPDATES });
    expect(result.uncovered.map(l => l.model)).toEqual(['Gemini 4 Neon']);
    expect(formatSweepMarkdown(result)).toContain('REQUIRED CATCH-UP');
  });

  test('replay: once the memos mention Neon, it is no longer flagged', async () => {
    const result = await launchSweepPipeline({ anthropic: fakeClaude([NEON]), today: '2026-11-28', updatesDir: UPDATES });
    expect(result.uncovered).toEqual([]);
  });

  test('model names match loosely but not on generic tier words', () => {
    expect(matchTerms('Gemini 4 Neon')).toContain('neon');
    expect(matchTerms('Google Gemini 4 Neon')).toContain('gemini 4 neon');
    expect(matchTerms('GPT-6.2 Pro')).not.toContain('pro');
    const memo = 'we covered gemini helium yesterday';
    const out = findUncovered([{ lab: 'Google', model: 'Gemini Helium' }, { lab: 'Google', model: 'Gemini Titanium' }], memo);
    expect(out.map(l => l.model)).toEqual(['Gemini Titanium']);
  });

  test('parses JSON even with prose around it, and survives junk', () => {
    expect(parseLaunches('Sure!\n[{"lab":"xAI","model":"Grok 6","date":"2026-12-01"}]\nDone')).toHaveLength(1);
    expect(parseLaunches('no json here')).toEqual([]);
    expect(parseLaunches('[{bad json}]')).toEqual([]);
  });
});

describe('launch sweep robustness', () => {
  const { launchSweepPipeline: run } = require('../launch-sweep');
  test('rebuilds JSON split across citation blocks', async () => {
    const claude = { messages: { create: async () => ({ stop_reason: 'end_turn', content: [
      { type: 'text', text: '[{"lab":"Google","model":"Gemini ' },
      { type: 'text', text: 'Titanium","date":"2026-12-16","what":"Cyber model",\n"url":"https://deepmind.google/"}]' },
    ] }) } };
    const r = await run({ anthropic: claude, today: '2026-12-21', updatesDir: UPDATES });
    expect(r.launches.map(l => l.model)).toEqual(['Gemini Titanium']);
  });

  test('continues a paused search turn', async () => {
    let calls = 0;
    const claude = { messages: { create: async () => (++calls === 1
      ? { stop_reason: 'pause_turn', content: [{ type: 'server_tool_use' }] }
      : { stop_reason: 'end_turn', content: [{ type: 'text', text: '[{"lab":"xAI","model":"Grok 6","date":"2026-12-15"}]' }] }) } };
    const r = await run({ anthropic: claude, today: '2026-12-21', updatesDir: UPDATES });
    expect(calls).toBe(2);
    expect(r.launches).toHaveLength(1);
  });

  test('an unreadable answer is a failure, not "nothing launched"', async () => {
    const claude = { messages: { create: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'I found several launches including Gemini Helium.' }] }) } };
    await expect(run({ anthropic: claude, today: '2026-12-21', updatesDir: UPDATES })).rejects.toThrow('unreadable');
  });
});
