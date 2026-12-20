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
