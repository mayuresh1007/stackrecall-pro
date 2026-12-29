import { describe, it, expect, beforeEach } from 'vitest';
import {
  getUser,
  upsertUser,
  createSubject,
  getSubjects,
  deleteSubject,
  createCard,
  getCards,
  deleteCard,
  getLogs,
  createLog,
  getStats,
  saveStats
} from '../lib/db.js';

describe('Multi-User Data Isolation Layer', () => {
  const userAlice = 'user_alice_' + Date.now();
  const userBob = 'user_bob_' + Date.now();

  beforeEach(async () => {
    await upsertUser(userAlice, { email: 'alice@example.com', name: 'Alice' });
    await upsertUser(userBob, { email: 'bob@example.com', name: 'Bob' });
  });

  it('strictly isolates subject workspaces between different users', async () => {
    // Alice creates a subject
    const aliceSubj = await createSubject(userAlice, {
      name: 'Distributed Systems',
      icon: '🌐',
      color: '#6366F1'
    });

    // Bob creates a different subject
    const bobSubj = await createSubject(userBob, {
      name: 'Organic Chemistry',
      icon: '🧪',
      color: '#10B981'
    });

    const aliceSubjects = await getSubjects(userAlice);
    const bobSubjects = await getSubjects(userBob);

    expect(aliceSubjects.some(s => s.name === 'Distributed Systems')).toBe(true);
    expect(aliceSubjects.some(s => s.name === 'Organic Chemistry')).toBe(false);

    expect(bobSubjects.some(s => s.name === 'Organic Chemistry')).toBe(true);
    expect(bobSubjects.some(s => s.name === 'Distributed Systems')).toBe(false);
  });

  it('strictly isolates neural flashcard stacks between users', async () => {
    // Alice creates a card
    await createCard(userAlice, {
      concept: 'Raft Consensus Protocol',
      subjectId: 'subj-dist',
      feynman: 'Leader election and log replication algorithm.',
      selfTest: 'How does Raft guarantee safety in split-brain?',
      stage: 1
    });

    // Bob creates a card
    await createCard(userBob, {
      concept: 'Krebs Cycle ATP Yield',
      subjectId: 'subj-chem',
      feynman: 'Cellular respiration generating NADH and FADH2.',
      selfTest: 'How many ATP molecules are formed per glucose?',
      stage: 2
    });

    const aliceCards = await getCards(userAlice);
    const bobCards = await getCards(userBob);

    expect(aliceCards.some(c => c.concept === 'Raft Consensus Protocol')).toBe(true);
    expect(aliceCards.some(c => c.concept === 'Krebs Cycle ATP Yield')).toBe(false);

    expect(bobCards.some(c => c.concept === 'Krebs Cycle ATP Yield')).toBe(true);
    expect(bobCards.some(c => c.concept === 'Raft Consensus Protocol')).toBe(false);
  });

  it('guarantees user deletion does not affect other users cards', async () => {
    const cardToDelete = await createCard(userAlice, {
      concept: 'Alice Temporary Concept',
      subjectId: 'subj-temp',
      feynman: 'Will be deleted'
    });

    const bobCard = await createCard(userBob, {
      concept: 'Bob Protected Concept',
      subjectId: 'subj-bob',
      feynman: 'Must remain intact'
    });

    await deleteCard(userAlice, cardToDelete.id);

    const aliceCards = await getCards(userAlice);
    const bobCards = await getCards(userBob);

    expect(aliceCards.some(c => c.id === cardToDelete.id)).toBe(false);
    expect(bobCards.some(c => c.id === bobCard.id)).toBe(true);
  });

  it('strictly isolates activity logs and study statistics per user', async () => {
    await createLog(userAlice, {
      type: 'SPRINT_FINISH',
      title: 'Alice 25m Focus Sprint',
      details: 'Completed Raft study'
    });

    await saveStats(userAlice, {
      dailyStreak: 7,
      totalSprintMinutes: 150,
      totalStacked: 12
    });

    await saveStats(userBob, {
      dailyStreak: 2,
      totalSprintMinutes: 45,
      totalStacked: 4
    });

    const aliceLogs = await getLogs(userAlice);
    const bobLogs = await getLogs(userBob);
    const aliceStats = await getStats(userAlice);
    const bobStats = await getStats(userBob);

    expect(aliceLogs.some(l => l.title === 'Alice 25m Focus Sprint')).toBe(true);
    expect(bobLogs.some(l => l.title === 'Alice 25m Focus Sprint')).toBe(false);

    expect(aliceStats.dailyStreak).toBe(7);
    expect(bobStats.dailyStreak).toBe(2);
  });
});
