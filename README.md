# Hyperliquid Multi-Wallet Tracker

Track multiple Hyperliquid wallets (read-only), monitor perp positions, and receive Telegram alerts on open/close/flip events.

## Stack
- Next.js 14 (App Router) + TypeScript + Tailwind
- Prisma + SQLite (swap to Postgres later by changing datasource)
- Background worker (Node interval + websocket listener)

## Setup
1. Copy env and set values:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Generate Prisma client and create DB schema:
   ```bash
   npm run prisma:generate
   npm run prisma:push
   ```
4. Optional seed wallets:
   ```bash
   npm run seed
   ```
5. Run app + worker in separate terminals:
   ```bash
   npm run dev
   npm run worker
   ```

## Docker (low-cost VPS / home server friendly)
```bash
docker compose up --build
```

## Architecture notes
### Multi-wallet websocket model
- Worker opens one websocket connection to `wss://api.hyperliquid.xyz/ws`.
- For each tracked wallet, it subscribes to:
  - `clearinghouseState`
  - `userEvents`
  - `userFills`
- On incoming payload, worker resolves wallet by user address and performs immediate sync.

### Polling fallback strategy
- Every `POLL_INTERVAL_MS` (default 15s), worker calls Hyperliquid HTTP info endpoint with `type: clearinghouseState` for each wallet.
- This keeps data fresh even if WS misses a message.
- Wallet is marked `stale` if no update in `STALE_SECONDS`.

### Open/close detection logic
- DB stores last known non-zero position states per wallet/coin.
- New positions are normalized and diffed against old states:
  - `0 -> non-zero` or new row = `open`
  - `non-zero -> 0` or missing row = `close`
  - sign change long↔short = `flip`
  - size/price change = `update`
- Events are persisted in `PositionEvent`.

### Telegram notifications
- Telegram bot token is read from `TELEGRAM_BOT_TOKEN` env only (server-side).
- Chat IDs are stored in DB and configurable in Settings page.
- Worker sends messages for open/close/flip and optional updates (per-wallet setting).
- Supports per-wallet coin allowlist/denylist and alert enable/disable.

## Acceptance checklist mapping
- Add/remove/import/export watchlist ✅
- Dashboard with account summary/open positions/live-stale status ✅
- Wallet details with open positions + events + fills feed ✅
- Persistent DB state/event history across restarts ✅
- Telegram alerts from diff engine in near real-time (WS) + fallback poll ✅

## Tests
```bash
npm run test
```
