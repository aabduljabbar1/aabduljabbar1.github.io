import { NormalizedPosition } from './types';

const INFO_ENDPOINT = 'https://api.hyperliquid.xyz/info';

function asNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
}

export async function fetchClearinghouseState(address: string) {
  const response = await fetch(INFO_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'clearinghouseState', user: address })
  });

  if (!response.ok) {
    throw new Error(`Hyperliquid info request failed: ${response.status}`);
  }

  const data = await response.json();
  return normalizeState(data);
}

export function normalizeState(data: any): {
  accountValue?: number;
  unrealizedPnl?: number;
  marginSummary?: string;
  positions: NormalizedPosition[];
} {
  const accountValue = asNumber(data?.marginSummary?.accountValue ?? data?.crossMarginSummary?.accountValue);
  const unrealizedPnl = asNumber(data?.marginSummary?.unrealizedPnl ?? data?.crossMarginSummary?.unrealizedPnl);

  const positionsRaw = (data?.assetPositions ?? data?.positions ?? []) as any[];
  const positions: NormalizedPosition[] = positionsRaw
    .map((p) => p?.position ?? p)
    .map((p: any) => {
      const size = asNumber(p?.szi ?? p?.size ?? 0) ?? 0;
      return {
        coin: String(p?.coin ?? '').toUpperCase(),
        size,
        side: size >= 0 ? 'long' : 'short',
        entryPrice: asNumber(p?.entryPx ?? p?.entryPrice),
        markPrice: asNumber(p?.markPx ?? p?.markPrice),
        unrealizedPnl: asNumber(p?.unrealizedPnl ?? p?.unrealizedPnlRaw),
        leverage: asNumber(p?.leverage?.value ?? p?.leverage),
        liquidationPrice: asNumber(p?.liquidationPx ?? p?.liquidationPrice),
        marginUsed: asNumber(p?.marginUsed),
        funding: asNumber(p?.cumFunding?.allTime ?? p?.funding),
        raw: p
      };
    })
    .filter((p) => p.coin);

  return {
    accountValue,
    unrealizedPnl,
    marginSummary: JSON.stringify(data?.marginSummary ?? data?.crossMarginSummary ?? {}),
    positions
  };
}

export function subscribeToWalletStreams(addresses: string[], onMessage: (msg: any) => void) {
  const ws = new WebSocket('wss://api.hyperliquid.xyz/ws');
  ws.onopen = () => {
    for (const address of addresses) {
      ws.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'userEvents', user: address } }));
      ws.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'userFills', user: address } }));
      ws.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'clearinghouseState', user: address } }));
    }
  };
  ws.onmessage = (event) => {
    try {
      onMessage(JSON.parse(String(event.data)));
    } catch {
      // ignore malformed payloads
    }
  };
  return ws;
}
