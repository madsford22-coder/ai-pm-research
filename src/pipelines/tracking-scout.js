/**
 * Weekly tracking scout
 *
 * Finds companies, products, people and topics that AI product people were
 * paying attention to this week but that we do not track. Suggestions go to
 * Madison's Monday notification email only. Nothing is added automatically.
 *
 * Why: Hark launched Oct 6, 2026 and never made a memo; Muse launched Sep 8
 * and first appeared Sep 16; Instinct was only added after its Series C.
 */

const fs = require('fs');

const MODEL = 'claude-sonnet-5';
const FALLBACK_MODEL = 'claude-haiku-4-5-20251001';
const REPEAT_AFTER_DAYS = 28; // don't re-suggest the same name for four weeks

const WATCH_SITES = [
  'TechCrunch AI', 'The Verge AI', 'The Information', 'Hacker News front page', 'Product Hunt top launches',
  "Ben's Bites", "Lenny's Newsletter", 'The AI Daily Brief', 'a16z', 'Stratechery', 'Every',
];

function buildPrompt(today, trackedCompanies, trackedPeople) {
  return `Today is ${today}. You are helping curate a daily AI product management research memo. Find what AI product people paid attention to in the last 7 days that the memo does NOT already track.

Look across: ${WATCH_SITES.join(', ')}.

Already tracked companies: ${trackedCompanies.join(', ')}.
Already tracked people: ${trackedPeople.join(', ')}.

Find up to 8 suggestions of these types:
- company: an AI product or startup that launched, went viral, or shipped something product-relevant (not just raised money)
- person: a builder, PM or product leader whose posts about AI products drew real attention
- topic: a product pattern or debate showing up across several sources

Rules:
- Use at most 6 web searches.
- Skip anything already tracked, including products owned by a tracked company.
- Each suggestion needs a real source URL from the last 7 days. Do not guess.
- Favor product signal over funding, hype or research-only news.
- Include underrepresented voices when they fit the bar.

Reply with only a JSON array, no prose. Each element:
{"type": "company|person|topic", "name": "...", "why": "one sentence on why a PM should care", "url": "https://...", "handle_or_site": "optional @handle or site URL"}
If there is nothing worth adding, reply [].`;
}

function parseSuggestions(text) {
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start === -1 || end <= start) return null;
  const raw = text.slice(start, end + 1);
  for (const candidate of [raw, raw.replace(/\s*\n\s*/g, ' ')]) {
    try {
      const arr = JSON.parse(candidate);
      if (!Array.isArray(arr)) return null;
      return arr.filter(x => x && x.name && x.type).map(x => ({
        type: String(x.type).toLowerCase().trim(),
        name: String(x.name).trim(),
        why: x.why ? String(x.why).trim() : '',
        url: x.url ? String(x.url).trim() : null,
        handle: x.handle_or_site ? String(x.handle_or_site).trim() : null,
      }));
    } catch (_) { /* try next */ }
  }
  return null;
}

const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Drop names we already track and names suggested in the last four weeks */
function filterSuggestions(suggestions, trackedNames, history, today) {
  const tracked = trackedNames.map(norm);
  const now = new Date(today + 'T12:00:00Z');
  return suggestions.filter(s => {
    const n = norm(s.name);
    if (!n) return false;
    if (tracked.some(t => t === n || (t.length >= 4 && (n.startsWith(t + ' ') || t.startsWith(n + ' '))))) return false;
    const last = history[n];
    if (last && (now - new Date(last + 'T12:00:00Z')) / 86400000 < REPEAT_AFTER_DAYS) return false;
    return true;
  });
}

async function askClaude(anthropic, prompt, log) {
  let lastErr = null;
  for (const model of [MODEL, FALLBACK_MODEL]) {
    try {
      const messages = [{ role: 'user', content: prompt }];
      let response;
      for (let turn = 0; turn < 4; turn++) {
        const request = {
          model,
          max_tokens: 4096,
          tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 6 }],
          messages,
        };
        if (model.startsWith('claude-sonnet-5')) request.thinking = { type: 'disabled' };
        response = await anthropic.messages.create(request);
        if (response.stop_reason !== 'pause_turn') break;
        messages.push({ role: 'assistant', content: response.content });
      }
      const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
      const parsed = parseSuggestions(text);
      if (parsed) return { suggestions: parsed, model };
      log(`Tracking scout (${model}): unreadable answer. Text starts: ${text.slice(0, 400).replace(/\s+/g, ' ')}`);
      lastErr = new Error(`unreadable answer from ${model}`);
    } catch (err) {
      log(`Tracking scout (${model}) error: ${err.message}`);
      lastErr = err;
    }
  }
  throw lastErr || new Error('tracking scout failed');
}

async function trackingScoutPipeline({ anthropic, today, trackedCompanies, trackedPeople, historyFile, log = () => {} }) {
  const history = historyFile && fs.existsSync(historyFile) ? JSON.parse(fs.readFileSync(historyFile, 'utf-8')) : {};
  const prompt = buildPrompt(today, trackedCompanies, trackedPeople);
  const { suggestions: raw, model } = await askClaude(anthropic, prompt, log);
  const suggestions = filterSuggestions(raw, [...trackedCompanies, ...trackedPeople], history, today);
  const nextHistory = { ...history };
  suggestions.forEach(s => { nextHistory[norm(s.name)] = today; });
  if (historyFile) fs.writeFileSync(historyFile, JSON.stringify(nextHistory, null, 2) + '\n', 'utf-8');
  return { today, model, found: raw.length, suggestions };
}

module.exports = { trackingScoutPipeline, buildPrompt, parseSuggestions, filterSuggestions };
