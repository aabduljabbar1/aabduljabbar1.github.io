import { PrismaClient } from '@prisma/client';
import { diffPositions } from '../src/lib/diffPositions.mjs';

const prisma = new PrismaClient();
const POLL_MS = Number(process.env.POLL_INTERVAL_MS || 15000);
const STALE_SECONDS = Number(process.env.STALE_SECONDS || 45);
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

let backoff = 1000;
let ws;

const asNumber = (value) => {
  if (value === null || value === undefined || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
};

async function sendTelegramMessage(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;
  const chats = await prisma.telegramChat.findMany({ where: { enabled: true } });
  await Promise.all(chats.map((c) => fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: c.chatId, text })
  }).catch(() => null)));
}

function normalizeState(data) {
  const positionsRaw = data?.assetPositions ?? data?.positions ?? [];
  const positions = positionsRaw.map((x) => x?.position ?? x).map((p) => {
    const size = asNumber(p?.szi ?? p?.size ?? 0) ?? 0;
    return {
      coin: String(p?.coin ?? '').toUpperCase(),
      size,
      side: size >= 0 ? 'long' : 'short',
      entryPrice: asNumber(p?.entryPx ?? p?.entryPrice),
      markPrice: asNumber(p?.markPx ?? p?.markPrice),
      unrealizedPnl: asNumber(p?.unrealizedPnl),
      leverage: asNumber(p?.leverage?.value ?? p?.leverage),
      liquidationPrice: asNumber(p?.liquidationPx ?? p?.liquidationPrice),
      marginUsed: asNumber(p?.marginUsed),
      funding: asNumber(p?.cumFunding?.allTime ?? p?.funding),
      raw: p
    };
  }).filter((p) => p.coin);
  return {
    positions,
    accountValue: asNumber(data?.marginSummary?.accountValue ?? data?.crossMarginSummary?.accountValue),
    unrealizedPnl: asNumber(data?.marginSummary?.unrealizedPnl ?? data?.crossMarginSummary?.unrealizedPnl),
    marginSummary: JSON.stringify(data?.marginSummary ?? data?.crossMarginSummary ?? {})
  };
}

function isCoinAllowed(wallet, coin) {
  const allow = (wallet.coinAllowlist ?? '').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean);
  const deny = (wallet.coinDenylist ?? '').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean);
  if (allow.length && !allow.includes(coin.toUpperCase())) return false;
  if (deny.includes(coin.toUpperCase())) return false;
  return true;
}

async function fetchState(address) {
  const response = await fetch('https://api.hyperliquid.xyz/info', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'clearinghouseState', user: address })
  });
  if (!response.ok) throw new Error('info failed');
  return normalizeState(await response.json());
}

async function syncWallet(wallet) {
  const state = await fetchState(wallet.address);
  const prevDb = await prisma.positionState.findMany({ where: { walletId: wallet.id } });
  const previous = prevDb.map((p) => ({ coin: p.coin, size: p.size, side: p.side, entryPrice: p.entryPrice, markPrice: p.markPrice }));
  const next = state.positions.map((p) => ({ coin: p.coin, size: p.size, side: p.side, entryPrice: p.entryPrice, markPrice: p.markPrice }));
  const changes = diffPositions(previous, next);

  await prisma.$transaction([
    prisma.positionState.deleteMany({ where: { walletId: wallet.id } }),
    ...state.positions.filter((p) => p.size !== 0).map((p) => prisma.positionState.create({ data: {
      walletId: wallet.id, coin: p.coin, side: p.side, size: p.size, entryPrice: p.entryPrice, markPrice: p.markPrice,
      unrealizedPnl: p.unrealizedPnl, leverage: p.leverage, liquidationPrice: p.liquidationPrice, marginUsed: p.marginUsed,
      funding: p.funding, rawJson: JSON.stringify(p.raw)
    }})),
    prisma.wallet.update({ where: { id: wallet.id }, data: {
      accountValue: state.accountValue, unrealizedPnl: state.unrealizedPnl, marginSummary: state.marginSummary,
      openPositions: state.positions.filter((p) => p.size !== 0).length, status: 'live', lastUpdateAt: new Date()
    }})
  ]);

  for (const change of changes) {
    await prisma.positionEvent.create({ data: { walletId: wallet.id, coin: change.coin, eventType: change.eventType, details: JSON.stringify(change) } });
    if (!wallet.notifyEnabled) continue;
    if (change.eventType === 'update' && !wallet.includeSizeUpdate) continue;
    if (!isCoinAllowed(wallet, change.coin)) continue;
    const side = change.next?.side || change.previous?.side || 'n/a';
    await sendTelegramMessage(`Wallet ${wallet.label} ${change.eventType.toUpperCase()} ${side.toUpperCase()} ${change.coin} size=${change.next?.size ?? 0} at ${new Date().toISOString()}\n${APP_URL}/wallets/${wallet.id}`);
  }
}

async function syncAllWallets() {
  const wallets = await prisma.wallet.findMany();
  for (const wallet of wallets) {
    await syncWallet(wallet).catch(async () => {
      await prisma.wallet.update({ where: { id: wallet.id }, data: { status: 'stale' } }).catch(() => null);
    });
  }
}

async function markStale() {
  const threshold = new Date(Date.now() - STALE_SECONDS * 1000);
  await prisma.wallet.updateMany({ where: { OR: [{ lastUpdateAt: null }, { lastUpdateAt: { lt: threshold } }] }, data: { status: 'stale' } });
}

async function bootstrapWs() {
  const wallets = await prisma.wallet.findMany();
  if (!wallets.length) return;
  ws = new WebSocket('wss://api.hyperliquid.xyz/ws');
  ws.onopen = () => {
    for (const w of wallets) {
      ws.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'userEvents', user: w.address } }));
      ws.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'userFills', user: w.address } }));
      ws.send(JSON.stringify({ method: 'subscribe', subscription: { type: 'clearinghouseState', user: w.address } }));
    }
    backoff = 1000;
  };
  ws.onmessage = async (event) => {
    const msg = JSON.parse(String(event.data));
    const user = msg?.data?.user?.toLowerCase?.() || msg?.channel?.user?.toLowerCase?.();
    if (!user) return;
    const wallet = await prisma.wallet.findUnique({ where: { address: user } });
    if (!wallet) return;
    if (msg?.channel === 'userFills' || msg?.data?.fills) {
      await prisma.fillEvent.create({ data: { walletId: wallet.id, rawJson: JSON.stringify(msg) } }).catch(() => null);
    }
    await syncWallet(wallet).catch(() => null);
  };
  ws.onerror = () => ws.close();
  ws.onclose = () => {
    setTimeout(bootstrapWs, backoff);
    backoff = Math.min(backoff * 2, 30000);
  };
}

setInterval(() => {
  syncAllWallets().catch(() => null);
  markStale().catch(() => null);
}, POLL_MS);

await syncAllWallets().catch(() => null);
await bootstrapWs().catch(() => null);
console.log('Worker running');
