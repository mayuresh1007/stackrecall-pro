/**
 * Starter workspace generators for brand-new accounts.
 * Generates globally unique per-user UUIDs so two accounts can never collide
 * on database primary keys (subjects.id, cards.id, activity_logs.id).
 */

import crypto from 'crypto';

export const DAY_MS = 86_400_000;

export const FREE_MAX_SUBJECTS = 30;
export const FREE_MAX_CARDS = 150;

export function createEmptyStats() {
  return {
    dailyStreak: 0,
    lastStudyDate: null,
    totalStacked: 0,
    totalSprintMinutes: 0
  };
}

export function createStarterBundle() {
  const now = Date.now();
  const jsId = `subj-${crypto.randomUUID()}`;
  const pyId = `subj-${crypto.randomUUID()}`;
  const neuroId = `subj-${crypto.randomUUID()}`;

  const subjects = [
    {
      id: jsId,
      name: 'JavaScript',
      icon: '🟨',
      color: '#F59E0B',
      desc: 'Modern ECMAScript, closures, prototype chain, async/await, and event loop mechanics.'
    },
    {
      id: pyId,
      name: 'Python',
      icon: '🐍',
      color: '#38BDF8',
      desc: 'Generators, list comprehensions, decorators, asyncio, and memory internals.'
    },
    {
      id: neuroId,
      name: 'Neuroscience & AI',
      icon: '🧠',
      color: '#A855F7',
      desc: 'Synaptic consolidation, hippocampal gap pauses, spaced retrieval, and cognitive load.'
    }
  ];

  const cards = [
    {
      id: `card-${crypto.randomUUID()}`,
      concept: 'The Hippocampal Gap Effect',
      subjectId: neuroId,
      subjectName: 'Neuroscience & AI',
      feynman:
        'When you pause for 10-15 seconds during study with eyes closed, your hippocampus replays what was just learned at 20-30x speed in reverse and forward, directly writing into neocortical long-term memory.',
      selfTest:
        'What neurobiological process happens during a 15-second gap pause, and how fast is hippocampal replay?',
      anchor: 'Like pressing "Commit" on a database transaction — the pause persists buffer to disk.',
      createdAt: now - DAY_MS * 2,
      lastReviewedAt: now - DAY_MS * 1.5,
      nextReviewAt: now - DAY_MS * 0.5,
      stage: 0,
      reviewHistory: [{ date: now - DAY_MS * 1.5, rating: 'good' }],
      isPinned: true
    },
    {
      id: `card-${crypto.randomUUID()}`,
      concept: 'Event Loop & Microtask Priority',
      subjectId: jsId,
      subjectName: 'JavaScript',
      feynman:
        'JavaScript is single-threaded. Microtasks (Promise callbacks, queueMicrotask) strictly execute before macrotasks (setTimeout, setInterval). A setTimeout(fn, 0) must wait until the microtask queue is 100% drained.',
      selfTest: 'Why does Promise.resolve().then() run before setTimeout(..., 0)?',
      anchor: 'Like an emergency ambulance passing ahead of standard traffic at a red light.',
      createdAt: now - DAY_MS * 3,
      lastReviewedAt: now - DAY_MS * 1,
      nextReviewAt: now + DAY_MS * 2,
      stage: 1,
      reviewHistory: [
        { date: now - DAY_MS * 3, rating: 'good' },
        { date: now - DAY_MS * 1, rating: 'good' }
      ],
      isPinned: true
    },
    {
      id: `card-${crypto.randomUUID()}`,
      concept: 'Python Generator Memory Optimization',
      subjectId: pyId,
      subjectName: 'Python',
      feynman:
        'Generators use the yield keyword to produce values lazily on the fly rather than allocating a full list in RAM. Iterating over 10 million elements consumes O(1) memory instead of multiple gigabytes.',
      selfTest: 'How does a Python generator function differ from a list in memory complexity?',
      anchor: 'Like streaming video in chunks rather than downloading the entire 50GB file first.',
      createdAt: now - DAY_MS * 5,
      lastReviewedAt: now - DAY_MS * 2,
      nextReviewAt: now + DAY_MS * 5,
      stage: 2,
      reviewHistory: [{ date: now - DAY_MS * 2, rating: 'good' }],
      isPinned: false
    }
  ];

  const logs = [
    {
      id: `log-${crypto.randomUUID()}`,
      timestamp: now - 3600000 * 2,
      type: 'ACCOUNT_CREATED',
      subjectId: neuroId,
      subjectName: 'Neuroscience & AI',
      title: 'Welcome to StackRecall Pro',
      details: 'Your private cloud workspace and starter concepts are ready.',
      badge: '🚀 Start'
    }
  ];

  const stats = {
    dailyStreak: 0,
    lastStudyDate: null,
    totalStacked: cards.length,
    totalSprintMinutes: 0
  };

  return { subjects, cards, logs, stats };
}
