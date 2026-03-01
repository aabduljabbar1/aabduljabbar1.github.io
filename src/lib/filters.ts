import { Wallet } from '@prisma/client';

export function isCoinAllowed(wallet: Wallet, coin: string) {
  const allow = (wallet.coinAllowlist ?? '').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean);
  const deny = (wallet.coinDenylist ?? '').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean);
  const c = coin.toUpperCase();
  if (allow.length > 0 && !allow.includes(c)) return false;
  if (deny.includes(c)) return false;
  return true;
}
