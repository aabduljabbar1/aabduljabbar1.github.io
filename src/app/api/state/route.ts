import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const walletId = req.nextUrl.searchParams.get('walletId');
  if (!walletId) {
    const wallets = await prisma.wallet.findMany({ orderBy: { createdAt: 'desc' } });
    return NextResponse.json(wallets);
  }
  const [wallet, positions, events, fills] = await Promise.all([
    prisma.wallet.findUnique({ where: { id: walletId } }),
    prisma.positionState.findMany({ where: { walletId }, orderBy: { coin: 'asc' } }),
    prisma.positionEvent.findMany({ where: { walletId }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.fillEvent.findMany({ where: { walletId }, orderBy: { createdAt: 'desc' }, take: 100 })
  ]);
  return NextResponse.json({ wallet, positions, events, fills });
}
