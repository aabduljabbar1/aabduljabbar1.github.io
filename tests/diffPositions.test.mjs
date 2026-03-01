import test from 'node:test';
import assert from 'node:assert/strict';
import { diffPositions } from '../src/lib/diffPositions.mjs';

test('detects open event', () => {
  const events = diffPositions([], [{ coin: 'BTC', size: 1, side: 'long' }]);
  assert.equal(events.length, 1);
  assert.equal(events[0].eventType, 'open');
});

test('detects close event', () => {
  const events = diffPositions([{ coin: 'ETH', size: -2, side: 'short' }], []);
  assert.equal(events[0].eventType, 'close');
});

test('detects flip event', () => {
  const events = diffPositions([{ coin: 'SOL', size: 1, side: 'long' }], [{ coin: 'SOL', size: -1, side: 'short' }]);
  assert.equal(events[0].eventType, 'flip');
});
