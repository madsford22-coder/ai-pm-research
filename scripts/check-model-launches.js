#!/usr/bin/env node
/**
 * Frontier model launch sweep: find model launches from the last 14 days that
 * no recent memo covered, and print them as required catch-up items.
 *
 * Usage:
 *   node scripts/check-model-launches.js --date YYYY-MM-DD [--report-file /tmp/source-health-DATE.json]
 *
 * The printed section goes into the data collection file (so the memo covers
 * the launch). The same list is added to the report file for Madison's
 * notification email.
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

const { launchSweepPipeline, formatSweepMarkdown } = require('../src/pipelines/launch-sweep');

function arg(args, name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

async function main() {
  const args = process.argv.slice(2);
  const today = arg(args, '--date', new Date().toISOString().slice(0, 10));
  const reportFile = arg(args, '--report-file', `/tmp/source-health-${today}.json`);

  if (!process.env.ANTHROPIC_API_KEY) {
    console.log('Launch sweep skipped: ANTHROPIC_API_KEY not set.');
    return;
  }
  const Anthropic = require('@anthropic-ai/sdk');
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const result = await launchSweepPipeline({ anthropic, today, updatesDir: path.join(__dirname, '..', 'updates') });

  const existing = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, 'utf-8')) : {};
  fs.writeFileSync(reportFile, JSON.stringify({ ...existing, launchSweep: result }, null, 2), 'utf-8');

  console.log(formatSweepMarkdown(result));
}

main().catch(err => {
  // Never block the memo on the sweep
  console.log(`Launch sweep failed: ${err.message}`);
  process.exit(0);
});
