const { buildSeenSet, filterCollectedData, normalizeUrl, isProfileUrl } = require('../lib/dedupe-collected');
const { removeRepeatedQuickHits, recentStories } = require('../lib/quick-hits-dedupe');

const memo = (hits, items = '') => `---\ntitle: "T"\n---\n\n${items}\n## Quick Hits\n\n${hits.join('\n')}\n\n## The Thread\n\nThread text.\n\n---\n\n## Sit With This\n\nQuestion.`;
const KANJUN = 'https://ideas.imbue.com/p/who-does-your-ai-serve';

describe('collected people data', () => {
  const seen = buildSeenSet([KANJUN, 'https://x.com/amandaaskell/status/1', 'https://x.com/noahrshinn']);
  const wrap = body => `## People Activity (Last 3 Days)\n\n${body}\n\n*No activity found for: Someone*\n\n## Company Updates\n`;

  test('drops covered items from free-form search results and keeps new ones', () => {
    const { text, removed } = filterCollectedData(wrap(
      `### Kanjun Qiu\n**Who does your AI serve?**\nAn essay on agents.\nURL: ${KANJUN}\nDate: 2026-12-16\n\n**A new essay**\nFresh take.\nURL: https://ideas.imbue.com/p/new\nDate: 2026-12-24`), seen);
    expect(removed).toHaveLength(1);
    expect(text).not.toContain('who-does-your-ai-serve');
    expect(text).not.toContain('2026-12-16');
    expect(text).toContain('A new essay');
    expect(text).toContain('Date: 2026-12-24');
  });

  test('drops the person entirely when nothing new is left', () => {
    const { text } = filterCollectedData(wrap(
      `### Amanda Askell\n1. Constitution update - https://x.com/AmandaAskell/status/1 (Dec 21)\n\n### Boris Cherny\n- [New](https://borischerny.com/new) (2026-12-24) See ${KANJUN}`), buildSeenSet(['https://x.com/AmandaAskell/status/1', KANJUN]));
    expect(text).not.toContain('Amanda Askell');
    expect(text).toContain('Boris Cherny');
    expect(text).toContain('No activity found for: Someone');
    expect(text).toContain('## Company Updates');
  });

  test('uses the bullet link, not links inside its summary', () => {
    const { removed } = filterCollectedData(wrap(`### Kanjun Qiu\n- [Essay](${KANJUN}) (2026-12-16) See https://example.com/other`), seen);
    expect(removed).toHaveLength(1);
  });

  test('a profile link never counts as covered', () => {
    expect(isProfileUrl(normalizeUrl('https://x.com/noahrshinn'))).toBe(true);
    expect(isProfileUrl(normalizeUrl('https://x.com/noahrshinn/status/2'))).toBe(false);
    const { removed } = filterCollectedData(wrap('### Noah Shinn\n- [Mobile app](https://x.com/noahrshinn) (2026-12-18)'), seen);
    expect(removed).toHaveLength(0);
  });
});

describe('removeRepeatedQuickHits', () => {
  test('removes a link covered before and leaves the rest of the memo alone', () => {
    const draft = memo([`- **Kanjun Qiu**: Essay on agents: ${KANJUN}`, '- **Figma**: New thing: https://figma.com/blog/new']);
    const { content, removed } = removeRepeatedQuickHits(draft, [memo([`- **Kanjun Qiu / Imbue**: Other words: ${KANJUN}`])]);
    expect(removed).toHaveLength(1);
    expect(content).toBe(draft.replace(`- **Kanjun Qiu**: Essay on agents: ${KANJUN}\n`, ''));
  });

  test('catches the same story retold behind a profile link, but not a different story', () => {
    const before = memo(['- **Mustafa Suleyman / Microsoft AI**: Announced MAI-Cyber-1-Flash model paired with MDASH security harness, hitting 96% on the CyberGym benchmark at half the cost (Dec 18, 2026): https://twitter.com/mustafasuleyman',
      '- **Noah Shinn**: Instinct now works in group chats on iMessage for everyone, not just invited users: https://x.com/noahrshinn']);
    const draft = memo(['- **Mustafa Suleyman**: Announced MAI-Cyber-1-Flash, claiming 96% on CyberGym benchmark (12pts above Mythos) at half the cost of comparable models: https://twitter.com/mustafasuleyman',
      "- **Noah Shinn**: Instinct's mobile app launched on the iOS App Store: https://x.com/noahrshinn"]);
    const { removed } = removeRepeatedQuickHits(draft, [before]);
    expect(removed.map(r => r.reason)).toEqual(['same story already covered']);
  });

  test('keeps a new episode of a recurring podcast', () => {
    const before = memo(['- **Teresa Torres**: New episode of All Things Product with Petra Wille on setting training expectations for product teams: https://www.producttalk.org/training']);
    const draft = memo(['- **Teresa Torres**: New All Things Product episode with Petra Wille on "Defining What Good Looks Like," framework-focused discussion on setting product quality bars: https://www.producttalk.org/good']);
    expect(removeRepeatedQuickHits(draft, [before]).removed).toHaveLength(0);
  });

  test("removes a link already used in today's detailed items", () => {
    const draft = memo(['- **LangChain**: Study: https://langchain.com/blog/study'], '### LangChain\n**Source:** https://langchain.com/blog/study\n');
    const { content } = removeRepeatedQuickHits(draft, []);
    expect(content).not.toContain('## Quick Hits');
    expect(content).toContain('## The Thread');
    expect(content).toContain('### LangChain');
  });

  test('a shared release notes page is not a repeat by itself', () => {
    const before = memo(['- **Figma**: Vector tools: https://www.figma.com/release-notes/']);
    const draft = memo(['- **Figma**: Slack agent ships: https://www.figma.com/release-notes/']);
    expect(removeRepeatedQuickHits(draft, [before]).removed).toHaveLength(0);
  });

  test('recentStories lists headings and Quick Hits', () => {
    const s = recentStories([memo([`- **Kanjun Qiu**: Essay on agents: ${KANJUN}`], '### Notion - Research\n')]);
    expect(s).toContain('- Notion - Research');
    expect(s).toContain('- Kanjun Qiu: Essay on agents');
  });
});
