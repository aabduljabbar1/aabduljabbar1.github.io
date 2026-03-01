'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

export function WalletTable({ wallets, reload }: { wallets: any[]; reload: () => void }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => wallets.filter((w) => `${w.label} ${w.address} ${w.tags ?? ''}`.toLowerCase().includes(query.toLowerCase())), [wallets, query]);

  async function removeWallet(id: string) {
    await fetch(`/api/wallets/${id}`, { method: 'DELETE' });
    reload();
  }

  return (
    <div className="space-y-2">
      <input placeholder="Search wallets" value={query} onChange={(e) => setQuery(e.target.value)} className="w-full" />
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              <th>Wallet</th><th>Account value</th><th>Open pos</th><th>Unrealized PnL</th><th>Last update</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((w) => (
              <tr key={w.id}>
                <td>
                  <Link href={`/wallets/${w.id}`} className="text-blue-400">{w.label}</Link>
                  <div className="text-xs text-slate-400">{w.address.slice(0, 6)}...{w.address.slice(-4)}</div>
                </td>
                <td>{w.accountValue?.toFixed?.(2) ?? '-'}</td>
                <td>{w.openPositions}</td>
                <td>{w.unrealizedPnl?.toFixed?.(2) ?? '-'}</td>
                <td>{w.lastUpdateAt ? new Date(w.lastUpdateAt).toLocaleTimeString() : '-'}</td>
                <td><span className={w.status === 'live' ? 'text-emerald-400' : 'text-amber-300'}>{w.status}</span></td>
                <td><button onClick={() => removeWallet(w.id)} className="text-red-400">Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
