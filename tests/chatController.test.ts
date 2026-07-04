import test from 'node:test';
import assert from 'node:assert/strict';
import { buildFallbackReply } from '../controllers/chatController.ts';

test('buildFallbackReply returns a direct Java polymorphism explanation', () => {
  const reply = buildFallbackReply('What is polymorphism in Java?');

  assert.match(reply, /polymorphism/i);
  assert.match(reply, /Java/i);
  assert.match(reply, /same method/i);
});
