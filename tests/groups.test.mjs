import assert from 'node:assert/strict';
import test from 'node:test';
import { householdError } from '../src/features/groups/errors.ts';
import { displayCode, normalizeCode, validGroupId, validateHousehold } from '../src/features/groups/validation.ts';

test('household names must be nonblank and at most 60 characters', () => {
  assert.ok(validateHousehold('   ', false));
  assert.equal(validateHousehold(' a family ', false), '');
  assert.equal(validateHousehold('a'.repeat(60), false), '');
  assert.ok(validateHousehold('a'.repeat(61), false));
});

test('codes tolerate case, spaces and separators but reject malformed input', () => {
  const code = 'A0BC123D5678FFFF';
  assert.equal(displayCode(code), 'A0BC-123D-5678-FFFF');
  assert.equal(normalizeCode(displayCode(code)), code);
  assert.equal(validateHousehold('a0Bc 123d-5678 ffff', true), '');
  for (const bad of ['', code + 'F', code.slice(1), '123456789012345Z']) assert.ok(validateHousehold(bad, true));
});

test('group URLs accept UUIDs only', () => {
  assert.equal(validGroupId('11111111-1111-4111-8111-111111111111'), true);
  assert.equal(validGroupId(['11111111-1111-4111-8111-111111111111']), false);
  assert.equal(validGroupId(null), false);
  assert.equal(validGroupId('undefined'), false);
  assert.equal(validGroupId(''), false);
});

test('invalid invites and duplicate membership give distinct feedback', () => {
  const invalid = householdError('join', 400, { code: 'P0001', message: 'Invalid invite code' });
  const duplicate = householdError('join', 400, { code: 'P0001', message: 'Already a member' });
  assert.match(invalid.message, /invalid/i);
  assert.match(duplicate.message, /already belong/i);
});

test('an uncertain creation asks users to check Home before retrying', () => {
  for (const status of [0, 408, 502, 504]) {
    assert.match(householdError('create', status, null).message, /check Home/i);
  }
  assert.match(householdError('create', 200, null).message, /check Home/i);
  assert.match(householdError('load', 0, null).message, /connection/i);
});

test('definitive API failures never suggest checking Home or expose backend details', () => {
  const missing = { code: 'PGRST202', message: 'Missing public.create_group' };
  assert.match(householdError('create', 404, missing).message, /set up/i);
  assert.match(householdError('create', 401, null).message, /log in/i);
  assert.match(householdError('create', 403, null).message, /permission/i);
  const rejected = householdError('create', 400, { code: 'P0001', message: 'SQL detail' });
  assert.doesNotMatch(rejected.message, /check Home|SQL detail/i);
});
