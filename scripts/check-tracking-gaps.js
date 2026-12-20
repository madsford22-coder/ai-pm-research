#!/usr/bin/env node
/**
 * Weekly tracking scout. Runs on Mondays (or with --force) and suggests
 * companies, people and topics to start tracking.
 *
 * Usage:
 *   node scripts/check-tracking-gaps.js --date YYYY-MM-DD [--force]
 *     [--report-file /tmp/source-health-DATE.json]
 *     [--history-file tooling/data/tracking-suggestions.json]
 *
 * Output goes only to the report file (for Madison's notification email) and
 * the job log. It is never written to the memo input or sent to subscribers.
 */

const fs = require('fs');
const path = require('path');

const toolingNodeModules = path.join(__dirname, '..', 'tooling', 'node_modules');
if (fs.existsSync(toolingNodeModules)) {
  process.env.NODE_PATH = process.env.NODE_PATH
    ? toolingNodeModules + path.delimiter + process.env.NODE_PATH
    : toolingNodeModules;
  require('module')._initPaths();
}

const { parseCompaniesFile, parsePeopleFile } = require('../src/adapters/markdown');
const { trackingScoutPipeline } = require('../src/pipelines/tracking-scout');

function arg(args, name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

async function main() {
  const args = process.argv.slice(2);
  const root = path.join(__dirname, '..');
  const today = arg(args, '--date', new Date().toISOString().slice(0, 10));
  const reportFile = arg(args, '--report-file', `/tmp/source-health-${today}.json`);
  const historyFile = arg(args, '--history-file', path.join(root, 'tooling', 'data', 'tracking-suggestions.json'));
  const isMonday = new Date(today + 'T12:00:00Z').getUTCDay() === 1;

  if (!isMonday && !args.includes('--force')) {
    console.error('Tracking scout: runs on Mondays only, skipping.');
    return;
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('Tracking scout skipped: ANTHROPIC_API_KEY not set.');
    return;
  }

  const Anthropic = require('@anthropic-ai/sdk');
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const trackedCompanies = parseCompaniesFile(path.join(root, 'context', 'companies.md')).map(c => c.name);
  const trackedPeople = parsePeopleFile(path.join(root, 'context', 'people.md')).map(p => p.name);

  fs.mkdirSync(path.dirname(historyFile), { recursive: true });
  const result = await trackingScoutPipeline({
    anthropic, today, trackedCompanies, trackedPeople, historyFile, log: m => console.error(m),
  });

  const existing = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, 'utf-8')) : {};
  fs.writeFileSync(reportFile, JSON.stringify({ ...existing, trackingScout: result }, null, 2), 'utf-8');

  console.error(`Tracking scout: ${result.found} found via ${result.model}, ${result.suggestions.length} new suggestions`);
  result.suggestions.forEach(s => console.error(`- [${s.type}] ${s.name}: ${s.why} ${s.url || ''}`));
}

main().catch(err => {
  console.error(`Tracking scout failed: ${err.message}`);
  process.exit(0);
});
