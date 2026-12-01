import { registrableDomain, registrableLabel } from './domain';

/** Store only the HTTPS origin. Paths and query strings can contain credentials. */
export function siteOrigin(value: string): string | null {
  const input = value.trim();
  if (/[\s\\]/.test(input)) return null;
  const address = input.replace(/^https:\/\//i, '');
  const authority = address.split(/[/?#]/, 1)[0];
  if (!/^(?:\[[a-f0-9:.]+\]|[^:@*[\]]+)(?::\d+)?$/i.test(authority)) return null;
  try {
    const url = new URL(`https://${address}`);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function linkedSites(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  // Ignore malformed backup/sync metadata instead of granting a new association.
  return [
    ...new Set(value.filter((s): s is string => typeof s === 'string' && siteOrigin(s) === s)),
  ];
}

/**
 * How a code's issuer matches a host. 'domain' means the issuer names the host
 * or its registrable domain ("github.com" on login.github.com). 'name' means it
 * only matches the label in front of the public suffix ("GitHub" on github.com),
 * which a lookalike such as github.co or github.xyz also matches, so linking
 * the site from a 'name' match needs the user to confirm the full domain.
 */
export type IssuerMatch = 'domain' | 'name';

export function issuerMatch(issuer: string, host: string): IssuerMatch | null {
  const name = issuer.trim().toLowerCase();
  if (!name) return null;
  if (name === host || name === registrableDomain(host)) return 'domain';
  return name === registrableLabel(host) ? 'name' : null;
}
