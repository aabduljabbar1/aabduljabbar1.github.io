import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const wallet = await prisma.wallet.update({
    where: { id: body.id },
    data: {
      notifyEnabled: !!body.notifyEnabled,
      coinAllowlist: body.coinAllowlist ?? null,
      coinDenylist: body.coinDenylist ?? null,
      includeSizeUpdate: !!body.includeSizeUpdate
    }
  });
  return NextResponse.json(wallet);
}
