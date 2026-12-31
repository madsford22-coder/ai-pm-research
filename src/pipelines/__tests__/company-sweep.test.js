const path = require('path');
const { companySweepPipeline, formatCompanySweepMarkdown, companySites, parseItems, filterItems, buildPrompt } = require('../company-sweep');

const UPDATES = path.join(__dirname, '..', '..', '..', 'updates');
const COMPANIES = `# Companies\n\n## Runway\n**Primary sources:**\n- https://runway.com/blog (feed_url: scrape)\n\n---\n\n## Thinking Machines Lab\n**Primary sources:**\n- https://thinkingmachines.ai/blog/ (feed_url: scrape)\n- https://thinkingmachines.ai/news/ (feed_url: scrape)\n`;

const fakeClaude = answers => {
  let i = 0;
  return { messages: { create: async () => {
    const a = answers[Math.min(i++, answers.length - 1)];
    if (a instanceof Error) throw a;
    return { stop_reason: 'end_turn', content: [{ type: 'text', text: a }] };
  } } };
};

describe('company web sweep', () => {
  test('reads site domains from companies.md', () => {
    const sites = companySites(COMPANIES, ['Runway', 'Thinking Machines Lab', 'Missing Co']);
    expect(sites[0]).toEqual({ name: 'Runway', domains: ['runway.com'] });
    expect(sites[1].domains).toEqual(['thinkingmachines.ai']);
    expect(sites[2].domains).toEqual([]);
    expect(buildPrompt('2026-12-21', sites)).toContain('Runway (runway.com)');
  });

  test('keeps in-window items for listed companies and drops old, unknown or already covered ones', () => {
    const items = [
      { company: 'runway', title: 'Gen-6', date: '2026-12-20', url: 'https://runway.com/news/gen-6' },
      { company: 'Runway', title: 'Old', date: '2026-12-01', url: 'https://runway.com/news/old' },
      { company: 'Someone Else', title: 'X', date: '2026-12-20', url: 'https://x.com/a' },
      { company: 'Runway', title: 'Dup', date: '2026-12-20', url: 'https://runway.com/news/gen-6/' },
      { company: 'Runway', title: 'Covered', date: '2026-12-20', url: 'https://runway.com/news/covered' },
    ];
    const out = filterItems(items, { names: ['Runway'], today: '2026-12-21', memoText: 'see https://runway.com/news/covered' });
    expect(out.map(i => i.title)).toEqual(['Gen-6']);
    expect(out[0].company).toBe('Runway');
  });

  test('parses JSON with prose around it, returns null on junk', () => {
    expect(parseItems('Here:\n[{"company":"Runway","title":"A","date":"2026-12-20","url":"https://runway.com/a"}]')).toHaveLength(1);
    expect(parseItems('[]')).toEqual([]);
    expect(parseItems('no json')).toBeNull();
  });

  test('replay: Thinking Machines TinkerBench (Dec 18) is found for the Dec 19 memo', async () => {
    const answer = JSON.stringify([{ company: 'Thinking Machines Lab', title: 'TinkerBench', date: '2026-12-18', what: 'Benchmark for agents that fine-tune models', url: 'https://thinkingmachines.ai/news/tinkerbench' }]);
    const companies = companySites(COMPANIES, ['Runway', 'Thinking Machines Lab']);
    const result = await companySweepPipeline({ anthropic: fakeClaude([answer]), today: '2026-12-19', companies, updatesDir: UPDATES });
    expect(result.found.map(i => i.title)).toEqual(['TinkerBench']);
    expect(formatCompanySweepMarkdown(result)).toContain('### Thinking Machines Lab: TinkerBench');
  });

  test('a failed batch is reported as unchecked, not quiet', async () => {
    const companies = companySites(COMPANIES, ['Runway', 'Thinking Machines Lab']);
    const err = new Error('overloaded');
    await expect(companySweepPipeline({ anthropic: fakeClaude([err]), today: '2026-12-21', companies, updatesDir: UPDATES })).rejects.toThrow('every batch failed');
    const result = { checked: ['Runway'], failed: ['Runway'], found: [] };
    expect(formatCompanySweepMarkdown(result)).toContain('Treat them as unchecked');
  });

  test('a site that refuses readers gets its own search and a 7 day window', async () => {
    const text = `${COMPANIES}\n## Perplexity\n**What to watch for:**\n- Personal CFO\n**Primary sources:**\n- https://www.perplexity.ai/hub/blog (feed_url: scrape)\n`;
    const companies = companySites(text, ['Runway', 'Perplexity'], ['Perplexity']);
    const prompts = [];
    const anthropic = { messages: { create: async r => {
      prompts.push(r);
      const c = r.messages[0].content.includes('- Perplexity (') ? 'Perplexity' : 'Runway';
      return { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify([{ company: c, title: c, date: '2026-12-14', url: `https://${c}.com/a` }]) }] };
    } } };
    const result = await companySweepPipeline({ anthropic, today: '2026-12-19', companies, updatesDir: '/nope' });
    expect(prompts).toHaveLength(3);
    expect(prompts[0].messages[0].content).toMatch(/refuses automated readers[\s\S]*Personal CFO/);
    expect(prompts[0].tools[0].max_uses).toBe(6);
    expect(prompts[1].messages[0].content).toMatch(/only for these topics:\n- Personal CFO/);
    expect(prompts[2].messages[0].content).not.toContain('refuses automated readers');
    // Five days old: inside the blocked window, outside the normal one
    expect(result.found.map(i => i.company)).toEqual(['Perplexity']);
  });
});
