import './globals.css';
import Link from 'next/link';

export const metadata = {
  title: 'Hyperliquid Multi-Wallet Tracker',
  description: 'Track Hyperliquid wallets and positions with Telegram alerts.'
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <nav className="border-b border-slate-800 p-4 flex gap-4">
          <Link href="/">Dashboard</Link>
          <Link href="/settings">Settings</Link>
        </nav>
        <main className="p-4 max-w-7xl mx-auto">{children}</main>
      </body>
    </html>
  );
}
