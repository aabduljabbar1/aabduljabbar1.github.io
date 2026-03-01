/** @typedef {{coin:string,size:number,side:'long'|'short', [k:string]: any}} Position */

/**
 * @param {Position[]} previous
 * @param {Position[]} next
 * @returns {{coin:string,eventType:'open'|'close'|'flip'|'update',previous?:Position,next?:Position}[]}
 */
export function diffPositions(previous, next) {
  const prevMap = new Map(previous.filter((p) => p.size !== 0).map((p) => [p.coin, p]));
  const nextMap = new Map(next.filter((p) => p.size !== 0).map((p) => [p.coin, p]));
  const coins = new Set([...prevMap.keys(), ...nextMap.keys()]);
  const events = [];

  for (const coin of coins) {
    const prev = prevMap.get(coin);
    const nxt = nextMap.get(coin);

    if (!prev && nxt) {
      events.push({ coin, eventType: 'open', next: nxt });
      continue;
    }

    if (prev && !nxt) {
      events.push({ coin, eventType: 'close', previous: prev });
      continue;
    }

    if (!prev || !nxt) continue;

    if (Math.sign(prev.size) !== Math.sign(nxt.size) || prev.side !== nxt.side) {
      events.push({ coin, eventType: 'flip', previous: prev, next: nxt });
      continue;
    }

    if (prev.size !== nxt.size || prev.entryPrice !== nxt.entryPrice || prev.markPrice !== nxt.markPrice) {
      events.push({ coin, eventType: 'update', previous: prev, next: nxt });
    }
  }

  return events;
}
