#!/usr/bin/env node
/**
 * Check every company source, self-heal broken feeds for today, and record state.
 *
 * Usage:
 *   node scripts/check-source-health.js --date YYYY-MM-DD
 *     [--companies-file context/companies.md]
 *     [--state-file tooling/data/source-health.json]
 *     [--healed-file /tmp/companies-healed-DATE.md]
 *     [--report-file /tmp/source-health-DATE.json]
 *
 * Prints a short markdown summary for the data collection file. The full report
 * (fixes, newly broken sources) goes to --report-file for Madison's notification
 * email only. It is never added to the memo or the subscriber broadcast.
 */

const fs = require('fs');
const path = require('path');
const { checkSourceHealthPipeline, formatHealthMarkdown } = require('../src/pipelines/source-health');

function arg(args, name, fallback) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
}

async function main() {
  const args = process.argv.slice(2);
  const root = path.join(__dirname, '..');
  const today = arg(args, '--date', new Date().toISOString().slice(0, 10));
  const companiesFile = arg(args, '--companies-file', path.join(root, 'context', 'companies.md'));
  const stateFile = arg(args, '--state-file', path.join(root, 'tooling', 'data', 'source-health.json'));
  const healedFile = arg(args, '--healed-file', `/tmp/companies-healed-${today}.md`);
  const reportFile = arg(args, '--report-file', `/tmp/source-health-${today}.json`);

  const report = await checkSourceHealthPipeline({ companiesFile, stateFile, healedFile, today });

  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(report.state, null, 2) + '\n', 'utf-8');
  const { state, ...rest } = report;
  const existing = fs.existsSync(reportFile) ? JSON.parse(fs.readFileSync(reportFile, 'utf-8')) : {};
  fs.writeFileSync(reportFile, JSON.stringify({ ...existing, sourceHealth: rest }, null, 2), 'utf-8');

  console.log(formatHealthMarkdown(report));
}

main().catch(err => {
  // Never block the memo on the health check
  console.error(`Source health check failed: ${err.message}`);
  process.exit(0);
});
