#!/usr/bin/env node
/**
 * Generate Monthly Highlights ("Monthly snapshot" on the home page)
 *
 * Picks three highlights from the month's daily issues so far:
 *   - strategic:        the most important strategic signal of the month
 *   - underrepresented: the best item from an underrepresented voice
 *   - product:          the best PM-craft piece (a Lenny episode, a Teresa Torres post, etc.)
 *
 * Writes updates/highlights/YYYY-MM.json. Only URLs that appear in the month's
 * issues are allowed. If generation fails, the existing file is left alone.
 *
 * Usage: node scripts/generate-monthly-highlights.js 2026 12
 */

const path = require('path');
const fs = require('fs');
const { readFileSafe, writeFileSafe, fileExists, ensureDirectoryExists } = require('../src/utils/file');
const { parseFrontmatter } = require('../src/utils/frontmatter');

const toolingNodeModules = path.join(__dirname, '..', 'tooling', 'node_modules');
if (fs.existsSync(toolingNodeModules)) {
  process.env.NODE_PATH = process.env.NODE_PATH
    ? toolingNodeModules + path.delimiter + process.env.NODE_PATH
    : toolingNodeModules;
  require('module')._initPaths();
}

const MODELS = ['claude-sonnet-5', 'claude-sonnet-5', 'claude-haiku-4-5-20251001'];
const SLOTS = ['strategic', 'underrepresented', 'product'];

function noEmDashes(s) {
  return String(s || '')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s*–\s*/g, '-')
    .trim();
}

function firstUrl(text) {
  const m = String(text || '').match(/https?:\/\/[^\s)>\]"]+/);
  return m ? m[0].replace(/[.,;:]+$/, '') : null;
}

