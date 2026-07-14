import test from 'node:test';
import assert from 'node:assert/strict';
import { pickSpatial } from '../src/core/focus.js';

// 2×2 grid of 100×100 tiles with a 20px gutter:
//   A B
//   C D
const rect = (left, top) => ({ left, top, width: 100, height: 100 });
const A = { name: 'A', rect: rect(0, 0) };
const B = { name: 'B', rect: rect(120, 0) };
const C = { name: 'C', rect: rect(0, 120) };
const D = { name: 'D', rect: rect(120, 120) };

test('moves along rows and columns', () => {
  assert.equal(pickSpatial(A.rect, [B, C, D], 'right')?.name, 'B');
  assert.equal(pickSpatial(A.rect, [B, C, D], 'down')?.name, 'C');
  assert.equal(pickSpatial(D.rect, [A, B, C], 'left')?.name, 'C');
  assert.equal(pickSpatial(D.rect, [A, B, C], 'up')?.name, 'B');
});

test('prefers straight-ahead over diagonal', () => {
  // From A going right: B (straight) beats D (diagonal).
  assert.equal(pickSpatial(A.rect, [D, B], 'right')?.name, 'B');
  // From A going down: C (straight) beats D (diagonal).
  assert.equal(pickSpatial(A.rect, [D, C], 'down')?.name, 'C');
});

test('diagonal candidates are still reachable when nothing is straight ahead', () => {
  assert.equal(pickSpatial(A.rect, [D], 'right')?.name, 'D');
});

test('returns null when nothing lies in that direction', () => {
  assert.equal(pickSpatial(A.rect, [B, C, D], 'up'), null);
  assert.equal(pickSpatial(A.rect, [B, C, D], 'left'), null);
});

test('nearer candidate wins on the same axis', () => {
  const far = { name: 'far', rect: rect(400, 0) };
  assert.equal(pickSpatial(A.rect, [far, B], 'right')?.name, 'B');
});
