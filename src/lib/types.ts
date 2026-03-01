export type NormalizedPosition = {
  coin: string;
  size: number;
  side: 'long' | 'short';
  entryPrice?: number;
  markPrice?: number;
  unrealizedPnl?: number;
  leverage?: number;
  liquidationPrice?: number;
  marginUsed?: number;
  funding?: number;
  raw: unknown;
};

export type PositionDiffEvent = {
  coin: string;
  eventType: 'open' | 'close' | 'flip' | 'update';
  previous?: NormalizedPosition;
  next?: NormalizedPosition;
};
