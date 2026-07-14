import test from 'node:test';
import assert from 'node:assert/strict';
import { createHistory } from '../src/core/history.js';

test('starts empty, reset establishes a root', () => {
  const h = createHistory();
  assert.equal(h.current(), null);
  assert.equal(h.canBack(), false);
  h.reset('home');
  assert.equal(h.current(), 'home');
  assert.equal(h.canBack(), false);
});

test('push / back walk the stack', () => {
  const h = createHistory('home');
  h.push('compass');
  h.push('detail');
  assert.deepEqual(h.entries(), ['home', 'compass', 'detail']);
  assert.equal(h.back(), 'compass');
  assert.equal(h.back(), 'home');
});

test('back never pops the root', () => {
  const h = createHistory('home');
  assert.equal(h.back(), 'home');
  assert.equal(h.back(), 'home');
  assert.equal(h.canBack(), false);
  assert.deepEqual(h.entries(), ['home']);
});

test('reset clears prior history', () => {
  const h = createHistory('a');
  h.push('b');
  h.reset('c');
  assert.deepEqual(h.entries(), ['c']);
  assert.equal(h.canBack(), false);
});

test('entries() is a defensive copy', () => {
  const h = createHistory('home');
  h.entries().push('evil');
  assert.deepEqual(h.entries(), ['home']);
});
