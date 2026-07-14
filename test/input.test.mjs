import test from 'node:test';
import assert from 'node:assert/strict';
import { KEYMAP } from '../src/core/input.js';

test('KEYMAP covers the full documented gesture set', () => {
  assert.deepEqual(KEYMAP, {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    Enter: 'select',
    Escape: 'back',
  });
});

test('KEYMAP is frozen (consumers cannot mutate the contract)', () => {
  assert.ok(Object.isFrozen(KEYMAP));
});
