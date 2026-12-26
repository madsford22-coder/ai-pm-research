/**
 * Frontier model launch sweep
 *
 * A backstop that does not depend on our configured sources. Once a day it asks
 * Claude (with web search) which frontier models launched in the last 14 days,
 * then checks the last 14 days of memos for each one. Anything never mentioned
 * becomes a required catch-up item for today's memo.
 *
 * This would have caught Gemini 4 Neon (Nov 18, 2026) the next morning even
 * though the Google source was broken.
 */

const fs = require('fs');
const path = require('path');

const SWEEP_DAYS = 14;
const MODEL = 'claude-sonnet-5';
const FALLBACK_MODEL = 'claude-haiku-4-5-20251001';
const LABS = ['OpenAI', 'Anthropic', 'Google / Google DeepMind', 'Meta', 'xAI', 'Mistral', 'DeepSeek', 'Alibaba Qwen', 'Microsoft', 'Amazon'];

function buildPrompt(today, days = SWEEP_DAYS) {
  const since = new Date(new Date(today + 'T12:00:00Z').getTime() - days * 86400000).toISOString().slice(0, 10);
  return `Today is ${today}. List every new AI model or model version that was publicly released or made generally available between ${since} and ${today} by these labs: ${LABS.join(', ')}.

Include: new frontier models, new versions or point releases (for example "4.1"), new model tiers (fast, small, reasoning, cyber, voice, image, video, music), and major rollouts of an existing model to a new product surface (for example a model coming to Search or to an API).
Exclude: rumors, leaks, research papers with no release, benchmarks, and funding news.

Rules:
- Use at most 5 web searches.
- Only report launches you found a first-party source or reputable news report for. Do not guess.
- Use the official model name exactly as the lab writes it.

Reply with only a JSON array, no prose. Each element:
{"lab": "...", "model": "...", "date": "YYYY-MM-DD", "what": "one sentence on what shipped", "url": "https://..."}
If there were none, reply [].`;
}

function parseLaunches(text) {
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start === -1 || end <= start) return [];
  const raw = text.slice(start, end + 1);
  // Web search answers arrive as several text blocks split around citations,
  // which can leave stray line breaks inside JSON strings. Try as-is, then flattened.
  let arr = null;
  for (const candidate of [raw, raw.replace(/\s*\n\s*/g, ' ')]) {
    try { arr = JSON.parse(candidate); break; } catch (_) { /* try next */ }
  }
  if (!Array.isArray(arr)) return [];
  return arr.filter(x => x && x.model && x.lab).map(x => ({
    lab: String(x.lab).trim(),
    model: String(x.model).trim(),
    date: x.date ? String(x.date).slice(0, 10) : null,
    what: x.what ? String(x.what).trim() : '',
    url: x.url ? String(x.url).trim() : null,
  }));
}

async function findLaunches(anthropic, today, log = () => {}) {
  const prompt = buildPrompt(today);
  let lastErr = null;
  for (const model of [MODEL, FALLBACK_MODEL]) {
    try {
      const messages = [{ role: 'user', content: prompt }];
      let response;
      // Long server-side searches can pause; continue the turn up to 3 times
      for (let turn = 0; turn < 4; turn++) {
        const request = {
          model,
          max_tokens: 4096,
          tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 5 }],
          messages,
        };
        if (model.startsWith('claude-sonnet-5')) request.thinking = { type: 'disabled' };
        response = await anthropic.messages.create(request);
        if (response.stop_reason !== 'pause_turn') break;
        messages.push({ role: 'assistant', content: response.content });
      }
      // Join text blocks with no separator: they are fragments of one answer
      const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
      const launches = parseLaunches(text);
      if (!launches.length && !/\[\s*\]/.test(text)) {
        // Not an explicit empty list, so treat it as a failure, not a quiet fortnight
        log(`Launch sweep (${model}): could not read a launch list. stop_reason=${response.stop_reason}. Text starts: ${text.slice(0, 400).replace(/\s+/g, ' ')}`);
        lastErr = new Error(`unreadable answer from ${model}`);
        continue;
      }
      return { launches, model };
    } catch (err) {
      log(`Launch sweep (${model}) error: ${err.message}`);
      lastErr = err;
    }
  }
  throw lastErr || new Error('launch sweep failed');
}

