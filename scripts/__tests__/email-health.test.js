const { generateHealthBlock, buildEmailFromFile } = require('../send-email-notification');

const report = {
  sourceHealth: {
    totals: { sources: 67, companies: 39, companiesHealthy: 36, healthy: 40 },
    results: [{ status: 'broken' }],
    fixes: [{ company: 'Vercel', url: 'https://vercel.com/changelog', newFeed: 'https://vercel.com/changelog/feed' }],
    newFixes: ['https://vercel.com/changelog'],
    newlyUnhealthy: [{ company: 'Adobe', url: 'https://blog.adobe.com/', status: 'broken', detail: 'HTTP 404' }],
    blind: ['Perplexity'],
  },
  launchSweep: { uncovered: [{ lab: 'Google', model: 'Gemini Titanium', date: '2026-12-16', url: 'https://deepmind.google/' }] },
};

describe('pipeline health in the notification email', () => {
  test('shows missed launches, new fixes and new breakages', () => {
    const html = generateHealthBlock(report, '2026-12-20'); // Sunday
    expect(html).toContain('only you get this');
    expect(html).toContain('Gemini Titanium');
    expect(html).toContain('vercel.com/changelog/feed');
    expect(html).toContain('Adobe');
    expect(html).not.toContain('Weekly check');
  });

  test('stays out of the email on a clean non-Monday', () => {
    const clean = { sourceHealth: { ...report.sourceHealth, newFixes: [], newlyUnhealthy: [] }, launchSweep: { uncovered: [] } };
    expect(generateHealthBlock(clean, '2026-12-20')).toBe('');
  });

  test('Mondays always get the weekly summary line', () => {
    const clean = { sourceHealth: { ...report.sourceHealth, newFixes: [], newlyUnhealthy: [] }, launchSweep: { uncovered: [] } };
    const html = generateHealthBlock(clean, '2026-12-21');
    expect(html).toContain('Weekly check: 36 of 39 companies have a working source');
    expect(html).toContain('Perplexity');
  });

  test('the subscriber broadcast path never includes pipeline health', () => {
    // send-buttondown-broadcast.js calls buildEmailFromFile(today, true, null) with no report
    const { html } = buildEmailFromFile('2026-12-20', true, null);
    expect(html).not.toContain('Pipeline health');
    const withReport = buildEmailFromFile('2026-12-20', true, null, {}, null, report).html;
    expect(withReport).toContain('Pipeline health');
  });
});

describe('tracking scout in the notification email', () => {
  test('shows suggestions with type and source', () => {
    const r = { trackingScout: { suggestions: [{ type: 'company', name: 'Hark', why: 'Privacy-first assistant that acts for you', url: 'https://techcrunch.com/2026/10/06/hark/' }] } };
    const html = generateHealthBlock(r, '2026-12-21');
    expect(html).toContain('Suggested for tracking');
    expect(html).toContain('Hark');
    expect(html).toContain('(Company)');
  });
});

describe('reply hint', () => {
  const { addReplyHint, REPLY_MARKER } = require('../send-email-notification');
  test('personal email gets the reply marker', () => {
    expect(addReplyHint('<html><body>x</body></html>')).toContain(REPLY_MARKER);
  });
  test('subscriber email never has it', () => {
    const { html } = buildEmailFromFile('2026-12-20', true, null);
    expect(html).not.toContain(REPLY_MARKER);
  });
});

describe('reply-to alias', () => {
  const { replyToAddress, createMessage } = require('../send-email-notification');
  test('gmail gets the +computer alias', () => {
    expect(replyToAddress('madsford22@gmail.com')).toBe('madsford22+computer@gmail.com');
    expect(replyToAddress('someone@example.com')).toBeNull();
    const raw = Buffer.from(createMessage('madsford22@gmail.com', 'Hi', '<p>x</p>').replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString();
    expect(raw).toContain('Reply-To: madsford22+computer@gmail.com');
  });
});

describe('company web search in the notification email', () => {
  const clean = { sourceHealth: { ...report.sourceHealth, newFixes: [], newlyUnhealthy: [] }, launchSweep: { uncovered: [] } };
  test('a failed search shows up even on a quiet non-Monday', () => {
    const html = generateHealthBlock({ ...clean, companySweep: { failed: ['Runway', 'Cohere'], found: [] } }, '2026-12-22');
    expect(html).toContain('Web search failed today');
    expect(html).toContain('Runway, Cohere');
  });
  test('a successful search adds nothing on a quiet non-Monday', () => {
    expect(generateHealthBlock({ ...clean, companySweep: { failed: [], found: [] } }, '2026-12-22')).toBe('');
  });
  test('Monday line says the blind companies are covered by web search', () => {
    expect(generateHealthBlock(clean, '2026-12-21')).toContain('covered by the daily web search');
  });
});
