import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from '../lib/auth/password';
import { getCreditStatus, consumeCredit } from '../lib/credits';
import { db } from '../db';
import { users } from '../db/schema';

const testEmail = () => `credit-test-${Date.now()}@test.local`;

describe('Auth utils', () => {
  it('hashes and verifies password', async () => {
    const password = 'testpass123';
    const hashed = await hashPassword(password);
    assert.ok(hashed);
    assert.notEqual(hashed, password);
    const ok = await verifyPassword(password, hashed);
    assert.equal(ok, true);
    const bad = await verifyPassword('wrong', hashed);
    assert.equal(bad, false);
  });
});

describe('Credits', async () => {
  const [user] = await db.insert(users).values({
    username: `credit-test-${Date.now()}`,
    email: testEmail(),
    password: 'x',
    plan: 'free',
  }).returning();

  it('starts with 5 credits', async () => {
    const status = await getCreditStatus(user.id);
    assert.equal(status.max, 5);
    assert.equal(status.remaining, 5);
    assert.equal(status.hasCredits, true);
  });

  it('consumes one credit', async () => {
    const after = await consumeCredit(user.id);
    assert.equal(after.remaining, 4);
  });

  it('limits free user to 5 per day', async () => {
    await consumeCredit(user.id);
    await consumeCredit(user.id);
    await consumeCredit(user.id);
    await consumeCredit(user.id);
    const last = await consumeCredit(user.id);
    assert.equal(last.hasCredits, false);
    assert.equal(last.remaining, 0);
  });
});
