#!/usr/bin/env node
/**
 * Generate Themes ("2026 themes" card and /themes page)
 *
 * 1. Tags every daily memo that isn't tagged yet with 2-4 themes from a fixed
 *    list, in batches, using the model. Tags are cached in
 *    updates/themes/tags.json, so each daily run only tags the new memo.
 * 2. Rolls the tags up into updates/themes/summary.json for the latest year:
 *    share of memos per theme, monthly shares, and peak month.
 *
 * If tagging fails, existing tags are kept and untagged memos are retried on
 * the next run. The summary is always rebuilt from whatever tags exist.
 *
 * Usage: node scripts/generate-themes.js [--retag]
 * The daily run calls generateThemes({ maxBatches: 3 }) so a big backlog can't slow it down.
 */

const path = require('path');
const fs = require('fs');

const toolingNodeModules = path.join(__dirname, '..', 'tooling', 'node_modules');
if (fs.existsSync(toolingNodeModules)) {
  process.env.NODE_PATH = process.env.NODE_PATH
    ? toolingNodeModules + path.delimiter + process.env.NODE_PATH
    : toolingNodeModules;
  require('module')._initPaths();
}

const ROOT = path.join(__dirname, '..');
const DAILY_DIR = path.join(ROOT, 'updates', 'daily');
const OUT_DIR = path.join(ROOT, 'updates', 'themes');
const TAGS_FILE = path.join(OUT_DIR, 'tags.json');
const SUMMARY_FILE = path.join(OUT_DIR, 'summary.json');

const TAXONOMY_VERSION = 1;
const THEMES = {
  'Agents': 'autonomous or proactive agents, agent workflows, multi-agent systems',
  'AI coding': 'coding assistants and agents like Claude Code, Codex, Cursor, Copilot, vibe coding',
  'Evals': 'evaluation, testing, quality measurement, traces and observability of AI output',
  'Pricing': 'AI pricing, credits, usage-based plans, monetization, business models',
  'Inference costs': 'compute, GPU, token and inference cost, margins, efficiency',
  'Model routing': 'routing requests between models, model selection, fine-tuning smaller models',
  'Trust & safety': 'safety, alignment, guardrails, privacy, user trust, reliability',
  'Enterprise': 'enterprise adoption, rollouts inside companies, org-wide AI change',
  'Voice': 'voice and realtime audio products, speech',
  'Memory': 'memory, personalization, context that persists across sessions',
  'Multimodal': 'image, video, vision and multimodal models or features',
  'Open models': 'open-weight and open-source models',
  'Reasoning': 'reasoning or thinking models, model capability releases',
  'Discovery': 'product discovery, customer interviews, user research',
  'Strategy': 'product strategy, roadmaps, prioritization, platform shifts',
  'Prototyping': 'prototyping and building with AI as a PM, AI-native PM workflows',
  'Growth': 'growth, activation, retention, churn, distribution',
  'UX & design': 'AI product UX, interface design, onboarding, interaction patterns',
  'Devices': 'hardware, wearables, AI devices',
  'Search & browsers': 'AI search, AI browsers, answer engines',
  'Commerce': 'shopping, checkout, payments and agentic commerce',
  'Regulation': 'regulation, policy, law, copyright',
  'PM careers': 'PM careers, hiring, team structure, leadership, the changing PM role',
  'Healthcare': 'health and medical AI',
  'Education': 'learning, education and tutoring AI',
  'MCP & integrations': 'MCP, tool use, connectors, app platforms and integrations',
};
const THEME_NAMES = Object.keys(THEMES);
const MODELS = ['claude-sonnet-5', 'claude-sonnet-5', 'claude-haiku-4-5-20251001'];
const BATCH = 12;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function listMemos() {
  if (!fs.existsSync(DAILY_DIR)) return [];
  const out = [];
  for (const year of fs.readdirSync(DAILY_DIR).sort()) {
    const dir = path.join(DAILY_DIR, year);
    if (!fs.statSync(dir).isDirectory()) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      const m = f.match(/^(\d{4}-\d{2}-\d{2})\.md$/);
      if (m) out.push({ date: m[1], file: path.join(dir, f) });
    }
  }
  return out;
}

