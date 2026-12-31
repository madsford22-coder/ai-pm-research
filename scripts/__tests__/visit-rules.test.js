const { isCloudAddress, isOutdatedBrowser, isPreviewHost, visitSource } = require('../../web/lib/visit-rules');
const { dropCovered } = require('../update-cloud-networks');

const chrome = (v) => `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${v}.0.0.0 Safari/537.36`;

describe('isCloudAddress', () => {
  test.each([
    ['Tencent', '43.173.180.1'],
    ['Huawei Cloud', '124.243.172.1'],
    ['Meta', '173.252.70.1'],
    ['Amazon AWS', '54.227.28.1'],
    ['Vultr', '152.39.175.1'],
    ['Meta IPv6', '2a03:2880::1'],
  ])('flags %s', (_, ip) => expect(isCloudAddress(ip)).toBe(true));

  test.each([
    ['home broadband (Cox)', '174.66.0.1'],
    ['phone network (T-Mobile)', '172.56.0.1'],
    ['home IPv6 (Comcast)', '2601::1'],
    ['a missing address', 'unknown'],
  ])('does not flag %s', (_, ip) => expect(isCloudAddress(ip)).toBe(false));
});

test('isOutdatedBrowser keeps Windows 7 readers and iPhones', () => {
  expect(isOutdatedBrowser(chrome(99))).toBe(true);
  expect(isOutdatedBrowser(chrome(109))).toBe(false);
  expect(isOutdatedBrowser(chrome(159))).toBe(false);
  expect(isOutdatedBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) Version/26.6 Mobile/15E148 Safari/604.1')).toBe(false);
});

test('isPreviewHost flags previews, not the live site', () => {
  expect(isPreviewHost('deploy-preview-7--ai-pm-research.netlify.app')).toBe(true);
  expect(isPreviewHost('madisoncford.com')).toBe(false);
  expect(isPreviewHost(null)).toBe(false);
});

test.each([
  [{ landing: true, utmMedium: 'email', utmSource: 'madsford22' }, 'email'],
  [{ landing: true, utmSource: 'LinkedIn' }, 'campaign: linkedin'],
  [{ landing: true, referrer: 'https://www.google.com/' }, 'google.com'],
  [{ landing: true, referrer: '' }, 'direct'],
  [{ landing: true, referrer: 'not a url' }, 'direct'],
  [{ landing: true, referrer: 'https://madisoncford.com/archive' }, null],
  [{ landing: false, utmMedium: 'email' }, null],
  [{}, null],
])('visitSource %j', (visit, expected) => expect(visitSource(visit)).toBe(expected));

test('dropCovered removes ranges inside larger ones', () => {
  expect(dropCovered(['10.1.0.0/16', '10.0.0.0/8', '11.0.0.0/8', '2001:db8:1::/48', '2001:db8::/32']))
    .toEqual(['10.0.0.0/8', '11.0.0.0/8', '2001:db8::/32']);
});
