import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  return NextResponse.json(await prisma.telegramChat.findMany({ orderBy: { createdAt: 'desc' } }));
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const chat = await prisma.telegramChat.create({ data: { chatId: String(body.chatId) } });
  return NextResponse.json(chat, { status: 201 });
}
