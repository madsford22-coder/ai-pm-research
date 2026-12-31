const fs = require('fs');
const os = require('os');
const path = require('path');
const { addQueuedItems } = require('../lib/queued-items');
const { listStories } = require('../lib/final-check');

const root = path.join(__dirname, '..', '..');
const memo = fs.readFileSync(path.join(root, 'updates', 'daily', '2026', '2026-12-31.md'), 'utf-8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'queue-'));
fs.writeFileSync(path.join(dir, '2027-01-01-test.md'), '### Acme - Late Story (Catch-up)\n**Source:** https://acme.com/a\n\nBody\n');
const run = (today, previousMemos = [], content = memo) => addQueuedItems(content, { dir, today, previousMemos });

describe('queued stories', () => {
  test('goes in as the last detailed story and leaves the rest alone', () => {
    const { content, added } = run('2027-01-01');
    expect(added).toEqual(['Acme - Late Story (Catch-up)']);
    const before = listStories(memo), after = listStories(content);
    expect(after).toHaveLength(before.length + 1);
    expect(after.filter(s => s.kind === 'detailed').pop().subject).toBe('Acme');
    expect(content).not.toMatch(/---\s+---/);
    expect(content.slice(content.indexOf('## Quick Hits'))).toBe(memo.slice(memo.indexOf('## Quick Hits')));
  });

  test('waits for its day, covers a skipped day, then expires', () => {
    expect(run('2026-12-31').added).toEqual([]);
    expect(run('2027-01-02').added).toHaveLength(1);
    expect(run('2027-01-05').added).toEqual([]);
  });

  test('never runs twice', () => {
    const first = run('2027-01-01').content;
    expect(run('2027-01-02', [first]).added).toEqual([]);
    expect(run('2027-01-01', [], first).content).toBe(first);
  });

  test('no queue folder is fine', () => {
    expect(addQueuedItems(memo, { dir: '/nope', today: '2027-01-01' })).toEqual({ content: memo, added: [] });
  });
});
