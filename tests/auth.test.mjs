import assert from 'node:assert/strict';
import test from 'node:test';
import { validateCredentials } from '../src/features/auth/validate.ts';

test('login rejects missing or invalid credentials', () => {
  assert.ok(validateCredentials('a@', 'password', false));
  assert.ok(validateCredentials('abc@example.com', '', false));
  assert.equal(validateCredentials(' abc@example.com ', 'short', false), '');
});

test('registration checks minimum length without trimming passwords', () => {
  assert.ok(validateCredentials('a@example.com', '12345', true));
  assert.equal(validateCredentials('a@example.com', '12345 ', true), '');
});
