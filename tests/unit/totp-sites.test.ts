import { issuerMatchesHost, linkedSites, siteOrigin } from '../../src/utils/totp-sites';

it('stores the exact HTTPS origin, including non-default ports', () => {
  expect(siteOrigin(' Login.Example.com:8080/signin?token=private ')).toBe(
    'https://login.example.com:8080'
  );
  expect(siteOrigin('https://EXAMPLE.com:443/a#b')).toBe('https://example.com');
  expect(linkedSites(['https://example.com', null, 'example.com', 'https://example.com'])).toEqual([
    'https://example.com',
  ]);
});

it.each([
  'http://example.com',
  '//example.com',
  'https:///example.com',
  'https://user@example.com',
  'https://*.example.com',
  'data:text/html,x',
  'chrome://extensions',
])('rejects %s', (input) => {
  expect(siteOrigin(input)).toBeNull();
});

it('suggests an issuer on its registrable label, including privately owned suffixes', () => {
  expect(issuerMatchesHost('HackerOne', 'login.hackerone.com')).toBe(true);
  expect(issuerMatchesHost('hackerone.com', 'login.hackerone.com')).toBe(true);
  expect(issuerMatchesHost('HackerOne', 'hackerone.com.example.org')).toBe(false);
  expect(issuerMatchesHost('GitHub', 'sample.github.io')).toBe(false);
});
