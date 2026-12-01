import { issuerMatch, linkedSites, siteOrigin } from '../../src/utils/totp-sites';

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
  expect(issuerMatch('HackerOne', 'login.hackerone.com')).toBe('name');
  expect(issuerMatch('hackerone.com', 'login.hackerone.com')).toBe('domain');
  expect(issuerMatch('login.hackerone.com', 'login.hackerone.com')).toBe('domain');
  expect(issuerMatch('HackerOne', 'hackerone.com.example.org')).toBeNull();
  expect(issuerMatch('GitHub', 'sample.github.io')).toBeNull();
});

it('matches a lookalike TLD by name only, never as the domain', () => {
  // The popup asks before linking a 'name' match, so github.co is not one click away.
  expect(issuerMatch('GitHub', 'github.co')).toBe('name');
  expect(issuerMatch('github.com', 'github.co')).toBeNull();
  expect(issuerMatch('github.com', 'github.com.evil.example')).toBeNull();
});
