import { Wallet } from '@prisma/client';
import { prisma } from './prisma';
import { diffPositions } from './diffPositions.mjs';
import { fetchClearinghouseState } from './hyperliquid';
import { isCoinAllowed } from './filters';
import { sendTelegramMessage } from './telegram';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function syncWallet(wallet: Wallet) {
  const state = await fetchClearinghouseState(wallet.address);
  const prev = await prisma.positionState.findMany({ where: { walletId: wallet.id } });
  const previous = prev.map((p) => ({
    coin: p.coin,
    size: p.size,
    side: p.side as 'long' | 'short',
    entryPrice: p.entryPrice ?? undefined,
    markPrice: p.markPrice ?? undefined
  }));
  const next = state.positions.map((p) => ({
    coin: p.coin,
    size: p.size,
    side: p.side,
    entryPrice: p.entryPrice,
    markPrice: p.markPrice
  }));

  const changes = diffPositions(previous, next);

  await prisma.$transaction([
    prisma.positionState.deleteMany({ where: { walletId: wallet.id } }),
    ...state.positions
      .filter((p) => p.size !== 0)
      .map((p) =>
        prisma.positionState.create({
          data: {
            walletId: wallet.id,
            coin: p.coin,
            side: p.side,
            size: p.size,
            entryPrice: p.entryPrice,
            markPrice: p.markPrice,
            unrealizedPnl: p.unrealizedPnl,
            leverage: p.leverage,
            liquidationPrice: p.liquidationPrice,
            marginUsed: p.marginUsed,
            funding: p.funding,
            rawJson: JSON.stringify(p.raw)
          }
        })
      ),
    prisma.wallet.update({
      where: { id: wallet.id },
      data: {
        accountValue: state.accountValue,
        unrealizedPnl: state.unrealizedPnl,
        marginSummary: state.marginSummary,
        openPositions: state.positions.filter((p) => p.size !== 0).length,
        lastUpdateAt: new Date(),
        status: 'live'
      }
    })
  ]);

  for (const change of changes) {
    await prisma.positionEvent.create({
      data: {
        walletId: wallet.id,
        coin: change.coin,
        eventType: change.eventType,
        details: JSON.stringify(change)
      }
    });

    const sendUpdate = change.eventType !== 'update' || wallet.includeSizeUpdate;
    if (!wallet.notifyEnabled || !sendUpdate || !isCoinAllowed(wallet, change.coin)) continue;

    const side = change.next?.side || change.previous?.side || 'n/a';
    const size = change.next?.size ?? 0;
    const entry = change.next?.entryPrice ?? change.previous?.entryPrice;
    const lev = state.positions.find((p) => p.coin === change.coin)?.leverage;
    const liq = state.positions.find((p) => p.coin === change.coin)?.liquidationPrice;

    await sendTelegramMessage(
      `Wallet ${wallet.label} ${change.eventType.toUpperCase()} ${side.toUpperCase()} ${change.coin} size=${size} entry=${entry ?? 'n/a'} lev=${lev ?? 'n/a'} liq=${liq ?? 'n/a'} at ${new Date().toISOString()}\n${APP_URL}/wallets/${wallet.id}`
    );
  }
}

export async function syncAllWallets() {
  const wallets = await prisma.wallet.findMany();
  for (const wallet of wallets) {
    try {
      await syncWallet(wallet);
    } catch {
      await prisma.wallet.update({ where: { id: wallet.id }, data: { status: 'stale' } }).catch(() => null);
    }
  }
}
