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

export function issuerMatchesHost(issuer: string, host: string): boolean {
  const name = issuer.trim().toLowerCase();
  if (!name) return false;
  return name === host || name === registrableDomain(host) || name === registrableLabel(host);
}
