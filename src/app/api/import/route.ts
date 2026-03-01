import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const wallets = Array.isArray(body.wallets) ? body.wallets : [];
  for (const w of wallets) {
    if (!/^0x[a-fA-F0-9]{40}$/.test(w.address ?? '')) continue;
    await prisma.wallet.upsert({
      where: { address: String(w.address).toLowerCase() },
      update: { label: w.label ?? 'imported', tags: w.tags ?? null },
      create: {
        address: String(w.address).toLowerCase(),
        label: w.label ?? 'imported',
        tags: w.tags ?? null
      }
    });
  }
  return NextResponse.json({ ok: true });
}
