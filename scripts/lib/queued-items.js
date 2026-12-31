/**
 * Stories Madison asked to add by hand, such as a catch-up on something the
 * memo missed. Each is a file in context/queued-items named for the first memo
 * it should run in (YYYY-MM-DD-anything.md) and holds one "### " story.
 *
 * A story runs once. If its day has no memo, it goes in the next one, up to
 * MAX_WAIT_DAYS later.
 */

const fs = require('fs');
const path = require('path');

const MAX_WAIT_DAYS = 3;

function addQueuedItems(content, { dir, today, previousMemos = [] }) {
  const added = [];
  if (!fs.existsSync(dir)) return { content, added };
  const day = d => Date.parse(`${d}T12:00:00Z`) / 86400000;
  let out = content;
  for (const file of fs.readdirSync(dir).sort()) {
    const date = (file.match(/^(\d{4}-\d{2}-\d{2}).*\.md$/) || [])[1];
    if (!date) continue;
    const wait = day(today) - day(date);
    if (!(wait >= 0 && wait <= MAX_WAIT_DAYS)) continue;
    const story = fs.readFileSync(path.join(dir, file), 'utf-8').trim();
    const heading = (story.match(/^### .+$/m) || [])[0];
    if (!heading || [out, ...previousMemos].some(m => m.includes(heading))) continue;
    // Last detailed story, just above the closing sections
    const at = out.search(/^## (?:Quick Hits|The Thread|Sit With This)/m);
    const head = (at === -1 ? out : out.slice(0, at)).trimEnd().replace(/\n---$/, '').trimEnd();
    const tail = at === -1 ? '' : out.slice(at);
    out = `${head}\n\n---\n\n${story}\n\n---\n\n${tail}`;
    added.push(heading.replace(/^### /, ''));
  }
  return { content: out, added };
}

module.exports = { addQueuedItems };