const LAB_WORDS = /\b(google|deepmind|openai|anthropic|meta|xai|mistral|deepseek|alibaba|qwen|microsoft|amazon|ai)\b/gi;

/**
 * Search terms for a model name, strictest first. "Gemini 4 Neon" ->
 * ["gemini 4 neon", "gemini-4-neon", "neon"]. A distinctive last word is only
 * used when it is not a generic tier word.
 */
const GENERIC = new Set(['pro', 'mini', 'flash', 'lite', 'max', 'nano', 'turbo', 'plus', 'ultra', 'preview', 'model', 'fast', 'large', 'small', 'medium', 'opus', 'sonnet', 'haiku', 'live', 'image', 'video']);
function matchTerms(fullName) {
  // "GPT-Ada (OpenAI Voyager)" must match a memo that just says "GPT-Ada"
  const modelName = fullName.replace(/\s*\([^)]*\)/g, ' ').trim() || fullName;
  const base = modelName.replace(LAB_WORDS, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const terms = new Set([base, base.replace(/\s+/g, '-')]);
  const words = base.split(' ').filter(w => /[a-z]/.test(w));
  const distinctive = words.filter(w => w.length >= 4 && !GENERIC.has(w) && !/^(gemini|gpt|claude|llama|grok|codestral|phi|nova|veo|imagen)$/.test(w));
  // Only fall back to a single distinctive word when the name has a version number elsewhere
  if (distinctive.length === 1 && words.length > 1) terms.add(distinctive[0]);
  return [...terms].filter(Boolean);
}

/** Read memo text for the window ending today (exclusive), plus the current monthly summary */
function recentMemoText(updatesDir, today, days = SWEEP_DAYS) {
  const end = new Date(today + 'T12:00:00Z');
  let text = '';
  for (let i = 1; i <= days; i++) {
    const d = new Date(end.getTime() - i * 86400000).toISOString().slice(0, 10);
    const f = path.join(updatesDir, 'daily', d.slice(0, 4), `${d}.md`);
    if (fs.existsSync(f)) text += '\n' + fs.readFileSync(f, 'utf-8');
  }
  return text.toLowerCase();
}

function findUncovered(launches, memoText) {
  return launches.filter(l => !matchTerms(l.model).some(t => memoText.includes(t)));
}

async function launchSweepPipeline({ anthropic, today, updatesDir, log }) {
  const { launches, model } = await findLaunches(anthropic, today, log);
  const memoText = recentMemoText(updatesDir, today);
  const uncovered = findUncovered(launches, memoText);
  return { today, model, launches, uncovered };
}

function formatSweepMarkdown(result) {
  if (!result.uncovered.length) {
    return `Checked ${result.launches.length} frontier model launches from the last ${SWEEP_DAYS} days. All were already covered in recent memos.`;
  }
  const lines = [
    `REQUIRED CATCH-UP: these frontier model launches from the last ${SWEEP_DAYS} days never appeared in a memo. Cover each one today as a short catch-up item (label it "Catch-up"), with what shipped, pricing and availability if known, and why it matters for PMs. Verify each against its source before writing.`,
    '',
  ];
  result.uncovered.forEach(l => lines.push(`- ${l.lab}: ${l.model} (${l.date || 'date unknown'}) - ${l.what} ${l.url || ''}`.trim()));
  return lines.join('\n');
}

module.exports = {
  launchSweepPipeline,
  formatSweepMarkdown,
  // exported for tests
  buildPrompt,
  parseLaunches,
  matchTerms,
  findUncovered,
  recentMemoText,
};
