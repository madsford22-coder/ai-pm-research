const fs = require('fs');
const path = require('path');
const { listStories, runFinalCheck } = require('../lib/final-check');
const { peopleDirectory, parsePost, authorProblems } = require('../lib/post-author');

const root = path.join(__dirname, '..', '..');
const people = fs.readFileSync(path.join(root, 'context', 'people.md'), 'utf-8');
const directory = peopleDirectory(people);
const read = d => fs.readFileSync(path.join(root, 'updates', 'daily', '2026', `${d}.md`), 'utf-8');
const by = (name, handle) => async () => ({ name, handle });
const hit = line => listStories(`## Quick Hits\n\n${line}\n`);
const check = (line, postAuthor, credited_to) => authorProblems(hit(line), { directory, postAuthor, verdicts: [{ id: 'Q1', credited_to }] });
const POST = 'https://x.com/mustafasuleyman/status/2136901877392671152';

describe('credited person against the author of the linked post', () => {
  test("Suleyman's post credited to Dario Amodei is flagged, even when X cannot be reached", async () => {
    const line = `- **Dario Amodei / Anthropic**: Reflecting on when he started Inflection five years ago (2026-12-26): ${POST}`;
    for (const lookup of [by('Mustafa Suleyman', 'mustafasuleyman'), async () => null]) {
      const [p] = await check(line, lookup);
      expect(p.reason).toContain('credits Dario Amodei, but the linked post is by Mustafa Suleyman');
    }
  });

  test('the right person passes, including unlisted people and accounts under a nickname', async () => {
    expect(await check(`- **Mustafa Suleyman (Microsoft AI)**: Predictions: ${POST}`, by('Mustafa Suleyman', 'mustafasuleyman'))).toEqual([]);
    expect(await check('- **Clement Delangue**: Open models: https://x.com/ClementDelangue/status/2126322165364719677', by('clem 🤗', 'ClementDelangue'.toLowerCase()), 'Clement Delangue')).toEqual([]);
    expect(await check('- **Fei-Fei Li**: Atlas: https://x.com/drfeifei/status/2126322165364719677', by('Fei-Fei Li', 'drfeifei'), 'Fei-Fei Li')).toEqual([]);
  });

  test('published memos: a link with the right name in it but someone else\'s post is flagged', async () => {
    const wrong = { '2115098072535494868': ['Simon Taylor', 'sytaylor'], '2107185534359761051': ['Tibo', 'thsottiaux'] };
    const postAuthor = async p => (wrong[p.id] ? { name: wrong[p.id][0], handle: wrong[p.id][1] } : null);
    const ids = async memo => (await authorProblems(listStories(memo), { directory, postAuthor })).map(p => p.id);
    // Both memos have since been corrected, so put the original wrong links back for this test.
    const asPublished = (d, right, wrongId) => {
      expect(read(d)).toContain(right);
      return read(d).replace(right, wrongId);
    };
    expect(await ids(asPublished('2026-10-29', '2114796685251826016', '2115098072535494868'))).toEqual(['Q2']);
    expect(await ids(asPublished('2026-10-06', '2107166751742156800', '2107185534359761051'))).toEqual(['D3']);
    expect(await ids(read('2026-10-29'))).toEqual([]);
    expect(await ids(read('2026-10-06'))).toEqual([]);
  });

  test('stories that credit nobody, name the real author, or use a company account pass', async () => {
    const other = by('Tibo', 'thsottiaux');
    expect(await check(`- **Codex**: New limits: ${POST}`, other)).toEqual([]);
    expect(await check(`- **Dan Shipper**: Shared a post by Tibo on Codex: ${POST}`, other)).toEqual([]);
    expect(await check(`- **Harrison Chase (LangChain)**: Goals shipped: ${POST}`, by('LangChain', 'langchain'))).toEqual([]);
    expect(await check('- **Dan Shipper**: Interview: https://example.com/interview', other)).toEqual([]);
  });

  test('a name the model read must be in the story, and an unknown author is not proof', async () => {
    const line = '- **Codex**: Jane Doe says limits are going up: https://x.com/someone/status/2126322165364719677';
    expect(await check(line, by('Tibo', 'thsottiaux'), 'Jane Doe')).toHaveLength(1);
    expect(await check(line, by('Tibo', 'thsottiaux'), 'John Roe')).toEqual([]);
    expect(await check(line, async () => null, 'Jane Doe')).toEqual([]);
  });

  test('reads the account from post links only', () => {
    expect(parsePost('https://www.linkedin.com/posts/lennyrachitsky_a-post-activity-1')).toMatchObject({ site: 'linkedin', handle: 'lennyrachitsky' });
    expect(parsePost('https://x.com/karpathy')).toBeNull();
  });

  test('the final check asks for a rewrite, then removes the story if it is still wrong', async () => {
    const story = (who, id) => `### ${who} - Personal agents\n**Source:** https://x.com/karrisaarinen/status/${id}\n\n**What happened:** ${who} switched.\n\n---\n\n`;
    const memo = `---\ntitle: "Agents"\ndate: 2026-10-06\n---\n\n${story('Karri Saarinen', '2107185534359761051')}${story('Dan Shipper', '2107166751742156800')}## Sit With This\n\nThink.\n`;
    const feedback = [];
    const { content, report } = await runFinalCheck({
      content: memo, previousMemos: [], today: '2026-10-06', people, pageDate: async () => null,
      anthropic: { messages: { create: async () => { throw new Error('down'); } } },
      postAuthor: async p => (p.id === '2107185534359761051' ? { name: 'Tibo', handle: 'thsottiaux' } : { name: 'Dan Shipper', handle: 'danshipper' }),
      rewrite: async f => { feedback.push(f); return null; },
    });
    expect(feedback[0]).toContain('Do not just swap the name');
    expect(feedback[0]).not.toContain('no confirmed publication date');
    expect(report.removed).toHaveLength(1);
    expect(content).not.toContain('Saarinen');
    expect(content).toContain('Dan Shipper');
  });
});