// Collect every story and quick hit from the month as numbered candidates.
function collectCandidates(year, month) {
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const dir = path.join(__dirname, '..', 'updates', 'daily', String(year));
  if (!fileExists(dir)) return [];
  const files = fs.readdirSync(dir).filter(f => f.startsWith(monthKey) && f.endsWith('.md')).sort();
  const candidates = [];

  for (const file of files) {
    const date = file.replace('.md', '');
    const issueUrl = `/updates/daily/${year}/${date}`;
    const { content } = parseFrontmatter(readFileSafe(path.join(dir, file)));

    // Stories: ### or ## headings with a **Source:** line
    const storyRegex = /\n#{2,3} ([^\n]+)\n([\s\S]*?)(?=\n#{2,3} |\n## |$)/g;
    let m;
    while ((m = storyRegex.exec(content)) !== null) {
      const heading = m[1].trim();
      if (/^(The Short Version|Quick Hits|The Thread|Sit With This|Items)$/i.test(heading)) continue;
      const body = m[2];
      const sourceLine = (body.match(/\*\*Source:\*\*\s*([^\n]+)/) || [])[1];
      const url = firstUrl(sourceLine);
      if (!url) continue;
      const what = (body.match(/\*\*What happened:\*\*\s*([^\n]+)/) || [])[1] || '';
      const why = (body.match(/\*\*Why it matters for PMs:\*\*\s*([^\n]+)/) || [])[1] || '';
      const parts = heading.split(' - ');
      candidates.push({
        kind: 'story',
        date,
        issueUrl,
        source: parts.length > 1 ? parts[0].trim() : '',
        title: parts.length > 1 ? parts.slice(1).join(' - ').trim() : heading,
        url,
        text: `${what} ${why}`.trim().slice(0, 700),
      });
    }

    // Quick hits
    const qh = content.match(/## Quick Hits\s*\n([\s\S]*?)(?=\n## |$)/);
    if (qh) {
      for (const line of qh[1].split('\n')) {
        if (!/^\s*-\s+/.test(line)) continue;
        const url = firstUrl(line);
        if (!url) continue;
        const src = (line.match(/\*\*([^*]+)\*\*/) || [])[1] || '';
        const text = line.replace(/^\s*-\s+/, '').replace(/\*\*[^*]+\*\*:\s*/, '').replace(/:?\s*https?:\/\/\S+/, '').trim();
        candidates.push({ kind: 'quick hit', date, issueUrl, source: src.trim(), title: '', url, text: text.slice(0, 400) });
      }
    }
  }

  // De-duplicate by URL, keeping the first (earliest, fullest) mention
  const seen = new Set();
  return candidates.filter(c => (seen.has(c.url) ? false : seen.add(c.url)));
}

function buildPrompt(monthTitle, candidates) {
  const list = candidates.map((c, i) =>
    `[${i}] (${c.kind}, ${c.date}) ${c.source ? c.source + ': ' : ''}${c.title ? c.title + '. ' : ''}${c.text}\n    URL: ${c.url}`
  ).join('\n');

  return `You curate "Madison's Morning Memo," a daily AI newsletter for product managers. Pick the month's three highlights so far for ${monthTitle}, from the numbered candidates below.

Slots:
1. "strategic": the single most important strategic signal of the month for people building AI products (a market shift, a pricing or platform move, a big launch that changes the playbook).
2. "underrepresented": the best item where the primary voice, builder, or decision-maker is from a group that is underrepresented in AI and tech leadership (for example women and non-binary people such as Teresa Torres, Shreya Shankar, Julie Zhuo, Lara Hogan, Sarah Guo, Amanda Askell, Maggie Appleton, Kanjun Qiu, Petra Wille, Claire Vo). Only pick someone if the candidate itself names them as the primary voice. If no candidate qualifies, return null for this slot.
3. "product": the best piece of PM craft content: a podcast episode, article, or framework a PM can learn from directly (for example a Lenny Rachitsky episode or post, a Teresa Torres or Product Talk piece). Prefer practical how-to over news.

Rules:
- Use three different candidates with three different sources.
- Return each pick's candidate index. Do not invent URLs.
- "headline": a fresh, specific headline, at most 70 characters. Name the person or company.
- "why": one sentence, at most 140 characters, on why it matters for a PM.
- "source": the person or company name, short. For the "underrepresented" slot, use the person's name, not their company.
- Never mention anyone's gender, race, or identity in the headline or why. Say what they built or argued.
- Capitalize like a normal sentence: capital first letter and capitalized names (OpenAI, ChatGPT, Teresa Torres), everything else lowercase. Example: "OpenAI brings Dots to every ChatGPT Plus user".
- Write plainly. Never use em dashes. No hype words.

Candidates:
${list}

Do not explain your choices. Reply with only the JSON object, no code fences and no other text:
{"strategic":{"index":0,"source":"","headline":"","why":""},"underrepresented":{"index":0,"source":"","headline":"","why":""} or null,"product":{"index":0,"source":"","headline":"","why":""}}`;
}

function parsePicks(text, candidates) {
  const raw = String(text || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim();
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end < 0) throw new Error('no JSON in response');
  const data = JSON.parse(raw.slice(start, end + 1));
  const used = new Set();
  const picks = {};
  for (const slot of SLOTS) {
    const p = data[slot];
    if (!p) { picks[slot] = null; continue; }
    const c = candidates[p.index];
    if (!c) throw new Error(`${slot}: index ${p.index} out of range`);
    if (used.has(p.index)) throw new Error(`${slot}: duplicate pick`);
    used.add(p.index);
    if (!p.headline || !p.why) throw new Error(`${slot}: missing headline or why`);
    if (!/[A-Z]/.test(p.headline) || !/^[A-Z0-9"']/.test(p.why)) throw new Error(`${slot}: bad capitalization`);
    picks[slot] = {
      source: noEmDashes(p.source || c.source),
      headline: noEmDashes(p.headline).slice(0, 90),
      why: noEmDashes(p.why).slice(0, 180),
      url: c.url,
      date: c.date,
      issueUrl: c.issueUrl,
    };
  }
  if (!picks.strategic || !picks.product) throw new Error('strategic and product picks are required');
  return picks;
}

async function generateMonthlyHighlights(year, month) {
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const monthTitle = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const outDir = path.join(__dirname, '..', 'updates', 'highlights');
  const outFile = path.join(outDir, `${monthKey}.json`);

  const candidates = collectCandidates(year, month);
  if (candidates.length < 3) {
    console.log(`Not enough candidates for ${monthKey} highlights (${candidates.length}), keeping existing file`);
    return null;
  }
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.warn('⚠️  ANTHROPIC_API_KEY not set, skipping monthly highlights');
    return null;
  }

  const Anthropic = require('@anthropic-ai/sdk');
  const anthropic = new Anthropic({ apiKey });
  const prompt = buildPrompt(monthTitle, candidates);

  for (const [attempt, model] of MODELS.entries()) {
    try {
      console.log(`✨ Picking ${monthKey} highlights from ${candidates.length} candidates (${model}, attempt ${attempt + 1})...`);
      const message = await anthropic.messages.create({
        model,
        max_tokens: 4000,
        messages: [{ role: 'user', content: prompt }],
      });
      const text = (message.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
      let picks;
      try {
        picks = parsePicks(text, candidates);
      } catch (err) {
        console.warn(`   stop_reason=${message.stop_reason}, reply starts: ${JSON.stringify(text.slice(0, 200))}`);
        throw err;
      }
      ensureDirectoryExists(outDir);
      writeFileSafe(outFile, JSON.stringify({
        month: monthKey,
        updatedAt: new Date().toISOString(),
        issueCount: new Set(candidates.map(c => c.date)).size,
        ...picks,
      }, null, 2) + '\n');
      console.log(`✅ Monthly highlights saved: ${outFile}`);
      return picks;
    } catch (e) {
      console.warn(`⚠️  Highlights attempt failed: ${e.message}`);
    }
  }
  console.warn('⚠️  Could not generate highlights, keeping existing file');
  return null;
}

if (require.main === module) {
  const [y, m] = process.argv.slice(2).map(Number);
  if (!y || !m) {
    console.error('Usage: node scripts/generate-monthly-highlights.js YEAR MONTH');
    process.exit(1);
  }
  generateMonthlyHighlights(y, m).catch(e => { console.error(e); process.exit(1); });
} else {
  module.exports = { generateMonthlyHighlights, collectCandidates };
}
