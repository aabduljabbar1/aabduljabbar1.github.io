import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const walletId = req.nextUrl.searchParams.get('walletId');
  const events = await prisma.positionEvent.findMany({
    where: walletId ? { walletId } : undefined,
    orderBy: { createdAt: 'desc' },
    take: 200
  });
  return NextResponse.json(events);
}
