'use client';

import { useState } from 'react';

export function WalletForm({ onAdded }: { onAdded: () => void }) {
  const [address, setAddress] = useState('');
  const [label, setLabel] = useState('');
  const [tags, setTags] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/wallets', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ address, label, tags })
    });
    if (res.ok) {
      setAddress('');
      setLabel('');
      setTags('');
      onAdded();
    }
  }

  return (
    <form onSubmit={submit} className="grid md:grid-cols-4 gap-2">
      <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label" required />
      <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x..." required />
      <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="tags comma-separated" />
      <button className="bg-blue-600">Add wallet</button>
    </form>
  );
}
