'use client';

import { useEffect, useState } from 'react';

export default function WalletDetailsPage({ params }: { params: { id: string } }) {
  const [data, setData] = useState<any>(null);

  async function load() {
    const res = await fetch(`/api/state?walletId=${params.id}`);
    setData(await res.json());
  }

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [params.id]);

  if (!data?.wallet) return <div>Loading...</div>;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{data.wallet.label}</h1>
        <p className="text-slate-400">{data.wallet.address}</p>
      </div>

      <div>
        <h2 className="text-xl mb-2">Open Positions</h2>
        <div className="overflow-x-auto">
          <table>
            <thead><tr><th>Coin</th><th>Side</th><th>Size</th><th>Entry</th><th>Mark</th><th>UPnL</th><th>Leverage</th><th>Liq</th><th>Funding/Margin</th></tr></thead>
            <tbody>
              {data.positions.map((p: any) => (
                <tr key={p.id}>
                  <td>{p.coin}</td><td>{p.side}</td><td>{p.size}</td><td>{p.entryPrice ?? '-'}</td><td>{p.markPrice ?? '-'}</td><td>{p.unrealizedPnl ?? '-'}</td><td>{p.leverage ?? '-'}</td><td>{p.liquidationPrice ?? '-'}</td><td>{p.funding ?? '-'} / {p.marginUsed ?? '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 className="text-xl mb-2">Recent Position Events</h2>
        <ul className="space-y-2">
          {data.events.map((e: any) => <li key={e.id} className="border border-slate-800 rounded p-2">[{new Date(e.createdAt).toLocaleString()}] {e.eventType.toUpperCase()} {e.coin}</li>)}
        </ul>
      </div>

      <div>
        <h2 className="text-xl mb-2">Recent Activity Feed (fills)</h2>
        <ul className="space-y-2">
          {data.fills.map((f: any) => <li key={f.id} className="border border-slate-800 rounded p-2 text-xs overflow-auto">{f.rawJson}</li>)}
        </ul>
      </div>
    </section>
  );
}
