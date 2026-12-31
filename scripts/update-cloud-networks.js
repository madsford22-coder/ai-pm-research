#!/usr/bin/env node
/**
 * Refresh web/lib/data/cloud-networks.json: the IP ranges announced by cloud
 * hosts and large crawlers, used to keep automated visits out of the reader count.
 *
 * Source: RIPEstat announced-prefixes, one lookup per network number.
 * Usage: node scripts/update-cloud-networks.js   (a few times a year is plenty)
 *
 * Leave out networks that carry real readers: iCloud Private Relay (Akamai,
 * Cloudflare, Fastly), consumer VPNs, and home or phone providers.
 */
const fs = require('fs');
const path = require('path');

const NETWORKS = {
  Tencent: [132203, 45090, 139341],
  'Huawei Cloud': [136907, 55990],
  Meta: [32934],
  'Amazon AWS': [16509, 14618],
  'Google Cloud': [396982],
  'Microsoft Azure': [8075],
  DigitalOcean: [14061],
  Vultr: [20473],
  OVH: [16276],
  Hetzner: [24940, 213230],
  Linode: [63949],
  'Alibaba Cloud': [45102, 37963],
  'Oracle Cloud': [31898],
  HostRoyale: [207990],
  Contabo: [51167],
};
const OUT = path.join(__dirname, '..', 'web', 'lib', 'data', 'cloud-networks.json');

const toBig = (ip) => {
  if (!ip.includes(':')) return ip.split('.').reduce((n, p) => n * 256n + BigInt(p), 0n);
  const [head, tail] = ip.split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const fill = tail === undefined ? [] : Array(8 - h.length - t.length).fill('0');
  return [...h, ...fill, ...t].reduce((n, p) => n * 65536n + BigInt(`0x${p}`), 0n);
};

/** Drop any range already covered by a larger one. */
function dropCovered(prefixes) {
  const parsed = [...new Set(prefixes)].map((prefix) => {
    const [ip, bits] = prefix.split('/');
    const v6 = ip.includes(':');
    const start = toBig(ip);
    return { prefix, v6, start, end: start + (1n << BigInt((v6 ? 128 : 32) - Number(bits))) - 1n };
  });
  parsed.sort((a, b) =>
    a.v6 !== b.v6 ? (a.v6 ? 1 : -1)
      : a.start !== b.start ? (a.start < b.start ? -1 : 1)
        : a.end > b.end ? -1 : 1);
  const kept = [];
  for (const p of parsed) {
    const last = kept[kept.length - 1];
    if (!last || last.v6 !== p.v6 || p.end > last.end) kept.push(p);
  }
  return kept.map((p) => p.prefix);
}

async function main() {
  const networks = {};
  for (const [name, asns] of Object.entries(NETWORKS)) {
    const prefixes = [];
    for (const asn of asns) {
      const res = await fetch(`https://stat.ripe.net/data/announced-prefixes/data.json?resource=AS${asn}`);
      if (!res.ok) throw new Error(`${name} AS${asn}: HTTP ${res.status}`);
      const found = (await res.json()).data.prefixes.map((p) => p.prefix);
      if (!found.length) throw new Error(`${name} AS${asn}: no ranges returned`);
      prefixes.push(...found);
    }
    networks[name] = dropCovered(prefixes);
    console.log(`${name}: ${networks[name].length} ranges`);
  }
  const body = Object.entries(networks).map(([n, r]) => `    ${JSON.stringify(n)}: ${JSON.stringify(r)}`).join(',\n');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `{\n  "updated": "${new Date().toISOString().slice(0, 10)}",\n  "networks": {\n${body}\n  }\n}\n`);
}

if (require.main === module) main().catch((err) => { console.error(err.message); process.exit(1); });
module.exports = { dropCovered };
