import { prisma } from './prisma';

export async function sendTelegramMessage(text: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return;

  const chats = await prisma.telegramChat.findMany({ where: { enabled: true } });
  await Promise.all(
    chats.map((chat) =>
      fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chat.chatId, text, disable_web_page_preview: true })
      }).catch(() => null)
    )
  );
}
