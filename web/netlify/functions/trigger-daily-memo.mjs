/**
 * Starts the daily memo at 6:05am PT by calling GitHub's API.
 *
 * GitHub's own cron schedule has been starting runs up to 17 hours late,
 * while runs started through the API begin right away.
 *
 * Netlify schedules run in UTC, so this fires at :05 past 13:00, 14:00 and
 * 15:00 UTC and only acts when it is 6am or 7am in Los Angeles. That covers
 * daylight saving time and gives one retry. The workflow skips if the day's
 * memo already exists, so a second start never double-posts.
 *
 * Needs GITHUB_DISPATCH_TOKEN in Netlify: a fine-grained GitHub token for
 * madsford22-coder/ai-pm-research with "Actions: Read and write" permission.
 */

const REPO = 'madsford22-coder/ai-pm-research';
const WORKFLOW = 'daily-update.yml';

export function pacificHour(now = new Date()) {
  return Number(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Los_Angeles',
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(now)
  );
}

export default async () => {
  const hour = pacificHour();
  if (hour !== 6 && hour !== 7) {
    console.log(`It's ${hour}:00 in Los Angeles, not memo time. Skipping.`);
    return new Response('skipped');
  }

  const token = process.env.GITHUB_DISPATCH_TOKEN;
  if (!token) {
    console.error('GITHUB_DISPATCH_TOKEN is not set in Netlify.');
    return new Response('missing token', { status: 500 });
  }

  const res = await fetch(
    `https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'madisoncford-daily-memo',
      },
      body: JSON.stringify({ ref: 'main' }),
    }
  );

  if (res.status !== 204) {
    const body = await res.text();
    console.error(`GitHub returned ${res.status}: ${body}`);
    return new Response(`dispatch failed: ${res.status}`, { status: 502 });
  }

  console.log(`Started the daily memo (${hour}:05 PT).`);
  return new Response('started');
};

export const config = {
  schedule: '5 13,14,15 * * *',
};
