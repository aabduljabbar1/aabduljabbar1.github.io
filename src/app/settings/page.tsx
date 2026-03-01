'use client';

import { useEffect, useState } from 'react';

export default function SettingsPage() {
  const [chatId, setChatId] = useState('');
  const [chats, setChats] = useState<any[]>([]);
  const [wallets, setWallets] = useState<any[]>([]);

  async function load() {
    const [c, w] = await Promise.all([fetch('/api/settings/chats').then((r) => r.json()), fetch('/api/wallets').then((r) => r.json())]);
    setChats(c);
    setWallets(w);
  }

  useEffect(() => { load(); }, []);

  async function addChat(e: React.FormEvent) {
    e.preventDefault();
    await fetch('/api/settings/chats', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chatId }) });
    setChatId('');
    load();
  }

  async function updateWallet(wallet: any, patch: any) {
    await fetch('/api/settings/filters', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...wallet, ...patch })
    });
    load();
  }

  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <p className="text-slate-400">Telegram bot token stays server-side in env only (TELEGRAM_BOT_TOKEN).</p>
      <form onSubmit={addChat} className="flex gap-2">
        <input placeholder="Telegram chat ID" value={chatId} onChange={(e) => setChatId(e.target.value)} required />
        <button className="bg-blue-600">Add chat</button>
      </form>
      <ul>{chats.map((c) => <li key={c.id}>{c.chatId}</li>)}</ul>

      <h2 className="text-xl">Per-wallet notification filters</h2>
      <div className="space-y-3">
        {wallets.map((w) => (
          <div key={w.id} className="border border-slate-800 rounded p-3 space-y-2">
            <div className="font-medium">{w.label}</div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={w.notifyEnabled} onChange={(e) => updateWallet(w, { notifyEnabled: e.target.checked })} /> Enable alerts</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={w.includeSizeUpdate} onChange={(e) => updateWallet(w, { includeSizeUpdate: e.target.checked })} /> Include size updates</label>
            <div className="grid md:grid-cols-2 gap-2">
              <input placeholder="Allowlist coins e.g. BTC,ETH" defaultValue={w.coinAllowlist ?? ''} onBlur={(e) => updateWallet(w, { coinAllowlist: e.target.value })} />
              <input placeholder="Denylist coins e.g. DOGE" defaultValue={w.coinDenylist ?? ''} onBlur={(e) => updateWallet(w, { coinDenylist: e.target.value })} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
