import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  await prisma.wallet.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const body = await req.json();
  const wallet = await prisma.wallet.update({
    where: { id: params.id },
    data: {
      label: body.label,
      tags: body.tags,
      notifyEnabled: body.notifyEnabled,
      coinAllowlist: body.coinAllowlist,
      coinDenylist: body.coinDenylist,
      includeSizeUpdate: body.includeSizeUpdate
    }
  });
  return NextResponse.json(wallet);
}
