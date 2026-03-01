'use client';

import { useEffect, useState } from 'react';
import { WalletForm } from '@/components/WalletForm';
import { WalletTable } from '@/components/WalletTable';

export default function DashboardPage() {
  const [wallets, setWallets] = useState<any[]>([]);

  async function load() {
    const res = await fetch('/api/state');
    setWallets(await res.json());
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, []);

  async function exportJson() {
    const res = await fetch('/api/export');
    const data = await res.json();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wallet-watchlist.json';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importJson(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = JSON.parse(await file.text());
    await fetch('/api/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
    load();
  }

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Hyperliquid Multi-Wallet Tracker</h1>
      <WalletForm onAdded={load} />
      <div className="flex gap-2">
        <button onClick={exportJson}>Export watchlist JSON</button>
        <label className="cursor-pointer">Import JSON<input type="file" className="hidden" accept="application/json" onChange={importJson} /></label>
      </div>
      <WalletTable wallets={wallets} reload={load} />
    </section>
  );
}
