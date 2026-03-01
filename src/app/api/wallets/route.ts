import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { syncWallet } from '@/lib/sync';

const WalletSchema = z.object({
  address: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  label: z.string().min(1),
  tags: z.string().optional()
});

export async function GET() {
  const wallets = await prisma.wallet.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json(wallets);
}

export async function POST(req: NextRequest) {
  const parsed = WalletSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const data = parsed.data;
  const wallet = await prisma.wallet.create({
    data: { address: data.address.toLowerCase(), label: data.label, tags: data.tags }
  });

  syncWallet(wallet).catch(() => null);
  return NextResponse.json(wallet, { status: 201 });
}
