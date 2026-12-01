import { probeRelay, relayHttpUrl } from '../../src/sync/relay-probe';

describe('relay probe', () => {
  const realFetch = global.fetch;
  afterEach(() => {
    global.fetch = realFetch;
  });
  const answer = (status: number) => {
    global.fetch = jest.fn(async () => ({ status, body: null }) as unknown as Response);
  };

  it('asks the relay over HTTP for its NIP-11 document', async () => {
    answer(200);
    expect(await probeRelay('wss://relay.example/')).toEqual({ up: true });
    expect(global.fetch).toHaveBeenCalledWith(
      'https://relay.example/',
      expect.objectContaining({ headers: { Accept: 'application/nostr+json' } })
    );
    expect(relayHttpUrl('ws://localhost:7777')).toBe('http://localhost:7777');
  });

  it.each([500, 502, 503, 429])('treats HTTP %i as down', async (status) => {
    answer(status);
    expect(await probeRelay('wss://relay.example')).toEqual({
      up: false,
      reason: `HTTP ${status}`,
    });
  });

  it.each([400, 404, 426])('still tries a relay without NIP-11 (HTTP %i)', async (status) => {
    answer(status);
    expect((await probeRelay('wss://relay.example')).up).toBe(true);
  });

  it('treats a network failure or a timeout as down', async () => {
    global.fetch = jest.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    expect(await probeRelay('wss://relay.example')).toEqual({
      up: false,
      reason: 'Failed to fetch',
    });

    global.fetch = jest.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) =>
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
        )
    );
    expect(await probeRelay('wss://relay.example', 10)).toEqual({ up: false, reason: 'timeout' });
  });
});
