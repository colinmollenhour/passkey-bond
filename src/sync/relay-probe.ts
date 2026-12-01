/**
 * Checks a relay over HTTP before opening a WebSocket to it.
 *
 * Chrome writes every failed WebSocket handshake ("Unexpected response code:
 * 503") to the console itself, and the extension's Errors page lists it as if
 * the extension were broken. Script cannot catch or silence that message. A
 * failed fetch() that we catch is not logged, so asking the relay for its
 * NIP-11 document first keeps an overloaded or unreachable relay out of the
 * Errors page.
 *
 * Only a network failure, a timeout, 429 or a 5xx counts as down. A relay that
 * does not serve NIP-11 (404, 400, 426...) may still accept the WebSocket, so
 * it is tried.
 */

const PROBE_TIMEOUT_MS = 5000;

export interface RelayProbeResult {
  up: boolean;
  reason?: string;
}

export function relayHttpUrl(url: string): string {
  return url.replace(/^ws(s?):\/\//i, 'http$1://');
}

export async function probeRelay(
  url: string,
  timeoutMs = PROBE_TIMEOUT_MS
): Promise<RelayProbeResult> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    const response = await fetch(relayHttpUrl(url), {
      headers: { Accept: 'application/nostr+json' },
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
    });
    // The body is not needed; release the connection.
    void response.body?.cancel().catch(() => {});
    if (response.status >= 500 || response.status === 429) {
      return { up: false, reason: `HTTP ${response.status}` };
    }
    return { up: true };
  } catch (error) {
    if (timedOut) return { up: false, reason: 'timeout' };
    return { up: false, reason: error instanceof Error ? error.message : String(error) };
  } finally {
    clearTimeout(timer);
  }
}
