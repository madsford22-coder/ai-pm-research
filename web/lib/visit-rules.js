// Plain JavaScript so the repo's Jest suite can test it without a TypeScript step.
const { BlockList, isIP } = require('net');
const { networks } = require('./data/cloud-networks.json');

// Chrome 109 was the last version for Windows 7 and 8, so real people can still
// be on it. Anything older is almost always a script posing as a browser.
const OLDEST_REAL_CHROME = 109;
const OWN_HOST = /(^|\.)madisoncford\.com$/;

let cloudList;
function getCloudList() {
  if (!cloudList) {
    cloudList = new BlockList();
    for (const ranges of Object.values(networks)) {
      for (const range of ranges) {
        const [ip, bits] = range.split('/');
        cloudList.addSubnet(ip, Number(bits), ip.includes(':') ? 'ipv6' : 'ipv4');
      }
    }
  }
  return cloudList;
}

/** @param {string} ip @returns {boolean} */
function isCloudAddress(ip) {
  const version = isIP(ip);
  if (!version) return false;
  return getCloudList().check(ip, version === 6 ? 'ipv6' : 'ipv4');
}

/** @param {string} ua @returns {boolean} */
function isOutdatedBrowser(ua) {
  const chrome = /\bChrome\/(\d+)/.exec(ua);
  return !!chrome && Number(chrome[1]) < OLDEST_REAL_CHROME;
}

/** Netlify previews ("deploy-preview-7--site.netlify.app") share the live site's
 * storage, so their visits must be skipped.
 * @param {string | null | undefined} host @returns {boolean} */
function isPreviewHost(host) {
  return String(host || '').includes('--');
}

/**
 * Where a visit started: "email", a campaign source, a site name, or "direct".
 * Returns null for a move between pages on this site.
 * @param {{ referrer?: unknown, utmSource?: unknown, utmMedium?: unknown, landing?: unknown }} visit
 * @returns {string | null}
 */
function visitSource({ referrer, utmSource, utmMedium, landing }) {
  if (landing !== true) return null;
  if (typeof utmMedium === 'string' && utmMedium.toLowerCase() === 'email') return 'email';
  if (typeof utmSource === 'string' && /^[\w.-]{1,40}$/.test(utmSource)) return `campaign: ${utmSource.toLowerCase()}`;
  if (typeof referrer !== 'string' || !referrer) return 'direct';
  try {
    const url = new URL(referrer);
    if (!/^https?:$/.test(url.protocol)) return 'direct';
    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    return OWN_HOST.test(host) ? null : host.slice(0, 80);
  } catch {
    return 'direct';
  }
}

module.exports = { isCloudAddress, isOutdatedBrowser, isPreviewHost, visitSource };
