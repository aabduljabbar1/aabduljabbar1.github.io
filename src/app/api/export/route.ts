import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const wallets = await prisma.wallet.findMany({
    select: { address: true, label: true, tags: true, notifyEnabled: true, coinAllowlist: true, coinDenylist: true }
  });
  return NextResponse.json({ wallets });
}
