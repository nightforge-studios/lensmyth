import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, memoryBackend } from '../src/core/storage.js';

test('set/get round-trips JSON values', () => {
  const s = createStore('t', memoryBackend());
  s.set('obj', { x: 1, arr: [1, 2] });
  s.set('num', 42);
  s.set('bool', false);
  assert.deepEqual(s.get('obj'), { x: 1, arr: [1, 2] });
  assert.equal(s.get('num'), 42);
  assert.equal(s.get('bool'), false);
});

test('get returns fallback on miss', () => {
  const s = createStore('t', memoryBackend());
  assert.equal(s.get('missing'), null);
  assert.equal(s.get('missing', 'fb'), 'fb');
});

test('corrupt JSON falls back instead of throwing', () => {
  const be = memoryBackend();
  be.setItem('t:bad', '{nope');
  const s = createStore('t', be);
  assert.equal(s.get('bad', 'fb'), 'fb');
});

test('update() is read-modify-write with fallback seed', () => {
  const s = createStore('t', memoryBackend());
  assert.equal(s.update('n', (v) => v + 1, 0), 1);
  assert.equal(s.update('n', (v) => v + 1, 0), 2);
  assert.equal(s.get('n'), 2);
});

test('namespaces isolate keys on a shared backend', () => {
  const be = memoryBackend();
  const a = createStore('a', be);
  const b = createStore('b', be);
  a.set('k', 'from-a');
  assert.equal(b.get('k'), null);
  b.set('k', 'from-b');
  assert.equal(a.get('k'), 'from-a');
});

test('set reports failure instead of throwing', () => {
  const broken = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
  const s = createStore('t', broken);
  assert.equal(s.set('k', 1), false);
});

test('remove deletes the key', () => {
  const s = createStore('t', memoryBackend());
  s.set('k', 1);
  s.remove('k');
  assert.equal(s.get('k'), null);
});