/** A compact digest of one memo: title, short version, item headlines, quick hits. */
function digest(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const title = (raw.match(/^title:\s*"?(.+?)"?\s*$/m) || [])[1] || '';
  const body = raw.replace(/^---[\s\S]*?---\s*/, '');
  const short = ((body.match(/## The Short Version\s*\n+([\s\S]*?)(?=\n## |$)/) || [])[1] || '').trim().slice(0, 500);
  const items = [...body.matchAll(/^### (.+)$/gm)].map(m => m[1].trim()).slice(0, 8);
  const qhBlock = (body.match(/## Quick Hits\s*\n([\s\S]*?)(?=\n## |$)/) || [])[1] || '';
  const quick = qhBlock.split('\n').filter(l => /^\s*[-*]/.test(l))
    .map(l => l.replace(/^\s*[-*]\s*/, '').replace(/\(https?:\/\/[^)]+\)/g, '').replace(/https?:\/\/\S+/g, '').trim().slice(0, 120))
    .slice(0, 6);
  return [`Title: ${title}`, short && `Summary: ${short}`, items.length && `Items: ${items.join(' | ')}`, quick.length && `Quick hits: ${quick.join(' | ')}`]
    .filter(Boolean).join('\n');
}

function buildPrompt(batch) {
  const list = THEME_NAMES.map(n => `- ${n}: ${THEMES[n]}`).join('\n');
  const memos = batch.map(m => `[${m.date}]\n${digest(m.file)}`).join('\n\n');
  return `You tag issues of "Madison's Morning Memo," a daily AI newsletter for product managers.

For each memo below, pick 2 to 4 themes from this fixed list. Pick a theme only when it is central to at least one main item, not just mentioned in passing. Don't tag "Agents" just because the word appears; tag it when an item is really about agents.

Themes:
${list}

Memos:
${memos}

Reply with only a JSON object mapping each date to an array of theme names, spelled exactly as in the list. No other text.
Example: {"2026-01-05":["Pricing","Enterprise"]}`;
}

function parseTags(text, batch) {
  const raw = String(text || '');
  const start = raw.indexOf('{'), end = raw.lastIndexOf('}');
  if (start < 0 || end < 0) throw new Error('no JSON in response');
  const data = JSON.parse(raw.slice(start, end + 1));
  const out = {};
  for (const m of batch) {
    const tags = Array.isArray(data[m.date]) ? data[m.date].filter(t => THEME_NAMES.includes(t)) : [];
    if (tags.length) out[m.date] = [...new Set(tags)].slice(0, 4);
  }
  if (Object.keys(out).length < Math.ceil(batch.length / 2)) throw new Error('too few memos tagged');
  return out;
}

async function tagBatch(anthropic, batch) {
  const prompt = buildPrompt(batch);
  for (const [attempt, model] of MODELS.entries()) {
    try {
      const msg = await anthropic.messages.create({ model, max_tokens: 3000, messages: [{ role: 'user', content: prompt }] });
      const text = (msg.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
      return parseTags(text, batch);
    } catch (e) {
      console.warn(`⚠️  Theme tagging attempt ${attempt + 1} (${model}) failed: ${e.message}`);
    }
  }
  return {};
}

function buildSummary(tags, memos) {
  if (!memos.length) return null;
  const year = memos[memos.length - 1].date.slice(0, 4);
  const yearMemos = memos.filter(m => m.date.startsWith(year) && tags[m.date]);
  if (!yearMemos.length) return null;
  const perMonth = Array(12).fill(0);
  for (const m of yearMemos) perMonth[Number(m.date.slice(5, 7)) - 1]++;
  const themes = THEME_NAMES.map(name => {
    const monthly = Array(12).fill(0);
    let count = 0;
    for (const m of yearMemos) {
      if (tags[m.date].includes(name)) { count++; monthly[Number(m.date.slice(5, 7)) - 1]++; }
    }
    const shares = monthly.map((c, i) => (perMonth[i] ? +(c / perMonth[i]).toFixed(3) : null));
    // Peak month among months with at least 5 memos, so a 1-memo month can't win
    let peak = -1;
    shares.forEach((s, i) => { if (s != null && perMonth[i] >= 5 && (peak < 0 || s > shares[peak])) peak = i; });
    return {
      name,
      count,
      share: +(count / yearMemos.length).toFixed(3),
      monthly: shares,
      peak: peak >= 0 ? MONTHS[peak] : null,
      peakShare: peak >= 0 ? shares[peak] : null,
    };
  }).filter(t => t.count > 0).sort((a, b) => b.share - a.share);
  return { year: Number(year), total: yearMemos.length, updatedAt: new Date().toISOString(), months: MONTHS, memosPerMonth: perMonth, themes };
}

async function generateThemes({ retag = false, maxBatches = Infinity } = {}) {
  const memos = listMemos();
  const stored = readJson(TAGS_FILE, { version: TAXONOMY_VERSION, tags: {} });
  let tags = stored.version === TAXONOMY_VERSION && !retag ? stored.tags : {};
  // Newest first, so a capped daily run always tags the memo it just wrote
  const todo = memos.filter(m => !tags[m.date]).sort((a, b) => b.date.localeCompare(a.date)).slice(0, maxBatches * BATCH);

  if (todo.length) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      console.warn(`⚠️  ANTHROPIC_API_KEY not set, ${todo.length} memos left untagged`);
    } else {
      const Anthropic = require('@anthropic-ai/sdk');
      const anthropic = new Anthropic({ apiKey });
      console.log(`🏷️  Tagging ${todo.length} memos with themes...`);
      for (let i = 0; i < todo.length; i += BATCH) {
        const batch = todo.slice(i, i + BATCH);
        const got = await tagBatch(anthropic, batch);
        tags = { ...tags, ...got };
        console.log(`   ${batch[0].date} to ${batch[batch.length - 1].date}: tagged ${Object.keys(got).length}/${batch.length}`);
        // Save as we go so a later failure doesn't lose earlier batches
        fs.mkdirSync(OUT_DIR, { recursive: true });
        fs.writeFileSync(TAGS_FILE, JSON.stringify({ version: TAXONOMY_VERSION, tags: sortKeys(tags) }, null, 1) + '\n');
      }
    }
  }

  const summary = buildSummary(tags, memos);
  if (summary) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
    fs.writeFileSync(SUMMARY_FILE, JSON.stringify(summary, null, 1) + '\n');
    console.log(`✅ Themes summary saved: ${summary.total} memos in ${summary.year}, top theme ${summary.themes[0]?.name}`);
  } else {
    console.warn('⚠️  No tagged memos yet, themes summary not written');
  }
  const untagged = memos.filter(m => !tags[m.date]).length;
  if (untagged) console.warn(`⚠️  ${untagged} memos still untagged, will retry next run`);
  return summary;
}

function sortKeys(o) {
  return Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
}

if (require.main === module) {
  generateThemes({ retag: process.argv.includes('--retag') }).catch(e => { console.error(e); process.exit(1); });
} else {
  module.exports = { generateThemes, digest, buildSummary, THEME_NAMES };
}
