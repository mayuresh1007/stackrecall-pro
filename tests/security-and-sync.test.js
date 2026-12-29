import { describe, it, expect, beforeEach } from 'vitest';
import {
  upsertUser,
  getUser,
  updateUserProfile,
  setUserPro,
  markUserOnboarded,
  deleteUserAccount,
  createSubject,
  getSubjects,
  updateSubject,
  deleteSubject,
  createCard,
  getCards,
  updateCard,
  deleteCard,
  saveCards,
  getSyncSnapshot,
  createLog,
  saveStats
} from '../lib/db.js';
import { createStarterBundle } from '../lib/defaults.js';
import { verifyHmacSha256 } from '../lib/payments.js';

describe('Security, Mass-Assignment & Mobile Delta Sync', () => {
  const ts = Date.now();
  const alice = `user_sec_alice_${ts}`;
  const bob = `user_sec_bob_${ts}`;

  beforeEach(async () => {
    await upsertUser(alice, { email: 'alice@sec.test', name: 'Alice' });
    await upsertUser(bob, { email: 'bob@sec.test', name: 'Bob' });
  });

  it('blocks privilege escalation via upsertUser (cannot self-grant is_pro)', async () => {
    await upsertUser(alice, { email: 'alice@sec.test', name: 'Alice Updated', is_pro: true, pro_plan: 'pro_lifetime' });
    const user = await getUser(alice);
    expect(user.name).toBe('Alice Updated');
    expect(user.is_pro).toBe(false);
    expect(user.pro_plan).toBe(null);

    await updateUserProfile(alice, { name: 'Alice Renamed', is_pro: true });
    const afterPatch = await getUser(alice);
    expect(afterPatch.name).toBe('Alice Renamed');
    expect(afterPatch.is_pro).toBe(false);

    // Server-only setUserPro works when called by payment verification
    await setUserPro(alice, { isPro: true, plan: 'pro_lifetime' });
    const proUser = await getUser(alice);
    expect(proUser.is_pro).toBe(true);
    expect(proUser.pro_plan).toBe('pro_lifetime');
  });

  it('generates globally unique starter IDs so multiple accounts never collide', async () => {
    const starterA = createStarterBundle();
    const starterB = createStarterBundle();

    for (const s of starterA.subjects) await createSubject(alice, s);
    for (const c of starterA.cards) await createCard(alice, c);
    for (const s of starterB.subjects) await createSubject(bob, s);
    for (const c of starterB.cards) await createCard(bob, c);

    const aliceIds = new Set((await getCards(alice)).map(c => c.id));
    const bobIds = new Set((await getCards(bob)).map(c => c.id));
    for (const id of aliceIds) {
      expect(bobIds.has(id)).toBe(false);
    }

    await markUserOnboarded(alice);
    expect((await getUser(alice)).onboarded_at).toBeTruthy();
  });

  it('blocks cross-user IDOR on create, update, delete, and batch saveCards', async () => {
    const aliceSubj = await createSubject(alice, { name: 'Alice Private' });
    const aliceCard = await createCard(alice, {
      subjectId: aliceSubj.id,
      concept: 'Alice Secret Note',
      feynman: 'Only Alice should see or mutate this.'
    });

    // Bob cannot hijack Alice's card ID via createCard
    await expect(
      createCard(bob, { id: aliceCard.id, subjectId: 'general', concept: 'Hijack' })
    ).rejects.toMatchObject({ code: 'ID_CONFLICT', status: 409 });

    // Bob cannot hijack Alice's subject ID via createSubject
    await expect(
      createSubject(bob, { id: aliceSubj.id, name: 'Hijack Subject' })
    ).rejects.toMatchObject({ code: 'ID_CONFLICT', status: 409 });

    // Bob cannot update or delete Alice's card or subject
    expect(await updateCard(bob, aliceCard.id, { concept: 'Tampered' })).toBeNull();
    expect(await deleteCard(bob, aliceCard.id)).toBe(false);
    expect(await updateSubject(bob, aliceSubj.id, { name: 'Tampered' })).toBeNull();
    expect(await deleteSubject(bob, aliceSubj.id)).toBe(false);

    // Bob cannot reassign his card into Alice's user_id (mass-assignment blocked)
    const bobCard = await createCard(bob, { subjectId: 'general', concept: 'Bob Own Card' });
    await updateCard(bob, bobCard.id, { user_id: alice, concept: 'Still Bob' });
    expect((await getCards(alice)).some(c => c.id === bobCard.id)).toBe(false);
    expect((await getCards(bob)).some(c => c.id === bobCard.id && c.concept === 'Still Bob')).toBe(true);

    // Bob cannot overwrite Alice's card inside a batch saveCards call
    await expect(
      saveCards(bob, [{ id: aliceCard.id, concept: 'Batch Overwrite Attempt', subjectId: 'general' }])
    ).rejects.toMatchObject({ code: 'ID_CONFLICT', status: 409 });
  });

  it('supports delta sync cursors and deletion tombstones for mobile clients', async () => {
    const u = `user_sync_${Date.now()}`;
    await upsertUser(u, { email: 'sync@test.dev', name: 'Sync User' });

    const s1 = await createSubject(u, { name: 'Algorithms' });
    const c1 = await createCard(u, { subjectId: s1.id, concept: 'Binary Search', feynman: 'Halve range.' });
    await createLog(u, { type: 'SPRINT_FINISH', title: 'Sprint 1' });
    await saveStats(u, { dailyStreak: 4, totalStacked: 1, totalSprintMinutes: 25 });

    const initialSnap = await getSyncSnapshot(u);
    expect(initialSnap.fullSync).toBe(true);
    expect(initialSnap.cards.some(c => c.id === c1.id)).toBe(true);

    // Wait briefly so updated_at > cursor
    await new Promise(r => setTimeout(r, 15));
    const cursor = initialSnap.serverTime;
    await new Promise(r => setTimeout(r, 15));

    const c2 = await createCard(u, { subjectId: s1.id, concept: 'Merge Sort', feynman: 'Divide and conquer.' });
    await deleteCard(u, c1.id);

    const delta = await getSyncSnapshot(u, cursor);
    expect(delta.fullSync).toBe(false);
    expect(delta.cards.some(c => c.id === c2.id)).toBe(true);
    expect(delta.deletedCardIds).toContain(c1.id);
    expect(delta.cards.some(c => c.id === c1.id)).toBe(false);
  });

  it('permanently deletes only the requesting user on account deletion', async () => {
    const doomer = `user_del_${Date.now()}`;
    const survivor = `user_keep_${Date.now()}`;
    await upsertUser(doomer, { email: 'del@test.dev', name: 'Doomer' });
    await upsertUser(survivor, { email: 'keep@test.dev', name: 'Survivor' });

    await createSubject(doomer, { name: 'Doomer Subj' });
    await createCard(doomer, { subjectId: 'x', concept: 'Doomer Card' });
    await createSubject(survivor, { name: 'Survivor Subj' });
    await createCard(survivor, { subjectId: 'y', concept: 'Survivor Card' });

    await deleteUserAccount(doomer);

    expect(await getUser(doomer)).toBeNull();
    expect((await getSubjects(doomer)).length).toBe(0);
    expect((await getCards(doomer)).length).toBe(0);

    expect(await getUser(survivor)).toBeTruthy();
    expect((await getSubjects(survivor)).length).toBe(1);
    expect((await getCards(survivor)).length).toBe(1);
  });

  it('uses constant-time HMAC SHA256 verification cleanly', async () => {
    const crypto = await import('crypto');
    const secret = 'test_webhook_secret';
    const payload = '{"event":"payment.captured"}';
    const validSig = crypto.createHmac('sha256', secret).update(payload).digest('hex');

    const tamperedLastChar = validSig.endsWith('0') ? '1' : '0';
    expect(verifyHmacSha256(payload, validSig, secret)).toBe(true);
    expect(verifyHmacSha256(payload, validSig.slice(0, -1) + tamperedLastChar, secret)).toBe(false);
    expect(verifyHmacSha256(payload, 'short', secret)).toBe(false);
  });
});
