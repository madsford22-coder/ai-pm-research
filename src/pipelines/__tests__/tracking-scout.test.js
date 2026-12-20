const fs = require('fs');
const os = require('os');
const path = require('path');
const { trackingScoutPipeline, filterSuggestions, parseSuggestions } = require('../tracking-scout');

const fake = list => ({ messages: { create: async () => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(list) }] }) } });

describe('tracking scout', () => {
  test('replay: Hark gets suggested, already tracked Instinct and Muse do not', async () => {
    const history = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ts-')), 'h.json');
    const r = await trackingScoutPipeline({
      anthropic: fake([
        { type: 'company', name: 'Hark', why: 'Privacy-focused assistant', url: 'https://techcrunch.com/2026/10/06/hark' },
        { type: 'company', name: 'Instinct', why: 'Personal agent', url: 'https://x' },
        { type: 'person', name: 'Noah Shinn', why: 'Founder', url: 'https://x' },
      ]),
      today: '2026-10-12',
      trackedCompanies: ['Instinct', 'Meta'],
      trackedPeople: ['Noah Shinn'],
      historyFile: history,
    });
    expect(r.suggestions.map(s => s.name)).toEqual(['Hark']);
    expect(JSON.parse(fs.readFileSync(history, 'utf-8'))).toEqual({ hark: '2026-10-12' });
  });

  test('does not repeat a suggestion within four weeks', () => {
    const s = [{ type: 'company', name: 'Hark' }];
    expect(filterSuggestions(s, [], { hark: '2026-10-12' }, '2026-10-19')).toEqual([]);
    expect(filterSuggestions(s, [], { hark: '2026-10-12' }, '2026-11-16')).toHaveLength(1);
  });

  test('matches tracked names loosely', () => {
    const s = [{ type: 'company', name: 'Windsurf' }, { type: 'company', name: 'Amazon' }];
    expect(filterSuggestions(s, ['Windsurf (Codeium)', 'Amazon / AWS'], {}, '2026-12-21')).toEqual([]);
  });

  test('empty list parses as no suggestions, junk as unreadable', () => {
    expect(parseSuggestions('[]')).toEqual([]);
    expect(parseSuggestions('nothing')).toBeNull();
  });
});
