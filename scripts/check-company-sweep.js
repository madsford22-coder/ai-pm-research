#!/usr/bin/env node
/**
 * Company web sweep: web search for tracked companies with no working feed.
 *
 * Usage:
 *   node scripts/check-company-sweep.js --date YYYY-MM-DD
 *     [--report-file /tmp/source-health-DATE.json] [--companies-file context/companies.md]
 *
 * Reads the "blind" list from the source health report, prints any recent
 * product news for the data collection file, and adds the result to the
 * report file for Madison's notification email.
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

const { companySweepPipeline, formatCompanySweepMarkdown, companySites } = require('../src/pipelines/company-sweep');

function arg(args, name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

async function main() {
  const args = process.argv.slice(2);
  const root = path.join(__dirname, '..');
  const today = arg(args, '--date', new Date().toISOString().slice(0, 10));
  const reportFile = arg(args, '--report-file', `/tmp/source-health-${today}.json`);
  const companiesFile = arg(args, '--companies-file', path.join(root, 'context', 'companies.md'));

  const report = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, 'utf-8')) : {};
  const blind = (report.sourceHealth && report.sourceHealth.blind) || [];
  if (!blind.length) {
    console.log('Every tracked company has a working feed. No web search needed.');
    return;
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    console.log(`Company web search skipped (no API key). Unchecked today: ${blind.join(', ')}.`);
    return;
  }
  const Anthropic = require('@anthropic-ai/sdk');
  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const companies = companySites(fs.readFileSync(companiesFile, 'utf-8'), blind, report.sourceHealth.blocked || []);
  const result = await companySweepPipeline({ anthropic, today, companies, updatesDir: path.join(root, 'updates'), log: m => console.error(m) });
  console.error(`Company sweep: ${result.checked.length} companies checked via ${result.models.join(', ') || 'none'}, ${result.found.length} items found, ${result.failed.length} failed`);

  const latest = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, 'utf-8')) : {};
  fs.writeFileSync(reportFile, JSON.stringify({ ...latest, companySweep: result }, null, 2), 'utf-8');

  console.log(formatCompanySweepMarkdown(result));
}

main().catch(err => {
  // Never block the memo on the sweep. Say so plainly so it is not read as "nothing happened".
  console.log(`Company web search could not run today (${err.message}). Companies with no working feed are unchecked today.`);
  console.error(`Company sweep failed: ${err.message}`);
  process.exit(0);
});
