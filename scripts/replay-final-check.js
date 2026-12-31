#!/usr/bin/env node
/**
 * Replay the final memo check on an already published memo. Prints what it
 * would flag and the memo it would leave. Saves and sends nothing.
 *
 * Usage: node scripts/replay-final-check.js --date YYYY-MM-DD
 */
const fs = require('fs');
const path = require('path');
const { checkMemo, removeStories } = require('./lib/final-check');

const root = path.join(__dirname, '..');
const Anthropic = require(path.join(root, 'tooling', 'node_modules', '@anthropic-ai', 'sdk'));
const read = d => {
  const f = path.join(root, 'updates', 'daily', d.slice(0, 4), `${d}.md`);
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf-8') : null;
};

async function main() {
  const today = process.argv[process.argv.indexOf('--date') + 1];
  const content = read(today);
  if (!content) throw new Error(`No memo for ${today}`);
  const previousMemos = [];
  for (let i = 1; i <= 14; i++) {
    const memo = read(new Date(Date.parse(`${today}T12:00:00Z`) - i * 86400000).toISOString().slice(0, 10));
    if (memo) previousMemos.push(memo);
  }
  const r = await checkMemo({ content, previousMemos, today, people: fs.readFileSync(path.join(root, 'context', 'people.md'), 'utf-8'), log: m => console.log(m), anthropic: new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }) });
  console.log(`\n===== ${today}: ${r.stories.length} stories, ${r.problems.length} flagged${r.modelError ? ` (SEARCH FAILED: ${r.modelError})` : ''}`);
  for (const s of r.stories) {
    const p = r.problems.find(x => x.id === s.id);
    const v = r.verdicts.find(x => x.id === s.id) || {};
    console.log(`${p ? 'FLAG' : 'ok  '} [${s.id}] ${s.title.slice(0, 100)}\n       ${p ? p.reason : ''} | source_page=${(r.sources.get(s.id) || {}).date || null} first_published=${v.first_published} repeat_of=${v.repeat_of} credited_to=${v.credited_to} note=${v.note}`);
  }
  if (r.problems.length) console.log(`----- memo after removal\n${removeStories(content, r.problems).slice(0, 1500)}`);
  if (r.modelError) process.exitCode = 1;
}

main().catch(err => { console.error(err); process.exit(1); });
