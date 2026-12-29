'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Button } from "../components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { Dialog, DialogHeader, DialogTitle, DialogContent, DialogFooter } from "../components/ui/dialog";
import { Progress } from "../components/ui/progress";
import {
  Flame,
  Clock,
  Sparkles,
  Zap,
  Folder,
  Plus,
  Play,
  Pause,
  RotateCcw,
  Check,
  ChevronRight,
  Sun,
  Moon,
  Crown,
  FileText,
  Download,
  Upload,
  X,
  Star,
  Brain,
  Shield,
  Trash2,
  Edit2,
  Search,
  ExternalLink,
  ChevronDown,
  Layers,
  ArrowRight,
  Volume2,
  AlertTriangle,
  Eye,
  EyeOff,
  Wrench,
  RefreshCw,
  Target,
  HelpCircle,
  Cloud,
  CreditCard,
  CheckCircle2,
  Loader2,
  LogOut,
  AlertCircle
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { NeuralStackLogo } from "../components/NeuralStackLogo";
import { AuthControls } from "../components/AuthControls";
import { AuthGate, ConfigRequiredGate } from "../components/AuthGate";
import { playChime, playStackSound } from "../lib/audio";
import {
  apiSyncBootstrap,
  apiDeleteAccount,
  apiCreateSubject,
  apiUpdateSubject,
  apiDeleteSubject,
  apiCreateCard,
  apiUpdateCard,
  apiBatchSaveCards,
  apiDeleteCard,
  apiCreateLog,
  apiSaveStats,
  apiCreateRazorpayOrder,
  apiVerifyPayment
} from "../lib/api-client";

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

// ── Constants & Helpers ──────────────────────────────────────────
const LOCAL_DEV_STORAGE_KEY = 'stackrecall_local_dev_state';
const THEME_STORAGE_KEY = 'stackrecall_theme';
const HAS_CLERK_KEY = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes('your_')
);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

function getCacheStorageKey(authMode, userId) {
  if (authMode === 'cloud' && userId) return `stackrecall_cache:${userId}`;
  return LOCAL_DEV_STORAGE_KEY;
}

function makeClientId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function emptyStats() {
  return {
    dailyStreak: 0,
    lastStudyDate: null,
    totalStacked: 0,
    totalSprintMinutes: 0
  };
}

const INTERVALS_DAYS = [1, 3, 7, 21];
const STAGE_LABELS = ['Stage 1: Encoded (1d)', 'Stage 2: 3-Day Hold', 'Stage 3: 7-Day Hold', 'Stage 4: 21-Day Stack'];
const DAY_MS = 86_400_000;
const CIRC = 2 * Math.PI * 88;      // 552.92
const GAP_CIRC = 2 * Math.PI * 50;  // 314.16

const DEFAULT_SUBJECTS = [
  {
    id: 'subj-js',
    name: 'JavaScript',
    icon: '🟨',
    color: '#F59E0B',
    desc: 'Modern ECMAScript, closures, prototype chain, async/await, and event loop mechanics.',
    createdAt: 1734500000000
  },
  {
    id: 'subj-py',
    name: 'Python',
    icon: '🐍',
    color: '#38BDF8',
    desc: 'Generators, list comprehensions, decorators, asyncio, and memory internals.',
    createdAt: 1734600000000
  },
  {
    id: 'subj-neuro',
    name: 'Neuroscience & AI',
    icon: '🧠',
    color: '#A855F7',
    desc: 'Synaptic consolidation, hippocampal gap pauses, spaced retrieval, and cognitive load.',
    createdAt: 1734400000000
  }
];

const INITIAL_CARDS = [
  {
    id: 'card-1',
    concept: 'The Hippocampal Gap Effect',
    subjectId: 'subj-neuro',
    subjectName: 'Neuroscience & AI',
    feynman: 'When you pause for 10-15 seconds during study with eyes closed, your hippocampus replays what was just learned at 20-30x speed in reverse and forward, directly writing into neocortical long-term memory.',
    selfTest: 'What neurobiological process happens during a 15-second gap pause, and how fast is hippocampal replay?',
    anchor: 'Like pressing "Commit" on a database transaction — the pause persists buffer to disk.',
    createdAt: Date.now() - DAY_MS * 2,
    lastReviewedAt: Date.now() - DAY_MS * 1.5,
    nextReviewAt: Date.now() - DAY_MS * 0.5, // Due for review!
    stage: 0,
    reviewHistory: [{ date: Date.now() - DAY_MS * 1.5, rating: 'good' }],
    isPinned: true
  },
  {
    id: 'card-2',
    concept: 'Event Loop & Microtask Priority',
    subjectId: 'subj-js',
    subjectName: 'JavaScript',
    feynman: 'JavaScript is single-threaded. Microtasks (Promise callbacks, queueMicrotask) strictly execute before macrotasks (setTimeout, setInterval). A setTimeout(fn, 0) must wait until the microtask queue is 100% drained.',
    selfTest: 'Why does Promise.resolve().then() run before setTimeout(..., 0)?',
    anchor: 'Like an emergency ambulance passing ahead of standard traffic at a red light.',
    createdAt: Date.now() - DAY_MS * 3,
    lastReviewedAt: Date.now() - DAY_MS * 1,
    nextReviewAt: Date.now() + DAY_MS * 2, // Safe
    stage: 1,
    reviewHistory: [
      { date: Date.now() - DAY_MS * 3, rating: 'good' },
      { date: Date.now() - DAY_MS * 1, rating: 'good' }
    ],
    isPinned: true
  },
  {
    id: 'card-3',
    concept: 'Python Generator Memory Optimization',
    subjectId: 'subj-py',
    subjectName: 'Python',
    feynman: 'Generators use the yield keyword to produce values lazily on the fly rather than allocating a full list in RAM. Iterating over 10 million elements consumes O(1) memory instead of multiple gigabytes.',
    selfTest: 'How does a Python generator function differ from a list in memory complexity?',
    anchor: 'Like streaming video in chunks rather than downloading the entire 50GB file first.',
    createdAt: Date.now() - DAY_MS * 5,
    lastReviewedAt: Date.now() - DAY_MS * 2,
    nextReviewAt: Date.now() + DAY_MS * 5,
    stage: 2,
    reviewHistory: [{ date: Date.now() - DAY_MS * 2, rating: 'good' }],
    isPinned: false
  }
];

const INITIAL_LOGS = [
  {
    id: 'log-1',
    timestamp: Date.now() - 3600000 * 2,
    type: 'SPRINT_FINISH',
    subjectId: 'subj-neuro',
    subjectName: 'Neuroscience & AI',
    title: 'Completed 25m Focus Sprint',
    details: 'Target: Hippocampal Gap Effect. Completed gap pauses.',
    badge: '🧠 Sprint'
  },
  {
    id: 'log-2',
    timestamp: Date.now() - 3600000 * 1.5,
    type: 'BLURT_STACK',
    subjectId: 'subj-neuro',
    subjectName: 'Neuroscience & AI',
    title: 'Stacked Feynman Blurt',
    details: 'The Hippocampal Gap Effect (concise synthesis, 1 self-test question).',
    badge: '◆ Stack'
  }
];

// ── Web Audio Synth Sounds (delegated to resilient ../lib/audio engine) ──

export default function StackRecallApp() {
  if (!HAS_CLERK_KEY) {
    if (IS_PRODUCTION) {
      return <ConfigRequiredGate />;
    }
    return <StackRecallWorkspace key="local-dev" authMode="local-dev" activeUserId="local-dev" onSignOut={null} />;
  }
  return <ClerkStackRecallGate />;
}

function ClerkStackRecallGate() {
  const { isLoaded, isSignedIn, userId, signOut } = useAuth();
  const prevUserIdRef = useRef(null);

  useEffect(() => {
    const prev = prevUserIdRef.current;
    if (prev && prev !== userId) {
      try {
        localStorage.removeItem(getCacheStorageKey('cloud', prev));
      } catch (_) {}
    }
    prevUserIdRef.current = userId || null;
  }, [userId]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-3 p-4">
        <NeuralStackLogo className="w-10 h-10" />
        <p className="text-xs text-text-sub">Securing your workspace...</p>
      </div>
    );
  }

  if (!isSignedIn || !userId) {
    return <AuthGate />;
  }

  // Keying by userId guarantees complete React state teardown on account switch
  return (
    <StackRecallWorkspace
      key={userId}
      authMode="cloud"
      activeUserId={userId}
      onSignOut={signOut}
    />
  );
}

function StackRecallWorkspace({ authMode, activeUserId, onSignOut }) {
  const isCloudMode = authMode === 'cloud';
  const cacheStorageKey = getCacheStorageKey(authMode, activeUserId);

  // ── SSR Hydration Guard ─────────────────────────────────────────
  const [isMounted, setIsMounted] = useState(false);

  // ── Theme State ─────────────────────────────────────────────────
  const [theme, setTheme] = useState('dark');

  // ── Core Application State ──────────────────────────────────────
  // In cloud mode, start strictly empty so zero demo/other-user data can ever flash
  const [subjects, setSubjects] = useState(isCloudMode ? [] : DEFAULT_SUBJECTS);
  const [cards, setCards] = useState(isCloudMode ? [] : INITIAL_CARDS);
  const [logs, setLogs] = useState(isCloudMode ? [] : INITIAL_LOGS);
  const [selectedSubjectId, setSelectedSubjectId] = useState('all');
  const [isPro, setIsPro] = useState(false);
  const [stats, setStats] = useState(
    isCloudMode
      ? emptyStats()
      : {
          dailyStreak: 3,
          lastStudyDate: new Date().toDateString(),
          totalStacked: 3,
          totalSprintMinutes: 75
        }
  );

  // ── Active View ─────────────────────────────────────────────────
  // 'command-deck' | 'preflight' | 'sprint' | 'blurt' | 'diffuse' | 'recall'
  const [currentView, setCurrentView] = useState('command-deck');

  // ── Modals & Gates ──────────────────────────────────────────────
  const [showLogModal, setShowLogModal] = useState(false);
  const [showProModal, setShowProModal] = useState(false);
  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  // Checkpoint 7: Active Recall Card Modal (replaces passive inspector)
  const [activeRecallCard, setActiveRecallCard] = useState(null);
  const [activeRecallFlipped, setActiveRecallFlipped] = useState(false);
  const [activeRecallAnswer, setActiveRecallAnswer] = useState('');

  // Checkpoint 7: Daily Recall Gate Modal before sprints
  const [showDailyGateModal, setShowDailyGateModal] = useState(false);
  const [pendingSprintSubjectId, setPendingSprintSubjectId] = useState(null);

  // ── Pre-flight State (Checkpoints 1 & 2) ─────────────────────────
  const [pfStep, setPfStep] = useState(1);
  const [pfTarget, setPfTarget] = useState('');
  const [pfSubjectId, setPfSubjectId] = useState('subj-js');
  const [pfDuration, setPfDuration] = useState(25);
  const [pfPhoneLocked, setPfPhoneLocked] = useState(false);
  const [pfWorryDump, setPfWorryDump] = useState('');
  const [pfRegretDump, setPfRegretDump] = useState('');
  const [shredAnimation, setShredAnimation] = useState(false);

  // ── Sprint State (Checkpoints 3 & 4) ────────────────────────────
  const [sprintTimeRemaining, setSprintTimeRemaining] = useState(25 * 60);
  const [sprintDurationSeconds, setSprintDurationSeconds] = useState(25 * 60);
  const [sprintElapsedSeconds, setSprintElapsedSeconds] = useState(0);
  const [isSprintRunning, setIsSprintRunning] = useState(false);
  const [sprintCue, setSprintCue] = useState(''); // Anchor-word scratchpad (max 60 chars)
  const [gapPausesEnabled, setGapPausesEnabled] = useState(true);
  const [gapActive, setGapActive] = useState(false);
  const [gapSecondsRemaining, setGapSecondsRemaining] = useState(15);

  // ── Blurt State (Checkpoint 5) ──────────────────────────────────
  const [blurtFeynman, setBlurtFeynman] = useState('');
  const [blurtSelfTest, setBlurtSelfTest] = useState('');
  const [blurtAnchor, setBlurtAnchor] = useState('');

  // ── Diffuse State (Checkpoint 8) ────────────────────────────────
  const [diffuseTimeRemaining, setDiffuseTimeRemaining] = useState(300);

  // ── Recall Check State (Checkpoint 7) ───────────────────────────
  const [recallQueue, setRecallQueue] = useState([]);
  const [recallIndex, setRecallIndex] = useState(0);
  const [recallFlipped, setRecallFlipped] = useState(false);
  const [recallUserAnswer, setRecallUserAnswer] = useState('');

  // ── Dev Bar State (Checkpoint 8) ────────────────────────────────
  const [devBarExpanded, setDevBarExpanded] = useState(false);

  // ── Filter & Form States ────────────────────────────────────────
  const [logFilterSubject, setLogFilterSubject] = useState('all');
  const [logFilterType, setLogFilterType] = useState('all');
  const [licenseInput, setLicenseInput] = useState('');
  const [subjFormName, setSubjFormName] = useState('');
  const [subjFormIcon, setSubjFormIcon] = useState('📁');
  const [subjFormColor, setSubjFormColor] = useState('#6366F1');
  const [subjFormDesc, setSubjFormDesc] = useState('');

  // ── Multi-User Cloud Sync & Payment State ───────────────────────
  const [isCloudSynced, setIsCloudSynced] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [lastSyncCursor, setLastSyncCursor] = useState(null);
  const [currentUserProfile, setCurrentUserProfile] = useState(null);
  const [selectedProPlan, setSelectedProPlan] = useState('pro_lifetime');
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  // ── Load Theme & User-Scoped Offline Cache on Mount ─────────────
  useEffect(() => {
    setIsMounted(true);
    try {
      const raw = localStorage.getItem(cacheStorageKey);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.subjects)) setSubjects(data.subjects);
        if (Array.isArray(data.cards)) setCards(data.cards);
        if (Array.isArray(data.logs)) setLogs(data.logs);
        if (data.stats) setStats(data.stats);
        // Never trust isPro from localStorage in cloud mode — always verify from server
        if (!isCloudMode && data.isPro !== undefined) setIsPro(Boolean(data.isPro));
      }
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme) {
        setTheme(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
      }
    } catch (e) {
      console.warn('StackRecall: failed to read local cache', e);
    }
  }, [cacheStorageKey, isCloudMode]);

  // ── Multi-User Cloud Bootstrap Sync (Single Round-Trip /api/v1/sync) ──
  const runCloudSync = async (isCancelled = () => false) => {
    if (!isCloudMode) return;
    try {
      setIsSyncing(true);
      setSyncError(null);
      const syncRes = await apiSyncBootstrap();
      if (isCancelled()) return;

      if (!syncRes.ok) {
        setIsCloudSynced(false);
        setSyncError(syncRes.error || 'Could not reach your private cloud workspace.');
        return;
      }

      const payload = syncRes.data || {};
      setCurrentUserProfile(payload.user || null);
      setIsPro(Boolean(payload.isPro));

      const nextSubjects = Array.isArray(payload.subjects) ? payload.subjects : [];
      const nextCards = Array.isArray(payload.cards) ? payload.cards : [];
      const nextLogs = Array.isArray(payload.logs) ? payload.logs : [];
      setSubjects(nextSubjects);
      setCards(nextCards);
      setLogs(nextLogs);
      setStats(payload.stats || emptyStats());
      setLastSyncCursor(payload.serverTime || new Date().toISOString());
      setIsCloudSynced(true);

      if (nextSubjects.length > 0) {
        setPfSubjectId(prev => (nextSubjects.some(s => s.id === prev) ? prev : nextSubjects[0].id));
      }
    } catch (err) {
      if (!isCancelled()) {
        setIsCloudSynced(false);
        setSyncError(err?.message || 'Cloud sync failed.');
      }
    } finally {
      if (!isCancelled()) setIsSyncing(false);
    }
  };

  useEffect(() => {
    if (!isMounted || !isCloudMode) return;
    let cancelled = false;
    runCloudSync(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [isMounted, isCloudMode, activeUserId]);

  // ── Keep pfSubjectId Valid When User Subjects Change ────────────
  useEffect(() => {
    if (subjects.length > 0 && !subjects.some(s => s.id === pfSubjectId)) {
      setPfSubjectId(subjects[0].id);
    }
  }, [subjects, pfSubjectId]);

  // ── Persist User-Scoped Local Cache ─────────────────────────────
  useEffect(() => {
    if (!isMounted) return;
    try {
      const payload = {
        subjects,
        cards,
        logs,
        stats,
        cachedAt: lastSyncCursor || new Date().toISOString()
      };
      // Only cache isPro in local-dev sandbox; cloud mode ALWAYS reads authoritative isPro from DB
      if (!isCloudMode) {
        payload.isPro = isPro;
      }
      localStorage.setItem(cacheStorageKey, JSON.stringify(payload));
    } catch (e) {
      console.warn('StackRecall: failed to write local cache', e);
    }
  }, [subjects, cards, logs, stats, isPro, isMounted, isCloudMode, cacheStorageKey, lastSyncCursor]);

  // ── Sign Out & Clear Device Cache (Shared-Device Privacy) ───────
  const handleCleanSignOut = async () => {
    try {
      localStorage.removeItem(cacheStorageKey);
    } catch (_) {}
    if (onSignOut) {
      await onSignOut({ redirectUrl: '/' });
    }
  };

  // ── Permanent Account Deletion (App Store / Play Store Ready) ───
  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      alert('Please type DELETE to permanently erase your account and all data.');
      return;
    }
    try {
      setIsDeletingAccount(true);
      const res = await apiDeleteAccount();
      if (!res.ok) {
        throw new Error(res.error || 'Could not delete account.');
      }
      try {
        localStorage.removeItem(cacheStorageKey);
      } catch (_) {}
      setShowAccountModal(false);
      if (onSignOut) {
        await onSignOut({ redirectUrl: '/' });
      }
    } catch (err) {
      alert('Account deletion failed: ' + err.message);
    } finally {
      setIsDeletingAccount(false);
    }
  };

  // ── Theme Switcher ──────────────────────────────────────────────
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (e) {}
  };

  // ── Toast Helper ────────────────────────────────────────────────
  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  // ── Logger Audit Trail ──────────────────────────────────────────
  const recordLog = (type, subjectId, title, details, badge = '📝 Log') => {
    const subj = subjects.find(s => s.id === subjectId);
    const newLog = {
      id: makeClientId('log'),
      timestamp: Date.now(),
      type,
      subjectId: subjectId || 'general',
      subjectName: subj ? subj.name : 'General',
      title,
      details,
      badge
    };
    setLogs(prev => [newLog, ...prev]);
    if (isCloudMode) {
      apiCreateLog(newLog).then(res => {
        if (!res.ok) console.warn('[StackRecall] Failed to persist log:', res.error);
      }).catch(() => {});
    }
  };

  // ── Checkpoint 6: Spaced-Decay Retention (Kukushkin Formula) ────
  const calculateRetention = (card) => {
    if (!card) return 0;
    const now = Date.now();
    const lastRev = Number(card.lastReviewedAt) || (now - DAY_MS);
    const nextRev = Number(card.nextReviewAt) || (now + DAY_MS);
    const elapsed = Math.max(0, now - lastRev);
    const interval = Math.max(DAY_MS, nextRev - lastRev);
    const ret = Math.exp(-1.2 * (elapsed / interval));
    return isNaN(ret) ? 0.5 : Math.max(0, Math.min(1, ret));
  };

  const getRetentionColor = (pct) => {
    if (pct >= 0.7) return 'var(--emerald)';
    if (pct >= 0.3) return 'var(--amber)';
    return 'var(--red)';
  };

  // ── Filtered & Due Cards ────────────────────────────────────────
  const now = isMounted ? Date.now() : 1734700000000;
  const dueCards = cards.filter(c => c.nextReviewAt <= now);
  const pinnedCards = cards.filter(c => c.isPinned);
  const filteredCards = selectedSubjectId === 'all'
    ? cards
    : cards.filter(c => c.subjectId === selectedSubjectId);

  const activeSubject = subjects.find(s => s.id === selectedSubjectId);

  // ── Checkpoint 4: Sprint Timer & Auto Gap Pauses ────────────────
  useEffect(() => {
    let interval = null;
    if (currentView === 'sprint' && isSprintRunning && sprintTimeRemaining > 0 && !gapActive) {
      interval = setInterval(() => {
        setSprintTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            playChime();
            handleFinishSprint();
            return 0;
          }
          return prev - 1;
        });

        setSprintElapsedSeconds(prev => {
          const next = prev + 1;
          // Checkpoint 4: Auto-trigger 15s Hippocampal Gap Pause every 450s (~7.5 min)
          if (gapPausesEnabled && next > 0 && next % 450 === 0) {
            triggerManualGapPause();
          }
          return next;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [currentView, isSprintRunning, sprintTimeRemaining, gapActive, gapPausesEnabled]);

  // ── Checkpoint 4: Hippocampal Gap Pause Countdown ───────────────
  useEffect(() => {
    if (!gapActive) return;
    const gapInterval = setInterval(() => {
      setGapSecondsRemaining(prev => {
        if (prev <= 1) {
          clearInterval(gapInterval);
          setGapActive(false);
          playChime();
          recordLog('GAP_PAUSE', pfSubjectId, 'Hippocampal Replay Micro-Pause Completed', '15s quiet neuro-replay at 20-30x speed.', '🧠 Replay');
          showToast('🧠 Hippocampal replay complete — Flow auto-resumed.');
          return 15;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(gapInterval);
  }, [gapActive, pfSubjectId]);

  // ── Checkpoint 8: Diffuse Mode Timer ────────────────────────────
  useEffect(() => {
    let interval = null;
    if (currentView === 'diffuse' && diffuseTimeRemaining > 0) {
      interval = setInterval(() => {
        setDiffuseTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(interval);
            playChime();
            setCurrentView('command-deck');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [currentView, diffuseTimeRemaining]);

  // ── Checkpoint 1: 80/20 Pareto Pinning Logic (Max 3) ────────────
  const togglePin = (cardId, e) => {
    e?.stopPropagation?.();
    const target = cards.find(c => c.id === cardId);
    if (!target) return;

    if (!target.isPinned) {
      const currentPinnedCount = cards.filter(c => c.isPinned).length;
      if (currentPinnedCount >= 3) {
        showToast('⚠️ Pareto 80/20 Rule: Maximum 3 Core Priorities allowed at a time.');
        return;
      }
    }

    setCards(prev => prev.map(c => c.id === cardId ? { ...c, isPinned: !c.isPinned } : c));
    showToast(!target.isPinned ? '⭐ Pinned to 80/20 High-Yield Priorities' : 'Unpinned from priorities');
  };

  // ── Checkpoint 7: Pre-Sprint Gatekeeper Check ───────────────────
  const initiateSprintFlow = (prefillSubjectId = null) => {
    // If cards are decaying and due for review, prompt Daily Recall Gate
    if (dueCards.length > 0) {
      setPendingSprintSubjectId(prefillSubjectId);
      setShowDailyGateModal(true);
    } else {
      startPreflight(prefillSubjectId);
    }
  };

  const startPreflight = (prefillSubjectId = null, prefillTarget = '') => {
    setShowDailyGateModal(false);
    setPfStep(1);
    setPfTarget(prefillTarget || '');
    if (prefillSubjectId && prefillSubjectId !== 'all') {
      setPfSubjectId(prefillSubjectId);
    } else if (selectedSubjectId !== 'all') {
      setPfSubjectId(selectedSubjectId);
    }
    setPfPhoneLocked(false);
    setPfWorryDump('');
    setPfRegretDump('');
    setShredAnimation(false);
    setCurrentView('preflight');
  };

  const handleLaunchSprint = () => {
    if (!pfTarget.trim()) {
      alert('Please enter your single target concept for this sprint.');
      return;
    }
    if (!pfPhoneLocked) {
      alert('Dr. Sahar Yousef Protocol: Please confirm your phone is out of sight to protect your fluid intelligence.');
      return;
    }

    const secs = pfDuration * 60;
    setSprintDurationSeconds(secs);
    setSprintTimeRemaining(secs);
    setSprintElapsedSeconds(0);
    setIsSprintRunning(true);
    setSprintCue('');
    setGapActive(false);

    recordLog('SPRINT_START', pfSubjectId, `Started ${pfDuration}m Sprint`, `Target: ${pfTarget}`, '⚡ Sprint');
    setCurrentView('sprint');
  };

  const triggerManualGapPause = () => {
    if (gapActive) return;
    setGapSecondsRemaining(15);
    setGapActive(true);
    playChime();
  };

  const handleFinishSprint = () => {
    setIsSprintRunning(false);
    const completedMinutes = Math.max(1, Math.round((sprintDurationSeconds - sprintTimeRemaining) / 60));
    setStats(prev => {
      const nextStats = {
        ...prev,
        totalSprintMinutes: prev.totalSprintMinutes + completedMinutes
      };
      if (isCloudMode) {
        apiSaveStats(nextStats).then(res => {
          if (!res.ok) showToast('⚠️ Could not sync sprint stats: ' + res.error);
        }).catch(() => {});
      }
      return nextStats;
    });

    recordLog('SPRINT_FINISH', pfSubjectId, `Completed Sprint (${completedMinutes}m)`, `Target: ${pfTarget}`, '🏆 Done');

    // Proceed to Closed-Book Feynman Blurt
    setBlurtFeynman('');
    setBlurtSelfTest('');
    // Pre-populate anchor if user recorded an anchor scratchpad word during sprint
    setBlurtAnchor(sprintCue ? `Anchor word: ${sprintCue}` : '');
    setCurrentView('blurt');
  };

  // ── Checkpoint 5: Push to Knowledge Stack (Closed-Book Capture) ─
  const handlePushToStack = () => {
    if (!blurtFeynman.trim()) {
      alert('Please write your Feynman synthesis (explain simply in <350 chars).');
      return;
    }
    if (blurtFeynman.length > 350) {
      alert(`Feynman synthesis is capped at 350 characters. Current length: ${blurtFeynman.length}. Please be more concise.`);
      return;
    }
    if (!blurtSelfTest.trim()) {
      alert('A future self-test question is required for tomorrow\'s active recall.');
      return;
    }
    if (!blurtAnchor.trim()) {
      alert('An anchor connection is required to wire this concept to existing knowledge.');
      return;
    }

    if (!isPro && cards.length >= 15) {
      showToast('⚠️ Free tier is limited to 15 concepts in the permanent stack. Upgrade to Pro for unlimited memory.');
      setShowProModal(true);
      return;
    }

    const targetSubj = subjects.find(s => s.id === pfSubjectId);
    const newCard = {
      id: makeClientId('card'),
      concept: pfTarget.trim(),
      subjectId: pfSubjectId,
      subjectName: targetSubj ? targetSubj.name : 'General',
      feynman: blurtFeynman.trim(),
      selfTest: blurtSelfTest.trim(),
      anchor: blurtAnchor.trim(),
      createdAt: Date.now(),
      lastReviewedAt: Date.now(),
      nextReviewAt: Date.now() + DAY_MS * 1, // Stage 1 -> review in 1 day
      stage: 0,
      reviewHistory: [],
      isPinned: false
    };

    const prevStatsSnapshot = stats;
    setCards(prev => [newCard, ...prev]);
    setStats(prev => {
      const nextStats = {
        ...prev,
        totalStacked: prev.totalStacked + 1,
        lastStudyDate: new Date().toDateString()
      };
      if (isCloudMode) {
        apiSaveStats(nextStats).then(res => {
          if (!res.ok) console.warn('[StackRecall] Failed to persist stats:', res.error);
        }).catch(() => {});
      }
      return nextStats;
    });

    recordLog('BLURT_STACK', pfSubjectId, 'Pushed to Knowledge Stack', `${newCard.concept} (${newCard.feynman.length} chars)`, '◆ Stack');
    playStackSound();
    showToast(`"${newCard.concept}" Stacked into Stage 1!`);

    if (isCloudMode) {
      apiCreateCard(newCard).then(res => {
        if (!res.ok) {
          setCards(prev => prev.filter(c => c.id !== newCard.id));
          setStats(prevStatsSnapshot);
          if (res.code === 'FREE_LIMIT_EXCEEDED' || res.data?.error === 'FREE_LIMIT_EXCEEDED') {
            showToast('⚠️ ' + (res.error || 'Free tier limit reached'));
            setShowProModal(true);
          } else {
            showToast('⚠️ Could not save card to cloud: ' + (res.error || 'Server error'));
          }
          return;
        }
        if (res.data?.card) {
          setCards(prev => prev.map(c => c.id === newCard.id ? res.data.card : c));
        }
      }).catch(() => {});
    }

    // Checkpoint 8: Mandatory 5-Minute Diffuse Mode Recovery
    setDiffuseTimeRemaining(300);
    setCurrentView('diffuse');
  };

  // ── Checkpoint 7: Active Recall Card Trigger & Grading ──────────
  const openActiveRecallCard = (card, e) => {
    e?.stopPropagation?.();
    setActiveRecallCard(card);
    setActiveRecallFlipped(false);
    setActiveRecallAnswer('');
  };

  const handleGradeActiveRecall = (rating) => {
    if (!activeRecallCard) return;

    let newStage = activeRecallCard.stage;
    let nextIntervalDays = 1;

    if (rating === 'hard') {
      newStage = 0;
      nextIntervalDays = 1;
    } else if (rating === 'good') {
      newStage = Math.min(activeRecallCard.stage + 1, 3);
      nextIntervalDays = INTERVALS_DAYS[newStage] || 21;
    } else if (rating === 'easy') {
      newStage = Math.min(activeRecallCard.stage + 2, 3);
      nextIntervalDays = INTERVALS_DAYS[newStage] || 21;
    }

    const updatedCard = {
      ...activeRecallCard,
      stage: newStage,
      lastReviewedAt: Date.now(),
      nextReviewAt: Date.now() + nextIntervalDays * DAY_MS,
      reviewHistory: [
        ...(activeRecallCard.reviewHistory || []),
        { date: Date.now(), rating }
      ]
    };

    const previousCard = activeRecallCard;
    setCards(prev => prev.map(c => c.id === activeRecallCard.id ? updatedCard : c));
    if (isCloudMode) {
      apiUpdateCard(activeRecallCard.id, updatedCard).then(res => {
        if (!res.ok) {
          setCards(prev => prev.map(c => c.id === previousCard.id ? previousCard : c));
          showToast('⚠️ Failed to sync recall grade: ' + (res.error || 'Server error'));
        }
      }).catch(() => {});
    }
    recordLog('RECALL_GRADE', activeRecallCard.subjectId, `Graded Recall: ${activeRecallCard.concept}`, `Result: ${rating.toUpperCase()} • Moved to ${STAGE_LABELS[newStage]}`, '⚡ Recall');
    playStackSound();
    showToast(`Graded "${rating.toUpperCase()}"! Retention refilled to 100%.`);
    setActiveRecallCard(null);
  };

  // ── Full Recall Queue Drill ─────────────────────────────────────
  const startRecallCheck = (subjectId = null) => {
    setShowDailyGateModal(false);
    let queue = cards.filter(c => c.nextReviewAt <= Date.now());
    if (subjectId && subjectId !== 'all') {
      queue = queue.filter(c => c.subjectId === subjectId);
    }
    // If no cards are overdue, practice mode engages all cards sorted by lowest retention
    if (queue.length === 0) {
      if (subjectId && subjectId !== 'all') {
        queue = cards.filter(c => c.subjectId === subjectId);
      } else {
        queue = [...cards].sort((a, b) => calculateRetention(a) - calculateRetention(b));
      }
    }
    if (queue.length === 0) {
      alert('No cards in your stack yet! Complete a sprint to create your first concept card.');
      return;
    }
    setRecallQueue(queue);
    setRecallIndex(0);
    setRecallFlipped(false);
    setRecallUserAnswer('');
    setCurrentView('recall');
  };

  const handleQueueRecallRate = (rating) => {
    const card = recallQueue[recallIndex];
    if (!card) return;

    let newStage = card.stage;
    let nextIntervalDays = 1;

    if (rating === 'hard') {
      newStage = 0;
      nextIntervalDays = 1;
    } else if (rating === 'good') {
      newStage = Math.min(card.stage + 1, 3);
      nextIntervalDays = INTERVALS_DAYS[newStage] || 21;
    } else if (rating === 'easy') {
      newStage = Math.min(card.stage + 2, 3);
      nextIntervalDays = INTERVALS_DAYS[newStage] || 21;
    }

    const updatedCard = {
      ...card,
      stage: newStage,
      lastReviewedAt: Date.now(),
      nextReviewAt: Date.now() + nextIntervalDays * DAY_MS,
      reviewHistory: [
        ...(card.reviewHistory || []),
        { date: Date.now(), rating }
      ]
    };

    const previousCard = card;
    setCards(prev => prev.map(c => c.id === card.id ? updatedCard : c));
    if (isCloudMode) {
      apiUpdateCard(card.id, updatedCard).then(res => {
        if (!res.ok) {
          setCards(prev => prev.map(c => c.id === previousCard.id ? previousCard : c));
          showToast('⚠️ Failed to sync recall grade: ' + (res.error || 'Server error'));
        }
      }).catch(() => {});
    }
    recordLog('RECALL_GRADE', card.subjectId, `Graded Recall: ${card.concept}`, `Result: ${rating.toUpperCase()} • Moved to ${STAGE_LABELS[newStage]}`, '⚡ Recall');

    if (recallIndex + 1 < recallQueue.length) {
      setRecallIndex(prev => prev + 1);
      setRecallFlipped(false);
      setRecallUserAnswer('');
    } else {
      playChime();
      showToast('🎉 Recall sprint completed! All decaying synapses reconsolidated.');
      setCurrentView('command-deck');
    }
  };

  // ── Card Management ─────────────────────────────────────────────
  const deleteCard = (cardId, e) => {
    e?.stopPropagation?.();
    if (confirm('Delete this concept from your Knowledge Stack?')) {
      const prevCards = cards;
      const c = cards.find(item => item.id === cardId);
      setCards(prev => prev.filter(item => item.id !== cardId));
      if (c) recordLog('CARD_DELETE', c.subjectId, `Deleted Concept: ${c.concept}`, '', '🗑️ Delete');
      showToast('Card deleted.');
      if (activeRecallCard?.id === cardId) setActiveRecallCard(null);
      if (isCloudMode) {
        apiDeleteCard(cardId).then(res => {
          if (!res.ok) {
            setCards(prevCards);
            showToast('⚠️ Could not delete card from cloud: ' + (res.error || 'Server error'));
          }
        }).catch(() => {});
      }
    }
  };

  // ── Subject Management ──────────────────────────────────────────
  const openNewSubjectModal = () => {
    setEditingSubject(null);
    setSubjFormName('');
    setSubjFormIcon('📁');
    setSubjFormColor('#6366F1');
    setSubjFormDesc('');
    setShowSubjectModal(true);
  };

  const openEditSubjectModal = (subj) => {
    setEditingSubject(subj);
    setSubjFormName(subj.name);
    setSubjFormIcon(subj.icon);
    setSubjFormColor(subj.color);
    setSubjFormDesc(subj.desc || '');
    setShowSubjectModal(true);
  };

  const handleSaveSubject = () => {
    if (!subjFormName.trim()) {
      alert('Subject name is required.');
      return;
    }
    if (editingSubject) {
      const updatedSubj = {
        name: subjFormName.trim(),
        icon: subjFormIcon || '📁',
        color: subjFormColor || '#6366F1',
        desc: subjFormDesc.trim()
      };
      const prevSubjects = subjects;
      const prevCards = cards;
      setSubjects(prev => prev.map(s => s.id === editingSubject.id ? { ...s, ...updatedSubj } : s));
      setCards(prev => prev.map(c => c.subjectId === editingSubject.id ? { ...c, subjectName: subjFormName.trim() } : c));
      recordLog('SUBJECT_EDIT', editingSubject.id, `Updated Subject: ${subjFormName}`, subjFormDesc, '📁 Subject');
      showToast(`Subject "${subjFormName}" updated.`);
      if (isCloudMode) {
        apiUpdateSubject(editingSubject.id, updatedSubj).then(res => {
          if (!res.ok) {
            setSubjects(prevSubjects);
            setCards(prevCards);
            showToast('⚠️ Could not update subject: ' + (res.error || 'Server error'));
          }
        }).catch(() => {});
      }
    } else {
      if (!isPro && subjects.length >= 3) {
        showToast('⚠️ Free tier is limited to 3 subjects. Upgrade to Pro for unlimited workspaces.');
        setShowProModal(true);
        return;
      }
      const newSubj = {
        id: makeClientId('subj'),
        name: subjFormName.trim(),
        icon: subjFormIcon || '📁',
        color: subjFormColor || '#6366F1',
        desc: subjFormDesc.trim(),
        createdAt: Date.now()
      };
      setSubjects(prev => [...prev, newSubj]);
      recordLog('SUBJECT_CREATE', newSubj.id, `Created Subject Folder: ${newSubj.name}`, newSubj.desc, '📁 Subject');
      showToast(`New Subject "${newSubj.name}" created!`);
      if (isCloudMode) {
        apiCreateSubject(newSubj).then(res => {
          if (!res.ok) {
            setSubjects(prev => prev.filter(s => s.id !== newSubj.id));
            if (res.code === 'FREE_LIMIT_EXCEEDED' || res.data?.error === 'FREE_LIMIT_EXCEEDED') {
              showToast('⚠️ ' + (res.error || 'Free tier limit reached'));
              setShowProModal(true);
            } else {
              showToast('⚠️ Could not create subject: ' + (res.error || 'Server error'));
            }
            return;
          }
          if (res.data?.subject) {
            setSubjects(prev => prev.map(s => s.id === newSubj.id ? res.data.subject : s));
          }
        }).catch(() => {});
      }
    }
    setShowSubjectModal(false);
  };

  const handleDeleteSubject = (subjId) => {
    if (confirm('Delete this subject folder? All concept cards inside this subject will also be deleted.')) {
      const prevSubjects = subjects;
      const prevCards = cards;
      setSubjects(prev => prev.filter(s => s.id !== subjId));
      setCards(prev => prev.filter(c => c.subjectId !== subjId));
      if (selectedSubjectId === subjId) setSelectedSubjectId('all');
      if (isCloudMode) {
        apiDeleteSubject(subjId).then(res => {
          if (!res.ok) {
            setSubjects(prevSubjects);
            setCards(prevCards);
            showToast('⚠️ Could not delete subject: ' + (res.error || 'Server error'));
          }
        }).catch(() => {});
      }
      showToast('Subject folder deleted.');
      setShowSubjectModal(false);
    }
  };

  // ── JSON Export / Import ────────────────────────────────────────
  const exportAllData = () => {
    const data = {
      version: '2.0-pro-learning-science',
      exportedAt: new Date().toISOString(),
      subjects,
      cards,
      logs,
      stats,
      isPro
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stackrecall_pro_export_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON Backup exported.');
  };

  const exportLogsCSV = () => {
    const headers = ['Timestamp', 'Date', 'Type', 'Subject', 'Title', 'Details'];
    const rows = logs.map(l => [
      l.timestamp,
      `"${new Date(l.timestamp).toLocaleString()}"`,
      `"${l.type}"`,
      `"${l.subjectName}"`,
      `"${(l.title || '').replace(/"/g, '""')}"`,
      `"${(l.details || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stackrecall_activity_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Activity logs exported as CSV.');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = JSON.parse(evt.target.result);
        if (!isCloudMode) {
          if (Array.isArray(data.cards)) setCards(data.cards);
          if (Array.isArray(data.subjects)) setSubjects(data.subjects);
          if (Array.isArray(data.logs)) setLogs(data.logs);
          if (data.stats) setStats(data.stats);
          showToast('Data imported successfully!');
          return;
        }

        // Cloud mode: assign fresh unique IDs per account so imports never collide across users
        const subjIdMap = new Map();
        const importedSubjects = Array.isArray(data.subjects) ? data.subjects : [];
        for (const s of importedSubjects) {
          const freshId = makeClientId('subj');
          subjIdMap.set(s.id, freshId);
          const created = await apiCreateSubject({ ...s, id: freshId });
          if (!created.ok && created.code === 'FREE_LIMIT_EXCEEDED') {
            showToast('⚠️ ' + created.error);
            setShowProModal(true);
            break;
          }
        }

        const importedCards = Array.isArray(data.cards) ? data.cards : [];
        if (importedCards.length > 0) {
          const mappedCards = importedCards.map(c => ({
            ...c,
            id: makeClientId('card'),
            subjectId: subjIdMap.get(c.subjectId) || subjects[0]?.id || 'general'
          }));
          const batchRes = await apiBatchSaveCards(mappedCards);
          if (!batchRes.ok) {
            showToast('⚠️ Import limit or error: ' + (batchRes.error || 'Failed to save cards'));
            if (batchRes.code === 'FREE_LIMIT_EXCEEDED') setShowProModal(true);
          }
        }

        await runCloudSync();
        showToast('Backup imported to your private cloud stack!');
      } catch (err) {
        alert('Invalid JSON file format.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  // ── Real Razorpay Checkout & Pro Activation ──────────────────────
  const handleRazorpayCheckout = async (plan = 'pro_lifetime') => {
    try {
      setIsPaymentProcessing(true);
      showToast('Initiating secure Razorpay checkout...');

      const orderRes = await apiCreateRazorpayOrder(plan);
      if (!orderRes.ok) {
        if (orderRes.status === 401) {
          showToast('⚠️ Please sign in first to upgrade to Pro.');
          return;
        }
        throw new Error(orderRes.error || 'Failed to initialize payment');
      }

      const { orderId, amount, currency, keyId, isSimulated, prefill } = orderRes.data;

      // Handle Simulated/Dev Mode
      if (isSimulated) {
        const confirmSim = confirm(
          `[Razorpay Dev Mode]\nSimulate successful payment for ${plan === 'pro_annual' ? '₹499 Annual Plan' : '₹999 Lifetime Access'}?\n\n(Click OK to verify and activate Pro immediately).`
        );
        if (confirmSim) {
          const verifyRes = await apiVerifyPayment({
            razorpay_order_id: orderId,
            razorpay_payment_id: `pay_sim_${Date.now()}`,
            razorpay_signature: 'simulated_dev_signature',
            plan
          });
          if (verifyRes.ok) {
            setIsPro(true);
            recordLog('PRO_ACTIVATED', 'general', '👑 Upgraded to StackRecall Pro', `Activated ${plan} via Razorpay.`, '👑 Pro');
            showToast('👑 Welcome to StackRecall Pro! Unlimited power activated.');
            setShowProModal(false);
          } else {
            alert('Verification notice: ' + (verifyRes.error || 'Failed'));
          }
        }
        return;
      }

      // Live Razorpay Checkout
      const scriptReady = await loadRazorpayScript();
      if (!scriptReady || !window.Razorpay) {
        throw new Error('Could not load Razorpay checkout script. Please check your internet connection.');
      }

      const options = {
        key: keyId,
        amount,
        currency,
        name: 'StackRecall Pro',
        description: plan === 'pro_annual' ? 'Annual Membership' : 'Lifetime Founder Pass',
        image: '/favicon.svg',
        order_id: orderId,
        handler: async function (response) {
          showToast('Verifying payment signature with server...');
          const verifyRes = await apiVerifyPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            plan
          });

          if (verifyRes.ok) {
            setIsPro(true);
            recordLog('PRO_ACTIVATED', 'general', '👑 Upgraded to StackRecall Pro', `Verified payment ${response.razorpay_payment_id}`, '👑 Pro');
            showToast('👑 Payment Successful! Welcome to StackRecall Pro.');
            setShowProModal(false);
          } else {
            alert('Payment verification failed: ' + (verifyRes.error || 'Unknown error'));
          }
        },
        prefill: {
          name: prefill?.name || '',
          email: prefill?.email || ''
        },
        theme: {
          color: '#6366F1'
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        alert('Payment failed: ' + (resp.error?.description || 'Payment rejected'));
      });
      rzp.open();
    } catch (err) {
      console.error('Checkout error:', err);
      showToast('⚠️ Checkout notice: ' + err.message);
    } finally {
      setIsPaymentProcessing(false);
    }
  };

  // ── Checkpoint 8: Dev Bar Mechanics Simulator ───────────────────
  const simulateTimeDecay24h = () => {
    setCards(prev => prev.map(c => ({
      ...c,
      lastReviewedAt: c.lastReviewedAt - DAY_MS,
      nextReviewAt: c.nextReviewAt - DAY_MS
    })));
    recordLog('DEV_SIMULATION', 'general', 'Simulated +24h Memory Decay', 'Advanced all cards by 24h to test spaced retrieval decay curve.', '🧪 Dev');
    showToast('⏳ Advanced time by +24h! Memories decayed & due cards surfaced.');
  };

  const resetDemoCards = () => {
    if (isCloudMode) {
      showToast('Demo reset is disabled for live cloud accounts.');
      return;
    }
    setCards(INITIAL_CARDS);
    showToast('🔄 Demo cards reset with test decay intervals.');
  };

  // ── Checkpoint 8: Global Keyboard Shortcuts ─────────────────────
  useEffect(() => {
    const handleKey = (e) => {
      // Ignore if user is actively typing in an input/textarea (except Cmd+Enter)
      const isInput = ['INPUT', 'TEXTAREA'].includes(e.target.tagName);

      // Cmd+Enter or Ctrl+Enter global triggers
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        if (currentView === 'preflight') {
          if (pfStep === 1 && pfTarget.trim()) setPfStep(2);
          else if (pfStep === 2 && pfPhoneLocked) setPfStep(3);
          else if (pfStep === 3) handleLaunchSprint();
        } else if (currentView === 'blurt') {
          handlePushToStack();
        } else if (currentView === 'recall' && !recallFlipped) {
          setRecallFlipped(true);
        } else if (activeRecallCard && !activeRecallFlipped) {
          setActiveRecallFlipped(true);
        }
        return;
      }

      // Space to Pause / Resume sprint timer
      if (e.key === ' ' && currentView === 'sprint' && !isInput) {
        e.preventDefault();
        setIsSprintRunning(prev => !prev);
        return;
      }

      // Escape to cancel or close
      if (e.key === 'Escape') {
        if (activeRecallCard) {
          setActiveRecallCard(null);
        } else if (showDailyGateModal) {
          setShowDailyGateModal(false);
        } else if (showSubjectModal) {
          setShowSubjectModal(false);
        } else if (showLogModal) {
          setShowLogModal(false);
        } else if (showProModal) {
          setShowProModal(false);
        } else if (currentView === 'recall' || currentView === 'preflight') {
          setCurrentView('command-deck');
        }
        return;
      }

      // Number keys 1, 2, 3 for Recall grading
      if (currentView === 'recall' && recallFlipped && !isInput) {
        if (e.key === '1') handleQueueRecallRate('hard');
        if (e.key === '2') handleQueueRecallRate('good');
        if (e.key === '3') handleQueueRecallRate('easy');
      }

      if (activeRecallCard && activeRecallFlipped && !isInput) {
        if (e.key === '1') handleGradeActiveRecall('hard');
        if (e.key === '2') handleGradeActiveRecall('good');
        if (e.key === '3') handleGradeActiveRecall('easy');
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    currentView,
    pfStep,
    pfTarget,
    pfPhoneLocked,
    blurtFeynman,
    blurtSelfTest,
    blurtAnchor,
    recallFlipped,
    activeRecallCard,
    activeRecallFlipped,
    showDailyGateModal,
    showSubjectModal,
    showLogModal,
    showProModal
  ]);

  // Filtered Logs
  const displayLogs = logs.filter(l => {
    if (logFilterSubject !== 'all' && l.subjectId !== logFilterSubject) return false;
    if (logFilterType !== 'all' && l.type !== logFilterType) return false;
    return true;
  });

  const activeSubjCards = cards.filter(c => c.subjectId === selectedSubjectId);
  const activeSubjDue = activeSubjCards.filter(c => c.nextReviewAt <= now).length;
  const avgRetention = activeSubjCards.length > 0
    ? Math.round((activeSubjCards.reduce((acc, c) => acc + calculateRetention(c), 0) / activeSubjCards.length) * 100)
    : 100;

  // ── SSR Hydration Placeholder ───────────────────────────────────
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-lg font-semibold animate-pulse">
          <NeuralStackLogo className="w-8 h-8" />
          <span>Loading StackRecall Pro...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200 antialiased font-sans selection:bg-indigo-500/30 selection:text-indigo-300" data-theme={theme}>
      
      {/* ═══════════════ APP HEADER ═══════════════ */}
      <header
        className={`sticky top-0 z-40 border-b border-subtle bg-elevated/85 backdrop-blur-md px-3 sm:px-6 py-2.5 sm:py-3 transition-transform duration-300 ${
          currentView === 'sprint' || currentView === 'diffuse' ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
          
          {/* Logo & Branding */}
          <div
            className="flex items-center gap-2.5 cursor-pointer select-none group flex-shrink-0"
            onClick={() => setCurrentView('command-deck')}
          >
            <NeuralStackLogo className="w-7 h-7 sm:w-8 sm:h-8" />
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-base sm:text-lg tracking-tight">StackRecall</span>
                <Badge variant="pro" className="text-[10px] px-1.5 py-0 font-bold bg-indigo-500/20 text-indigo-400 border-indigo-500/40">PRO</Badge>
              </div>
              <span className="text-[9px] font-semibold text-text-ter hidden sm:inline -mt-0.5 tracking-wider uppercase">Neuroscience OS</span>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar py-0.5">
            <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full bg-surface border border-subtle text-xs flex-shrink-0" title="Daily study streak">
              <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500/20" />
              <span className="font-bold text-foreground">{stats.dailyStreak}</span>
              <span className="text-text-ter hidden sm:inline">streak</span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full bg-surface border border-subtle text-xs flex-shrink-0" title="Total concepts stored in permanent stack">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span className="font-bold text-foreground">{cards.length}</span>
              <span className="text-text-ter hidden sm:inline">stacked</span>
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full bg-surface border border-subtle text-xs flex-shrink-0 hidden md:flex" title="Total focused sprint minutes">
              <Clock className="w-3.5 h-3.5 text-emerald-400" />
              <span className="font-bold text-foreground">{stats.totalSprintMinutes}m</span>
              <span className="text-text-ter">focus</span>
            </div>
          </div>

          {/* Header Action Controls */}
          <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
            {/* Quick Recall Drill Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => startRecallCheck('all')}
              className="relative hidden sm:inline-flex border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10 hover:text-indigo-300 font-semibold text-xs gap-1.5"
              title="Test Active Recall"
            >
              <Zap className="w-3.5 h-3.5 fill-indigo-400" />
              <span>Recall</span>
              {dueCards.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping absolute -top-0.5 -right-0.5" />
              )}
            </Button>

            {/* Theme Toggle Button */}
            <Button
              variant="secondary"
              size="sm"
              onClick={toggleTheme}
              id="btn-theme-toggle"
              className="text-xs px-2 sm:px-3 gap-1.5"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="hidden md:inline">Dark</span>
                </>
              )}
            </Button>

            {/* Logs Audit Trail */}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowLogModal(true)}
              className="text-xs px-2 sm:px-3 gap-1.5 hidden xs:inline-flex"
              title="View activity audit trail"
            >
              <FileText className="w-3.5 h-3.5 text-text-sub" />
              <span className="hidden md:inline">Logs</span>
              <span className="text-text-ter text-[10px]">({logs.length})</span>
            </Button>

            {/* Help & Science Center */}
            <Link href="/help">
              <Button
                variant="secondary"
                size="sm"
                className="text-xs px-2 sm:px-3 gap-1.5 hidden sm:inline-flex"
                title="Neuroscience Guide & Help Center"
              >
                <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden md:inline">Help</span>
              </Button>
            </Link>

            {/* Pro Upgrade / Badge */}
            {!isPro ? (
              <Button
                variant="pro"
                size="sm"
                onClick={() => setShowProModal(true)}
                className="text-xs px-2.5 sm:px-3.5 gap-1.5"
                title="Unlock StackRecall Pro"
              >
                <Crown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Go Pro</span>
              </Button>
            ) : (
              <Button
                variant="pro"
                size="sm"
                onClick={() => setShowProModal(true)}
                className="text-xs px-2.5 sm:px-3.5 gap-1.5"
                title="StackRecall Pro Member"
              >
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Pro</span>
              </Button>
            )}

            {/* Clerk Multi-User Authentication Controls */}
            <AuthControls
              isCloudSynced={isCloudSynced}
              isSyncing={isSyncing}
              syncError={syncError}
              onRetrySync={() => runCloudSync()}
              onOpenAccount={isCloudMode ? () => { setDeleteConfirmText(''); setShowAccountModal(true); } : null}
            />

            {/* Export JSON Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={exportAllData}
              title="Export Knowledge Stack as JSON"
              className="w-8 h-8 sm:w-9 sm:h-9 text-text-sub hover:text-foreground"
            >
              <Upload className="w-4 h-4" />
            </Button>

            {/* Import JSON Input */}
            <label
              className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg hover:bg-hover text-text-sub hover:text-foreground cursor-pointer transition-colors"
              title="Import Knowledge Stack JSON"
            >
              <Download className="w-4 h-4" />
              <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
            </label>
          </div>
        </div>
      </header>

      {/* ═══════════════ MAIN VIEWPORT CONTAINER ═══════════════ */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8">

        {/* Cloud Sync Error or Local Dev Mode Notice */}
        {isCloudMode && syncError && (
          <div className="mb-5 p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-red-300 shadow-sm animate-fade-in">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <span>
                <strong className="text-foreground">Sync Notice:</strong> {syncError}
              </span>
            </div>
            <Button variant="secondary" size="xs" onClick={() => runCloudSync()}>
              Retry Sync
            </Button>
          </div>
        )}

        {!isCloudMode && (
          <div className="mb-5 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-200 shadow-sm animate-fade-in">
            <div className="flex items-center gap-2.5">
              <Cloud className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>
                <strong className="text-foreground">Local Developer Sandbox:</strong> Add Clerk and Supabase keys to <code className="px-1 py-0.5 rounded bg-surface border border-subtle">.env.local</code> to activate private multi-user login and cloud storage.
              </span>
            </div>
          </div>
        )}

        {/* ── VIEW 1: COMMAND DECK ── */}
        {currentView === 'command-deck' && (
          <div className="space-y-6">

            {/* Subject Folders Tab Bar */}
            <div className="rounded-2xl border border-subtle bg-elevated/70 p-3 sm:p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm text-text-sub uppercase tracking-wider">
                  <Folder className="w-4 h-4 text-indigo-400" />
                  <span>Subject Workspaces</span>
                </div>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={openNewSubjectModal}
                  className="gap-1 border-dashed text-text-sub hover:text-foreground hover:border-indigo-500"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Folder</span>
                </Button>
              </div>

              {/* Horizontal Scrollable Tabs */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none">
                <button
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 flex-shrink-0 border ${
                    selectedSubjectId === 'all'
                      ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-500/20'
                      : 'bg-surface hover:bg-hover text-text-sub border-subtle'
                  }`}
                  onClick={() => setSelectedSubjectId('all')}
                >
                  <span>📁</span>
                  <span>All Subjects</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${selectedSubjectId === 'all' ? 'bg-white/20' : 'bg-hover text-text-ter'}`}>
                    {cards.length}
                  </span>
                </button>

                {subjects.map(subj => {
                  const count = cards.filter(c => c.subjectId === subj.id).length;
                  const isActive = selectedSubjectId === subj.id;
                  return (
                    <button
                      key={subj.id}
                      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 flex-shrink-0 border ${
                        isActive
                          ? 'border-current shadow-md'
                          : 'bg-surface hover:bg-hover text-text-sub border-subtle'
                      }`}
                      style={{
                        backgroundColor: isActive ? `${subj.color}22` : undefined,
                        borderColor: isActive ? subj.color : undefined,
                        color: isActive ? subj.color : undefined,
                      }}
                      onClick={() => setSelectedSubjectId(subj.id)}
                    >
                      <span>{subj.icon}</span>
                      <span>{subj.name}</span>
                      <span
                        className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold"
                        style={{
                          backgroundColor: isActive ? `${subj.color}33` : 'var(--bg-hover)',
                          color: isActive ? subj.color : 'var(--text-tertiary)',
                        }}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Subject Hero Card */}
            {selectedSubjectId !== 'all' && activeSubject && (
              <div className="rounded-2xl border border-subtle bg-elevated p-4 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center text-2xl sm:text-3xl flex-shrink-0 shadow-inner"
                    style={{ backgroundColor: `${activeSubject.color}15`, border: `1px solid ${activeSubject.color}30` }}
                  >
                    {activeSubject.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">{activeSubject.name}</h2>
                      <button
                        onClick={() => openEditSubjectModal(activeSubject)}
                        className="p-1 rounded-md text-text-ter hover:text-foreground hover:bg-hover transition-colors"
                        title="Edit Subject"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs sm:text-sm text-text-sub mt-1 max-w-xl line-clamp-2">{activeSubject.desc || 'Subject study stack.'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:gap-6 border-t md:border-t-0 md:border-l border-subtle pt-3 md:pt-0 md:pl-6">
                  <div className="text-center">
                    <div className="text-base sm:text-xl font-bold text-foreground">{activeSubjCards.length}</div>
                    <div className="text-[11px] text-text-ter font-medium uppercase tracking-wide">Concepts</div>
                  </div>
                  <div className="text-center">
                    <div
                      className="text-base sm:text-xl font-bold"
                      style={{ color: activeSubjDue > 0 ? 'var(--amber)' : 'var(--text-primary)' }}
                    >
                      {activeSubjDue}
                    </div>
                    <div className="text-[11px] text-text-ter font-medium uppercase tracking-wide">Due</div>
                  </div>
                  <div className="text-center">
                    <div
                      className="text-base sm:text-xl font-bold"
                      style={{ color: getRetentionColor(avgRetention / 100) }}
                    >
                      {avgRetention}%
                    </div>
                    <div className="text-[11px] text-text-ter font-medium uppercase tracking-wide">Retention</div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-2 ml-auto md:ml-2">
                    <Button
                      size="sm"
                      onClick={() => initiateSprintFlow(activeSubject.id)}
                      className="gap-1.5 font-semibold text-xs w-full sm:w-auto"
                      style={{ backgroundColor: activeSubject.color }}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Sprint</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => startRecallCheck(activeSubject.id)}
                      className="gap-1.5 text-xs w-full sm:w-auto"
                    >
                      <Zap className="w-3.5 h-3.5 text-amber-400" />
                      <span>Review</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Checkpoint 7: Daily Recall Gate Banner */}
            {cards.length > 0 && selectedSubjectId === 'all' && (
              <div
                onClick={() => startRecallCheck('all')}
                className={`w-full rounded-2xl border p-4 sm:p-5 transition-all duration-300 shadow-lg group text-left cursor-pointer flex items-center justify-between gap-3 ${
                  dueCards.length > 0
                    ? 'border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent hover:border-amber-500/70 shadow-amber-500/5'
                    : 'border-indigo-500/30 bg-gradient-to-r from-indigo-500/15 via-purple-500/10 to-transparent hover:border-indigo-500/60 shadow-indigo-500/5'
                }`}
              >
                <div className="flex items-center gap-3 sm:gap-4">
                  <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform ${
                    dueCards.length > 0 ? 'bg-amber-500/20 border border-amber-500/30' : 'bg-indigo-500/20 border border-indigo-500/30'
                  }`}>
                    <Zap className={`w-5 h-5 ${dueCards.length > 0 ? 'text-amber-400 fill-amber-400 animate-pulse' : 'text-indigo-400 fill-indigo-400'}`} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-foreground flex items-center gap-2">
                      <span>{dueCards.length > 0 ? `The Daily Active-Recall Gate: ${dueCards.length} Decaying Memories` : 'The Daily Active-Recall Gate'}</span>
                      {dueCards.length > 0 ? (
                        <Badge variant="destructive" className="text-[10px] py-0 px-1.5 animate-pulse">Action Required</Badge>
                      ) : (
                        <Badge variant="success" className="text-[10px] py-0 px-1.5">100% Consolidated</Badge>
                      )}
                    </h3>
                    <p className="text-xs sm:text-sm text-text-sub mt-0.5">
                      {dueCards.length > 0
                        ? 'Retrieval practice protocol: Retrieve overdue concepts before starting new sprints to prevent retroactive memory interference.'
                        : 'All concepts are currently fortified. Run a practice drill anytime to reinforce neural pathways.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0 text-indigo-400 group-hover:translate-x-1 transition-transform">
                  <span className="text-xs font-semibold hidden sm:inline">{dueCards.length > 0 ? 'Clear Gate' : 'Start Drill'}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            )}

            {/* ── CHECKPOINT 1: PRE-STUDY 80/20 PARETO HIGH-YIELD SHELF ── */}
            {pinnedCards.length > 0 && selectedSubjectId === 'all' && (
              <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-b from-amber-500/10 via-surface/40 to-surface/20 p-4 sm:p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <h3 className="text-sm sm:text-base font-bold text-foreground">
                      Core 20% High-Yield Priorities (Prashant Kirad Protocol)
                    </h3>
                    <Badge variant="outline" className="border-amber-500/40 text-amber-400 text-[10px] py-0">
                      {pinnedCards.length} / 3 Max Pinned
                    </Badge>
                  </div>
                  <span className="text-xs text-text-ter hidden md:inline">
                    Focus on the 20% of concepts that drive 80% of retention & outcomes
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {pinnedCards.map(card => {
                    const cardSubj = subjects.find(s => s.id === card.subjectId);
                    const retention = calculateRetention(card);
                    const retentionPct = Math.round(retention * 100);

                    return (
                      <div
                        key={card.id}
                        onClick={(e) => openActiveRecallCard(card, e)}
                        className="rounded-xl border border-amber-500/40 bg-surface/90 hover:bg-hover p-3.5 flex flex-col justify-between transition-all hover:shadow-md cursor-pointer group"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                              Core 20% Priority
                            </span>
                            <button
                              onClick={(e) => togglePin(card.id, e)}
                              className="text-amber-400 hover:text-amber-300 p-0.5"
                              title="Unpin 80/20 Priority"
                            >
                              <Star className="w-3.5 h-3.5 fill-amber-400" />
                            </button>
                          </div>
                          <h4 className="font-bold text-xs sm:text-sm text-foreground group-hover:text-amber-300 line-clamp-1">
                            {card.concept}
                          </h4>
                          <p className="text-[11px] text-text-sub line-clamp-2">
                            {card.selfTest}
                          </p>
                        </div>

                        <div className="pt-2.5 mt-2 border-t border-subtle/50 space-y-2">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-text-ter">{STAGE_LABELS[card.stage]}</span>
                            <span className="font-mono font-bold" style={{ color: getRetentionColor(retention) }}>
                              {retentionPct}%
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={(e) => {
                                e.stopPropagation();
                                openActiveRecallCard(card, e);
                              }}
                              className="text-[10px] h-6 px-2 text-indigo-400 hover:text-indigo-300"
                            >
                              <Zap className="w-3 h-3 mr-1" />
                              <span>Test Recall</span>
                            </Button>
                            <Button
                              size="xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                initiateSprintFlow(card.subjectId);
                              }}
                              className="text-[10px] h-6 px-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold"
                            >
                              <Play className="w-2.5 h-2.5 mr-1 fill-black" />
                              <span>Sprint</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Section Header: Living Knowledge Stack */}
            <div className="flex items-center justify-between pt-2">
              <div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                  <span>Living Spaced-Decay Knowledge Stack</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-surface text-text-ter font-medium border border-subtle">
                    {filteredCards.length} {filteredCards.length === 1 ? 'Concept' : 'Concepts'}
                  </span>
                </h3>
                <p className="text-xs sm:text-sm text-text-sub">
                  Zero static checkboxes. Spaced-decay engine (1 → 3 → 7 → 21 day intervals) enforces time-based memory consolidation.
                </p>
              </div>
            </div>

            {/* Knowledge Stack Grid (Cards Click Launches Active Recall Test, NOT Passive Answer Dump) */}
            {filteredCards.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4.5">
                {filteredCards.map(card => {
                  const cardSubj = subjects.find(s => s.id === card.subjectId);
                  const accentColor = cardSubj?.color || 'var(--indigo)';
                  const retention = calculateRetention(card);
                  const retentionPct = Math.round(retention * 100);
                  const isDue = card.nextReviewAt <= now;

                  return (
                    <Card
                      key={card.id}
                      onClick={(e) => openActiveRecallCard(card, e)}
                      className={`cursor-pointer hover:-translate-y-1 hover:shadow-xl transition-all duration-200 group flex flex-col justify-between ${
                        isDue ? 'border-amber-500/50 bg-amber-500/5' : 'hover:border-indigo-500/40'
                      }`}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-sm sm:text-base leading-snug text-foreground group-hover:text-indigo-400 transition-colors line-clamp-2">
                            {card.concept}
                          </h4>
                          <button
                            onClick={(e) => togglePin(card.id, e)}
                            className="p-1 text-text-ter hover:text-amber-400 transition-colors flex-shrink-0"
                            title={card.isPinned ? 'Core 80/20 Priority' : 'Pin to 80/20 Priorities (max 3)'}
                          >
                            <Star className={`w-4 h-4 ${card.isPinned ? 'text-amber-400 fill-amber-400' : ''}`} />
                          </button>
                        </div>

                        {/* Self-Test Question is featured prominently on the card preview, answers are kept closed-book! */}
                        <div className="mt-2 p-2.5 rounded-lg bg-surface/70 border border-subtle text-xs text-text-sub">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-text-ter block mb-0.5">
                            Self-Test Retrieval Prompt:
                          </span>
                          <p className="line-clamp-2 font-medium text-foreground">
                            {card.selfTest}
                          </p>
                        </div>
                      </CardHeader>

                      <CardContent className="pt-0">
                        {/* Live Memory Retention Bar (Kukushkin Spaced-Decay) */}
                        <div className="space-y-1.5 pt-2 border-t border-subtle">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-text-ter font-medium flex items-center gap-1">
                              <span>Memory Retention</span>
                              {isDue && <span className="text-amber-400 font-bold">• Due</span>}
                            </span>
                            <span className="font-bold font-mono" style={{ color: getRetentionColor(retention) }}>
                              {retentionPct}%
                            </span>
                          </div>
                          <Progress
                            value={retentionPct}
                            className="h-1.5"
                            indicatorClassName="transition-all"
                            style={{
                              '--progress-background': getRetentionColor(retention)
                            }}
                          />
                        </div>
                      </CardContent>

                      <CardFooter className="pt-2 flex items-center justify-between text-xs border-t border-subtle/50">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                          style={{
                            backgroundColor: `${accentColor}18`,
                            color: accentColor,
                            border: `1px solid ${accentColor}30`
                          }}
                        >
                          <span>{cardSubj?.icon || '📁'}</span>
                          <span>{card.subjectName || cardSubj?.name}</span>
                        </span>

                        <span className="text-text-ter text-[11px] font-medium">
                          {STAGE_LABELS[card.stage]}
                        </span>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-subtle p-8 sm:p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-surface border border-subtle mx-auto flex items-center justify-center text-indigo-400 text-xl font-bold">
                  ◇
                </div>
                <h4 className="text-base sm:text-lg font-bold text-foreground">No concepts in this workspace yet</h4>
                <p className="text-xs sm:text-sm text-text-sub max-w-sm mx-auto">
                  Run your first focus sprint to synthesize a concept into the living Knowledge Stack.
                </p>
                <Button
                  onClick={() => initiateSprintFlow(selectedSubjectId !== 'all' ? selectedSubjectId : null)}
                  className="gap-2 font-semibold text-xs mt-2"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Focus Sprint</span>
                </Button>
              </div>
            )}

            {/* Floating Action Button (FAB) for Focus Sprint */}
            <div className="fixed bottom-5 right-5 sm:bottom-8 sm:right-8 z-30">
              <Button
                size="lg"
                onClick={() => initiateSprintFlow()}
                className="rounded-full shadow-2xl shadow-indigo-600/40 gap-2.5 font-bold text-sm sm:text-base px-5 sm:px-6 h-12 sm:h-14 hover:scale-105 transition-transform"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
                <span>Start Focus Sprint</span>
              </Button>
            </div>
          </div>
        )}

        {/* ── VIEW 2: PRE-FLIGHT DISTRACTION & REGRET AIRLOCK ── */}
        {currentView === 'preflight' && (
          <div className="max-w-lg mx-auto py-4 sm:py-8">
            <Card className="border border-subtle shadow-2xl rounded-2xl overflow-hidden">
              <CardHeader className="border-b border-subtle bg-surface/50 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-indigo-400" />
                    <span className="font-bold text-xs sm:text-sm text-foreground">Pre-Flight Distraction & Regret Airlock</span>
                  </div>
                  <Badge variant="outline" className="text-xs font-semibold">
                    Step {pfStep} of 3
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="p-5 sm:p-7 space-y-5">
                {/* Step 1: Single Target Concept & 80/20 Selector */}
                {pfStep === 1 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        Lock Onto 1 Single Concept
                      </h2>
                      <p className="text-xs sm:text-sm text-text-sub mt-1">
                        Zero multitasking. Enter one specific target for this sprint.
                      </p>
                    </div>

                    {/* Quick-Pick from 80/20 Priorities if available */}
                    {pinnedCards.length > 0 && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                        <div className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 fill-amber-300" />
                          <span>Quick-Pick from 80/20 High-Yield Priorities:</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {pinnedCards.map(p => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setPfTarget(p.concept);
                                setPfSubjectId(p.subjectId);
                              }}
                              className="text-xs px-2.5 py-1 rounded-lg bg-surface hover:bg-hover border border-subtle text-foreground text-left transition-colors"
                            >
                              ⭐ {p.concept}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-text-sub">Target Concept</label>
                      <Input
                        placeholder='e.g. "Microtasks vs Macrotasks priority queue"'
                        value={pfTarget}
                        onChange={(e) => setPfTarget(e.target.value)}
                        autoFocus
                        className="h-12 text-sm sm:text-base font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-text-sub">Subject Workspace</label>
                        <select
                          className="flex h-11 w-full rounded-lg border border-subtle bg-surface px-3 py-2 text-sm text-foreground shadow-sm focus:outline-none focus:border-indigo-500"
                          value={pfSubjectId}
                          onChange={(e) => setPfSubjectId(e.target.value)}
                        >
                          {subjects.map(s => (
                            <option key={s.id} value={s.id}>{s.icon} {s.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-text-sub">Sprint Duration</label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[15, 25, 45].map(d => (
                            <button
                              key={d}
                              type="button"
                              className={`h-11 rounded-lg text-xs font-bold border transition-colors ${
                                pfDuration === d
                                  ? 'bg-indigo-600 text-white border-indigo-500'
                                  : 'bg-surface text-text-sub border-subtle hover:bg-hover'
                              }`}
                              onClick={() => setPfDuration(d)}
                            >
                              {d}m
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <Button
                      className="w-full h-11 font-semibold gap-1.5 mt-4"
                      onClick={() => {
                        if (!pfTarget.trim()) {
                          alert('Please enter your target concept.');
                          return;
                        }
                        setPfStep(2);
                      }}
                    >
                      <span>Next: Phone Out of Sight</span>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}

                {/* Step 2: Phone Out-of-Sight Confirmation (Enforced) */}
                {pfStep === 2 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        Phone Out-of-Sight Protocol
                      </h2>
                      <p className="text-xs sm:text-sm text-text-sub mt-1">
                        Cognitive neuroscience verification (Dr. Sahar Yousef & UT Austin).
                      </p>
                    </div>

                    {/* Neuroscience Alert Banner */}
                    <div className="p-3.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-xs text-text-sub leading-relaxed space-y-1">
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <Brain className="w-4 h-4 text-indigo-400" />
                        <span>Brain Drain Research</span>
                      </div>
                      <p>
                        Research shows having a smartphone in visual view (even face down or powered off) significantly reduces fluid intelligence and active working memory by occupying subconscious attentional bandwidth.
                      </p>
                    </div>

                    <div
                      onClick={() => setPfPhoneLocked(!pfPhoneLocked)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                        pfPhoneLocked
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : 'border-subtle bg-surface hover:bg-hover'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">📵</span>
                        <div>
                          <div className="font-semibold text-sm text-foreground">Phone Out of Visual Sight</div>
                          <div className="text-xs text-text-sub">Placed in another room, drawer, or bag</div>
                        </div>
                      </div>
                      <div className={`w-6 h-6 rounded-md border flex items-center justify-center transition-colors ${
                        pfPhoneLocked ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-subtle'
                      }`}>
                        {pfPhoneLocked && <Check className="w-4 h-4 stroke-[3]" />}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-4">
                      <Button variant="ghost" onClick={() => setPfStep(1)}>Back</Button>
                      <Button
                        onClick={() => {
                          if (!pfPhoneLocked) {
                            alert('Please toggle the Phone Out-of-Sight confirmation to proceed.');
                            return;
                          }
                          setPfStep(3);
                        }}
                        disabled={!pfPhoneLocked}
                        className={`gap-1.5 font-semibold ${!pfPhoneLocked ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <span>Next: Regret Shredder</span>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}

                {/* Step 3: A/B Overthinking & Regret Shredder */}
                {pfStep === 3 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        A/B Overthinking & Regret Shredder
                      </h2>
                      <p className="text-xs sm:text-sm text-text-sub mt-1">
                        Purge lingering worries and past wasted time so your working memory is 100% liberated.
                      </p>
                    </div>

                    <div className={`space-y-3 transition-all duration-500 ${shredAnimation ? 'scale-90 opacity-0 blur-md' : 'scale-100 opacity-100'}`}>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-text-sub flex items-center gap-1">
                          <span>A: Uncontrollable Worries & Tasks</span>
                          <span className="text-text-ter font-normal">(Dump anything buzzing in your mind)</span>
                        </label>
                        <Textarea
                          placeholder="Errands, unresolved emails, anxieties..."
                          rows={2}
                          value={pfWorryDump}
                          onChange={(e) => setPfWorryDump(e.target.value)}
                          className="text-xs"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-text-sub flex items-center gap-1">
                          <span>B: Past Wasted Time & Procrastination Regret</span>
                          <span className="text-text-ter font-normal">(Forgive lost hours)</span>
                        </label>
                        <Textarea
                          placeholder="e.g. 'I wasted 2 hours scrolling earlier, but this sprint is a clean slate.'"
                          rows={2}
                          value={pfRegretDump}
                          onChange={(e) => setPfRegretDump(e.target.value)}
                          className="text-xs"
                        />
                      </div>
                    </div>

                    {(pfWorryDump || pfRegretDump) && !shredAnimation && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setShredAnimation(true);
                          setTimeout(() => {
                            setPfWorryDump('');
                            setPfRegretDump('');
                            setShredAnimation(false);
                            showToast('🗑️ Overthinking & Regret Shredded! Working memory cleared.');
                          }, 600);
                        }}
                        className="w-full text-xs gap-1.5 border-dashed border-red-500/30 text-red-400 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Shred & Dissolve Cognition</span>
                      </Button>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-4">
                      <Button variant="ghost" onClick={() => setPfStep(2)}>Back</Button>
                      <Button onClick={handleLaunchSprint} className="gap-2 font-bold px-6 shadow-lg shadow-indigo-600/30">
                        <Play className="w-4 h-4 fill-current" />
                        <span>Launch {pfDuration}m Sprint</span>
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── VIEW 3: FOCUS SPRINT & ANTI-ILLUSION SCRATCHPAD ── */}
        {currentView === 'sprint' && (
          <div className="max-w-lg mx-auto py-6 sm:py-10 flex flex-col items-center text-center space-y-5">
            
            {/* Target Display */}
            <div className="space-y-1">
              <Badge variant="default" className="text-xs">
                {subjects.find(s => s.id === pfSubjectId)?.name || 'Deep Focus'}
              </Badge>
              <h2 className="text-lg sm:text-2xl font-bold text-foreground max-w-md mx-auto">{pfTarget}</h2>
            </div>

            {/* Circular Timer Display */}
            <div className="relative w-48 h-48 sm:w-60 sm:h-60 flex items-center justify-center my-2">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 200 200">
                <circle
                  cx="100"
                  cy="100"
                  r="88"
                  className="stroke-surface"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="88"
                  stroke="currentColor"
                  className="text-indigo-500 transition-all duration-1000 ease-linear"
                  strokeWidth="8"
                  strokeDasharray={CIRC}
                  strokeDashoffset={CIRC * (1 - sprintTimeRemaining / sprintDurationSeconds)}
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl sm:text-4xl font-extralight tracking-tight font-mono text-foreground">
                  {Math.floor(sprintTimeRemaining / 60)}:{String(sprintTimeRemaining % 60).padStart(2, '0')}
                </span>
                <span className="text-[11px] text-text-ter uppercase tracking-wider font-semibold mt-1">
                  {isSprintRunning ? 'Deep Flow Sprint' : 'Paused (Space to toggle)'}
                </span>
              </div>
            </div>

            {/* Checkpoint 3: Anti-"Illusion of Competence" Guard & Anchor Scratchpad */}
            <div className="w-full rounded-xl border border-indigo-500/25 bg-surface/80 p-3.5 text-left space-y-2 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Anti-Illusion of Competence Guard</span>
                </span>
                <span className="text-[10px] font-mono text-text-ter">
                  {sprintCue.length} / 60 chars
                </span>
              </div>
              <p className="text-[11px] text-text-sub leading-snug">
                Dr. Barbara Oakley Protocol: Freeform note-taking & copy-pasting during study induce a false illusion of competence. Focus 100% on comprehension. Only record 1-2 anchor keywords below:
              </p>
              <Input
                placeholder="Anchor word or formula only (max 60 chars)..."
                value={sprintCue}
                maxLength={60}
                onChange={(e) => setSprintCue(e.target.value)}
                className="text-xs h-9 bg-background/50 border-subtle font-mono"
              />
            </div>

            {/* Checkpoint 4: Hippocampal Replay Micro-Pause Manual Button */}
            <div className="w-full p-3 rounded-xl border border-subtle bg-surface/50 flex items-center justify-between gap-3 text-xs">
              <div className="text-left flex items-center gap-2">
                <Brain className="w-4 h-4 text-purple-400 flex-shrink-0" />
                <span className="text-[11px] text-text-sub">
                  Auto-triggers every 7.5 min. Or trigger now:
                </span>
              </div>
              <Button
                size="xs"
                variant="outline"
                onClick={triggerManualGapPause}
                className="text-[11px] h-7 border-purple-500/40 text-purple-300 hover:bg-purple-500/20 flex-shrink-0"
              >
                15s Gap Pause Now
              </Button>
            </div>

            {/* Sprint Controls */}
            <div className="flex items-center gap-3 w-full justify-center pt-2">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => setIsSprintRunning(!isSprintRunning)}
                className="gap-2 font-semibold text-xs sm:text-sm px-6"
              >
                {isSprintRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isSprintRunning ? 'Pause' : 'Resume'}</span>
              </Button>

              <Button
                variant="default"
                size="lg"
                onClick={handleFinishSprint}
                className="gap-2 font-semibold text-xs sm:text-sm px-6 bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/25"
              >
                <Check className="w-4 h-4" />
                <span>Finish Sprint</span>
              </Button>
            </div>
          </div>
        )}

        {/* ── VIEW 4: CLOSED-BOOK FEYNMAN "BLURT" CAPTURE ── */}
        {currentView === 'blurt' && (
          <div className="max-w-xl mx-auto py-4 sm:py-8 space-y-5 animate-fade-in">
            {/* Strict Closed-Book Warning Banner */}
            <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 flex items-start gap-3">
              <span className="text-xl">🛑</span>
              <div className="text-xs sm:text-sm text-text-sub leading-relaxed">
                <strong className="text-foreground block font-bold mb-0.5">Closed-Book Active Recall Protocol Enforced</strong>
                Close all books, videos, and documentation. Do not peek. The cognitive retrieval struggle right now forces your brain to build permanent synaptic architecture.
              </div>
            </div>

            <div className="space-y-1 text-center">
              <Badge variant="outline" className="text-xs">
                {subjects.find(s => s.id === pfSubjectId)?.name || 'Feynman Synthesis'}
              </Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">{pfTarget}</h2>
            </div>

            {/* Form Fields with Strict Length and Validation */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-semibold text-foreground">
                    Concise Feynman Synthesis (Explain to a 10-year-old)
                  </label>
                  <span className={`font-mono text-xs ${blurtFeynman.length > 300 ? 'text-amber-400 font-bold' : 'text-text-ter'}`}>
                    {blurtFeynman.length} / 350 max
                  </span>
                </div>
                <Textarea
                  placeholder="Explain this concept simply without jargon in your own words. Why does it work? (Capped at 350 characters to enforce true distillation)"
                  rows={4}
                  maxLength={350}
                  value={blurtFeynman}
                  onChange={(e) => setBlurtFeynman(e.target.value)}
                  autoFocus
                  className="text-sm leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Future Self-Test Question <span className="text-red-400">*</span></span>
                  <span className="text-text-ter font-normal">To test tomorrow's recall</span>
                </label>
                <Input
                  placeholder='e.g. "What triggers an event loop microtask vs a macrotask?"'
                  maxLength={200}
                  value={blurtSelfTest}
                  onChange={(e) => setBlurtSelfTest(e.target.value)}
                  className="text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                  <span>Anchor Connection / Analogy <span className="text-red-400">*</span></span>
                  <span className="text-text-ter font-normal">Link to existing knowledge</span>
                </label>
                <Input
                  placeholder='e.g. "Like an ambulance having right-of-way over standard cars"'
                  maxLength={150}
                  value={blurtAnchor}
                  onChange={(e) => setBlurtAnchor(e.target.value)}
                  className="text-sm"
                />
              </div>

              <Button
                size="lg"
                onClick={handlePushToStack}
                className="w-full font-bold gap-2 text-sm sm:text-base shadow-xl shadow-indigo-600/30 mt-4"
              >
                <NeuralStackLogo className="w-4 h-4" animated={false} />
                <span>Push to Knowledge Stack</span>
                <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded font-mono font-normal">Ctrl+Enter</span>
              </Button>
            </div>
          </div>
        )}

        {/* ── VIEW 5: MANDATORY 5-MINUTE DIFFUSE MODE RECOVERY ── */}
        {currentView === 'diffuse' && (
          <div className="max-w-md mx-auto py-8 sm:py-16 text-center space-y-6">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-tr from-indigo-500/20 to-purple-500/10 mx-auto animate-breathe flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-indigo-500/30 blur-md" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                5-Minute Diffuse Mode Recovery
              </h2>
              <p className="text-xs sm:text-sm text-text-sub leading-relaxed max-w-sm mx-auto">
                Dr. Barbara Oakley Protocol: Step completely away from all screens. Walk around, drink water, or look out a window. Absolutely no social scrolling — your unconscious default mode network is actively wiring synapses.
              </p>
            </div>

            <div className="text-4xl sm:text-5xl font-extralight font-mono text-foreground">
              {Math.floor(diffuseTimeRemaining / 60)}:{String(diffuseTimeRemaining % 60).padStart(2, '0')}
            </div>

            <Button
              variant="ghost"
              onClick={() => setCurrentView('command-deck')}
              className="text-text-sub hover:text-foreground text-xs"
            >
              Skip → Return to Command Deck
            </Button>
          </div>
        )}

        {/* ── VIEW 6: RECALL CHECK QUEUE DRILL ── */}
        {currentView === 'recall' && (
          <div className="w-full max-w-xl mx-auto py-3 sm:py-8 px-2 sm:px-4">
            {(() => {
              const currentCard = recallQueue[recallIndex];
              if (!currentCard) return null;
              const subj = subjects.find(s => s.id === currentCard.subjectId);
              const accentColor = subj?.color || 'var(--indigo)';

              return (
                <div className="w-full space-y-4">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-text-sub px-1">
                    <span>Card {recallIndex + 1} of {recallQueue.length}</span>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => setCurrentView('command-deck')}
                      className="text-text-ter hover:text-foreground gap-1"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Exit Drill</span>
                    </Button>
                  </div>

                  <Progress
                    value={recallIndex + 1}
                    max={recallQueue.length}
                    className="h-1.5 sm:h-2"
                  />

                  {/* 3D Flashcard Container */}
                  <div className="fc-card-container w-full min-h-[380px] sm:min-h-[440px]">
                    <div className={`fc-card ${recallFlipped ? 'flipped' : ''}`}>
                      
                      {/* FRONT FACE: Question Only */}
                      <div className="fc-face fc-front border border-subtle bg-elevated rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl">
                        <div className="w-full flex justify-center">
                          <span
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
                            style={{
                              backgroundColor: `${accentColor}18`,
                              color: accentColor,
                              border: `1px solid ${accentColor}35`
                            }}
                          >
                            <span>{subj?.icon || '🧠'}</span>
                            <span>{currentCard.subjectName || subj?.name}</span>
                          </span>
                        </div>

                        <div className="my-auto py-4 space-y-2 text-center">
                          <span className="text-xs font-bold uppercase tracking-wider text-text-ter">
                            Self-Test Retrieval Prompt:
                          </span>
                          <p className="text-base sm:text-xl font-bold text-foreground leading-relaxed max-w-md mx-auto">
                            {currentCard.selfTest}
                          </p>
                        </div>

                        <div className="w-full space-y-3 pt-2">
                          <Input
                            placeholder="Type or mentally retrieve your answer…"
                            value={recallUserAnswer}
                            onChange={(e) => setRecallUserAnswer(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') setRecallFlipped(true);
                            }}
                            autoFocus
                            className="text-center h-12 text-sm sm:text-base font-medium max-w-md mx-auto"
                          />

                          <Button
                            size="lg"
                            onClick={() => setRecallFlipped(true)}
                            className="w-full max-w-md mx-auto flex font-bold gap-2 shadow-lg shadow-indigo-600/30"
                          >
                            <span>Reveal Feynman Explanation</span>
                            <span className="text-xs bg-white/20 px-1.5 py-0.5 rounded font-mono font-normal">Enter</span>
                          </Button>
                        </div>
                      </div>

                      {/* BACK FACE: Feynman Explanation & Grading */}
                      <div className="fc-face fc-back border border-subtle bg-elevated rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-xl">
                        <div>
                          <div className="flex items-center justify-between border-b border-subtle pb-3 mb-3">
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide"
                              style={{
                                backgroundColor: `${accentColor}18`,
                                color: accentColor,
                                border: `1px solid ${accentColor}35`
                              }}
                            >
                              <span>{subj?.icon || '📁'}</span>
                              <span>{currentCard.subjectName || subj?.name}</span>
                            </span>
                            <span className="text-xs font-bold text-text-ter uppercase tracking-wider">Feynman Synthesis</span>
                          </div>

                          <div
                            className="rounded-xl p-4 sm:p-5 bg-surface border-l-4 text-xs sm:text-sm text-foreground leading-relaxed my-2"
                            style={{ borderLeftColor: accentColor }}
                          >
                            {currentCard.feynman}
                          </div>

                          {currentCard.anchor && (
                            <div className="rounded-lg p-2.5 sm:p-3 bg-surface/60 border border-subtle text-xs text-text-sub flex items-center gap-2 mt-2">
                              <span className="font-bold text-text-ter">Anchor Link:</span>
                              <span className="italic">{currentCard.anchor}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-4 border-t border-subtle space-y-2.5">
                          <p className="text-xs font-semibold text-text-sub text-center">
                            Rate your mental retrieval accuracy:
                          </p>
                          <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full">
                            <button
                              onClick={() => handleQueueRecallRate('hard')}
                              className="flex flex-col items-center justify-center py-2 px-2 sm:px-3 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-bold transition-all text-xs"
                            >
                              <span className="flex items-center gap-1">
                                <kbd className="px-1 py-0.2 rounded bg-black/30 text-[10px]">1</kbd>
                                <span>Hard</span>
                              </span>
                              <span className="text-[10px] text-red-400/70 font-normal">Reset to 1d</span>
                            </button>

                            <button
                              onClick={() => handleQueueRecallRate('good')}
                              className="flex flex-col items-center justify-center py-2 px-2 sm:px-3 rounded-xl border border-indigo-500/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 font-bold transition-all text-xs"
                            >
                              <span className="flex items-center gap-1">
                                <kbd className="px-1 py-0.2 rounded bg-black/30 text-[10px]">2</kbd>
                                <span>Good</span>
                              </span>
                              <span className="text-[10px] text-indigo-300/70 font-normal">Next Stage</span>
                            </button>

                            <button
                              onClick={() => handleQueueRecallRate('easy')}
                              className="flex flex-col items-center justify-center py-2 px-2 sm:px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold transition-all text-xs"
                            >
                              <span className="flex items-center gap-1">
                                <kbd className="px-1 py-0.2 rounded bg-black/30 text-[10px]">3</kbd>
                                <span>Easy</span>
                              </span>
                              <span className="text-[10px] text-emerald-300/70 font-normal">Jump Stage</span>
                            </button>
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

      </main>

      {/* ═══════════════ CHECKPOINT 4: HIPPOCAMPAL GAP OVERLAY ═══════════════ */}
      {gapActive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-2xl animate-fade-in text-white p-6">
          <div className="text-center max-w-sm mx-auto space-y-6">
            
            {/* Animated Countdown Ring */}
            <div className="w-32 h-32 relative mx-auto flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="50" className="stroke-white/10" strokeWidth="6" fill="none" />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  stroke="#8B5CF6"
                  strokeWidth="6"
                  strokeDasharray={GAP_CIRC}
                  strokeDashoffset={GAP_CIRC * (1 - gapSecondsRemaining / 15)}
                  strokeLinecap="round"
                  fill="none"
                  className="transition-all duration-1000 ease-linear shadow-lg"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-extralight font-mono text-white">{gapSecondsRemaining}s</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-xs font-bold uppercase tracking-wider">
                <Brain className="w-3.5 h-3.5" />
                <span>Hippocampal Replay Protocol</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Close Your Eyes Now</h2>
              <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
                Dr. Andrew Huberman Protocol: During this 15-second pause, your hippocampus automatically replays the material at <strong>20–30x speed</strong> in forward and reverse, consolidating it into neocortical long-term storage.
              </p>
            </div>

            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setGapActive(false);
                playChime();
              }}
              className="text-xs text-gray-400 hover:text-white"
            >
              Skip Pause & Resume Flow
            </Button>
          </div>
        </div>
      )}

      {/* ═══════════════ CHECKPOINT 7: ACTIVE RECALL CARD MODAL ═══════════════ */}
      {/* (Strictly solves Fail Condition: Card click reveals Self-Test Question first, NOT passive notes) */}
      {activeRecallCard && (
        <Dialog open={Boolean(activeRecallCard)} onOpenChange={() => setActiveRecallCard(null)}>
          <DialogHeader>
            <DialogTitle className="text-base sm:text-lg flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span>Active Recall Challenge: {activeRecallCard.concept}</span>
            </DialogTitle>
            <button
              onClick={() => setActiveRecallCard(null)}
              className="p-1 rounded-md text-text-ter hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </DialogHeader>

          <DialogContent className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <Badge variant="default" className="text-xs">
                {activeRecallCard.subjectName}
              </Badge>
              <span className="text-text-ter font-medium">
                {STAGE_LABELS[activeRecallCard.stage]} • Retention: {Math.round(calculateRetention(activeRecallCard) * 100)}%
              </span>
            </div>

            {/* Step 1: Self-Test Question is Shown */}
            <div className="space-y-1.5 p-4 rounded-xl bg-surface border border-subtle">
              <label className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                <span>Self-Test Retrieval Prompt</span>
              </label>
              <p className="text-sm sm:text-base font-semibold text-foreground pt-1">
                {activeRecallCard.selfTest}
              </p>
            </div>

            {/* Answer Retrieval Input */}
            {!activeRecallFlipped ? (
              <div className="space-y-3">
                <Input
                  placeholder="Mentally commit or type your answer before revealing..."
                  value={activeRecallAnswer}
                  onChange={(e) => setActiveRecallAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setActiveRecallFlipped(true);
                  }}
                  autoFocus
                  className="text-sm font-medium"
                />

                <Button
                  onClick={() => setActiveRecallFlipped(true)}
                  className="w-full font-bold gap-2"
                >
                  <Eye className="w-4 h-4" />
                  <span>Reveal Feynman Explanation (Enter)</span>
                </Button>
              </div>
            ) : (
              <div className="space-y-3 animate-fade-in">
                {/* Unmasked Feynman Explanation */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                    Feynman Explanation
                  </label>
                  <div className="p-3.5 rounded-xl bg-surface border-l-4 border-indigo-500 text-xs sm:text-sm text-foreground leading-relaxed">
                    {activeRecallCard.feynman}
                  </div>
                </div>

                {activeRecallCard.anchor && (
                  <div className="p-2.5 rounded-lg bg-surface/50 border border-subtle text-xs text-text-sub italic">
                    <strong className="text-text-ter not-italic font-bold">Anchor: </strong>
                    {activeRecallCard.anchor}
                  </div>
                )}

                {/* Recall Grading Buttons */}
                <div className="pt-2 border-t border-subtle space-y-2">
                  <span className="text-xs font-semibold text-text-sub block text-center">
                    Grade your retrieval to reset decay curve:
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleGradeActiveRecall('hard')}
                      className="text-xs font-bold"
                    >
                      Hard (1d)
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleGradeActiveRecall('good')}
                      className="text-xs font-bold bg-indigo-600 hover:bg-indigo-500"
                    >
                      Good (Next)
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleGradeActiveRecall('easy')}
                      className="text-xs font-bold bg-emerald-600 hover:bg-emerald-500"
                    >
                      Easy (+2)
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}

      {/* ═══════════════ CHECKPOINT 7: DAILY ACTIVE-RECALL GATE MODAL ═══════════════ */}
      {showDailyGateModal && (
        <Dialog open={showDailyGateModal} onOpenChange={setShowDailyGateModal}>
          <DialogHeader>
            <DialogTitle className="text-amber-400 flex items-center gap-2">
              <Zap className="w-5 h-5 fill-amber-400" />
              <span>The Daily Active-Recall Gate</span>
            </DialogTitle>
            <button
              onClick={() => setShowDailyGateModal(false)}
              className="p-1 rounded-md text-text-ter hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </DialogHeader>

          <DialogContent className="space-y-4">
            <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-2">
              <h4 className="font-bold text-sm text-foreground">
                You have {dueCards.length} decaying {dueCards.length === 1 ? 'concept' : 'concepts'} due for review!
              </h4>
              <p className="text-xs text-text-sub leading-relaxed">
                Retrieval practice neuroscience: Testing your brain on decaying memories <em>before</em> initiating a new focus sprint prevents retroactive interference and primes neural plasticity for encoding new concepts.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                onClick={() => startRecallCheck('all')}
                className="flex-1 font-bold gap-2 bg-amber-500 hover:bg-amber-400 text-black text-xs h-11"
              >
                <Zap className="w-4 h-4 fill-black" />
                <span>Run Recall Drill First ({dueCards.length} Due)</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => startPreflight(pendingSprintSubjectId)}
                className="text-xs h-11 text-text-sub hover:text-foreground"
              >
                Skip to New Sprint
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ═══════════════ CHECKPOINT 8: DEV BAR MECHANICS SIMULATOR ═══════════════ */}
      {process.env.NODE_ENV !== 'production' && (
        <div className="fixed bottom-4 left-4 z-40">
          {!devBarExpanded ? (
            <button
              onClick={() => setDevBarExpanded(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-elevated/90 hover:bg-elevated border border-indigo-500/40 text-[11px] font-bold text-indigo-300 shadow-xl backdrop-blur-md transition-all hover:scale-105"
              title="Open Learning Science Test Dev Bar (Development Only)"
            >
              <Wrench className="w-3 h-3 text-indigo-400" />
              <span>Test Learning Mechanics</span>
            </button>
          ) : (
            <div className="rounded-2xl border border-indigo-500/40 bg-elevated/95 p-3.5 shadow-2xl backdrop-blur-xl space-y-2.5 max-w-xs animate-fade-in text-xs">
              <div className="flex items-center justify-between border-b border-subtle pb-2">
                <span className="font-bold text-foreground flex items-center gap-1.5 text-indigo-400">
                  <Brain className="w-3.5 h-3.5" />
                  <span>Learning Science Dev Bar</span>
                </span>
                <button
                  onClick={() => setDevBarExpanded(false)}
                  className="text-text-ter hover:text-foreground p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-[10px] text-text-sub leading-snug">
                Instant QA testing triggers to audit hippocampal gap pauses and spaced retention decay without waiting 24 hours:
              </p>

              <div className="space-y-1.5 pt-1">
                <Button
                  size="xs"
                  onClick={triggerManualGapPause}
                  className="w-full text-xs font-semibold gap-1.5 justify-start bg-purple-600 hover:bg-purple-500"
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>Trigger Gap Pause Now (15s)</span>
                </Button>

                <Button
                  size="xs"
                  variant="outline"
                  onClick={simulateTimeDecay24h}
                  className="w-full text-xs font-semibold gap-1.5 justify-start border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Simulate +24h Memory Decay</span>
                </Button>

                <Button
                  size="xs"
                  variant="ghost"
                  onClick={resetDemoCards}
                  className="w-full text-[11px] text-text-ter hover:text-foreground justify-start gap-1.5"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reset Demo Cards</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ MODAL: LOGS AUDIT TRAIL ═══════════════ */}
      <Dialog open={showLogModal} onOpenChange={setShowLogModal}>
        <DialogHeader>
          <DialogTitle>
            <FileText className="w-5 h-5 text-indigo-400" />
            <span>Activity Audit Trail</span>
          </DialogTitle>
          <button
            onClick={() => setShowLogModal(false)}
            className="p-1 rounded-md text-text-ter hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </DialogHeader>

        <DialogContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-subtle">
            <div className="flex items-center gap-2">
              <select
                className="h-8 rounded-lg border border-subtle bg-surface px-2.5 text-xs text-foreground"
                value={logFilterSubject}
                onChange={(e) => setLogFilterSubject(e.target.value)}
              >
                <option value="all">All Subjects</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>

              <select
                className="h-8 rounded-lg border border-subtle bg-surface px-2.5 text-xs text-foreground"
                value={logFilterType}
                onChange={(e) => setLogFilterType(e.target.value)}
              >
                <option value="all">All Event Types</option>
                <option value="SPRINT_FINISH">Sprint Completed</option>
                <option value="BLURT_STACK">Concept Stacked</option>
                <option value="RECALL_GRADE">Recall Check</option>
                <option value="GAP_PAUSE">Hippocampal Pause</option>
              </select>
            </div>

            <Button variant="outline" size="xs" onClick={exportLogsCSV} className="gap-1 text-xs">
              <Download className="w-3 h-3" />
              <span>Export CSV</span>
            </Button>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {displayLogs.length > 0 ? (
              displayLogs.map(log => (
                <div key={log.id} className="p-3 rounded-xl border border-subtle bg-surface/50 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground flex items-center gap-1.5">
                      <span>{log.badge}</span>
                      <span>{log.title}</span>
                    </span>
                    <span className="text-[11px] text-text-ter font-mono">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {log.details && (
                    <p className="text-text-sub text-[11px] leading-relaxed pl-1">{log.details}</p>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-text-ter text-xs">No activity logged yet.</div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══════════════ MODAL: GO PRO (RAZORPAY INTEGRATION) ═══════════════ */}
      <Dialog open={showProModal} onOpenChange={setShowProModal}>
        <DialogHeader>
          <DialogTitle className="text-amber-400 flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-400" />
            <span>StackRecall Pro Membership</span>
          </DialogTitle>
          <button
            onClick={() => setShowProModal(false)}
            className="p-1 rounded-md text-text-ter hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </DialogHeader>

        <DialogContent className="space-y-4">
          {isPro ? (
            <div className="space-y-4 py-2">
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-400 flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-emerald-300">Active Pro Membership</h4>
                  <p className="text-xs text-emerald-400/80">You have full lifetime access to all neuroscience tools, unlimited workspaces, and cloud synchronization.</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-3 rounded-lg border border-subtle bg-surface">
                  <span className="text-[10px] text-text-ter uppercase font-bold">Workspace Limit</span>
                  <p className="font-bold text-foreground">Unlimited</p>
                </div>
                <div className="p-3 rounded-lg border border-subtle bg-surface">
                  <span className="text-[10px] text-text-ter uppercase font-bold">Concept Capacity</span>
                  <p className="font-bold text-foreground">Unlimited</p>
                </div>
              </div>

              <Button
                onClick={() => setShowProModal(false)}
                className="w-full text-xs font-semibold bg-indigo-600 hover:bg-indigo-500"
              >
                Back to Learning OS
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 space-y-1">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-sm text-amber-300">Unlock Unlimited Cognitive Capacity</h4>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400 text-black">
                    50% OFF
                  </span>
                </div>
                <p className="text-xs text-text-sub leading-snug">
                  Designed for software engineers, medical professionals, researchers, and accelerated self-taught learners.
                </p>
              </div>

              {/* Plan Choice Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div
                  onClick={() => setSelectedProPlan('pro_lifetime')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedProPlan === 'pro_lifetime'
                      ? 'border-amber-400 bg-amber-500/10 shadow-md ring-1 ring-amber-400/50'
                      : 'border-subtle bg-surface hover:border-text-ter'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-foreground">Lifetime Founder</span>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-400">BEST VALUE</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 my-1">
                    <span className="text-xl font-extrabold text-foreground">₹999</span>
                    <span className="text-xs text-text-ter line-through">₹1,999</span>
                    <span className="text-[10px] text-text-sub">one-time</span>
                  </div>
                  <p className="text-[10px] text-text-sub">Pay once, own forever. All future updates included.</p>
                </div>

                <div
                  onClick={() => setSelectedProPlan('pro_annual')}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                    selectedProPlan === 'pro_annual'
                      ? 'border-indigo-400 bg-indigo-500/10 shadow-md ring-1 ring-indigo-400/50'
                      : 'border-subtle bg-surface hover:border-text-ter'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs text-foreground">Annual Access</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 my-1">
                    <span className="text-xl font-extrabold text-foreground">₹499</span>
                    <span className="text-[10px] text-text-sub">/ year</span>
                  </div>
                  <p className="text-[10px] text-text-sub">Billed yearly. Cancel anytime with 1 click.</p>
                </div>
              </div>

              {/* Features List */}
              <div className="space-y-2 text-xs text-text-sub pt-1">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span><strong>Unlimited</strong> Subject Workspaces (Free tier capped at 3)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span><strong>Unlimited</strong> Permanent Stack Concepts (Free tier capped at 15)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span><strong>Cross-Device Cloud Sync</strong> with instant device backup</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span><strong>Full Activity Audit Trail</strong> & CSV / JSON analytics export</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                  <span><strong>Adaptive Spaced Retention Multipliers</strong> (Kukushkin Formula)</span>
                </div>
              </div>

              {/* Checkout Action Button */}
              <div className="pt-2 border-t border-subtle space-y-2">
                <Button
                  onClick={() => handleRazorpayCheckout(selectedProPlan)}
                  disabled={isPaymentProcessing}
                  className="w-full font-bold text-xs py-2.5 bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-black shadow-lg shadow-amber-500/20 gap-2 transition-all hover:scale-[1.01]"
                >
                  {isPaymentProcessing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Processing Checkout...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4" />
                      <span>
                        Upgrade Now — {selectedProPlan === 'pro_annual' ? '₹499/yr' : '₹999 Lifetime'} via Razorpay
                      </span>
                    </>
                  )}
                </Button>
                <p className="text-[10px] text-center text-text-ter">
                  🔒 Secured by Razorpay • UPI, Cards, Netbanking & Wallets supported
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ═══════════════ MODAL: NEW / EDIT SUBJECT ═══════════════ */}
      <Dialog open={showSubjectModal} onOpenChange={setShowSubjectModal}>
        <DialogHeader>
          <DialogTitle>
            <Folder className="w-5 h-5 text-indigo-400" />
            <span>{editingSubject ? 'Edit Subject Workspace' : 'Create Subject Workspace'}</span>
          </DialogTitle>
          <button
            onClick={() => setShowSubjectModal(false)}
            className="p-1 rounded-md text-text-ter hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </button>
        </DialogHeader>

        <DialogContent className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Subject Name</label>
            <Input
              placeholder='e.g. "Distributed Systems", "Rust", "Biochemistry"'
              value={subjFormName}
              onChange={(e) => setSubjFormName(e.target.value)}
              className="text-sm"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Icon Emoji</label>
              <div className="flex items-center gap-1.5">
                {['🟨', '🐍', '🧠', '🦀', '⚛️', '📐', '🔬', '💡'].map(icon => (
                  <button
                    key={icon}
                    type="button"
                    onClick={() => setSubjFormIcon(icon)}
                    className={`w-8 h-8 rounded-lg border text-base flex items-center justify-center ${
                      subjFormIcon === icon ? 'border-indigo-500 bg-indigo-500/20' : 'border-subtle bg-surface'
                    }`}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Accent Color</label>
              <div className="flex items-center gap-1.5">
                {['#6366F1', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#38BDF8'].map(color => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSubjFormColor(color)}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      subjFormColor === color ? 'scale-110 border-white shadow-md' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Description (Optional)</label>
            <Textarea
              placeholder="What core competencies or domains belong here?"
              rows={2}
              value={subjFormDesc}
              onChange={(e) => setSubjFormDesc(e.target.value)}
              className="text-xs"
            />
          </div>
        </DialogContent>

        <DialogFooter>
          {editingSubject && (
            <Button
              variant="destructive"
              size="sm"
              onClick={() => handleDeleteSubject(editingSubject.id)}
              className="mr-auto text-xs"
            >
              Delete Folder
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setShowSubjectModal(false)} className="text-xs">
            Cancel
          </Button>
          <Button size="sm" onClick={handleSaveSubject} className="text-xs font-semibold">
            Save Folder
          </Button>
        </DialogFooter>
      </Dialog>

      {/* ═══════════════ MODAL: ACCOUNT, PRIVACY & DATA DELETION ═══════════════ */}
      {isCloudMode && (
        <Dialog open={showAccountModal} onOpenChange={setShowAccountModal}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-400" />
              <span>Account &amp; Privacy</span>
            </DialogTitle>
            <button
              onClick={() => setShowAccountModal(false)}
              className="p-1 rounded-md text-text-ter hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          </DialogHeader>

          <DialogContent className="space-y-4">
            <div className="p-3.5 rounded-xl border border-subtle bg-surface space-y-1 text-xs">
              <div className="text-[10px] uppercase font-bold text-text-ter">Private Account</div>
              <div className="font-semibold text-foreground">{currentUserProfile?.email || activeUserId}</div>
              <div className="text-text-sub">
                Plan: <strong className="text-foreground">{isPro ? 'StackRecall Pro' : 'Free Tier (3 subjects / 15 cards)'}</strong>
              </div>
              <div className="text-[11px] text-text-ter">
                Your subjects, cards, logs, and stats are isolated strictly to your account ID.
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" className="text-xs gap-1.5" onClick={exportAllData}>
                <Upload className="w-3.5 h-3.5" />
                <span>Export My Data (JSON)</span>
              </Button>
              <Button variant="secondary" size="sm" className="text-xs gap-1.5" onClick={handleCleanSignOut}>
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out &amp; Clear Device Cache</span>
              </Button>
            </div>

            <div className="p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 space-y-2.5">
              <div className="text-xs font-bold text-red-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-red-400" />
                <span>Danger Zone: Permanently Delete Account</span>
              </div>
              <p className="text-[11px] text-red-200/80 leading-relaxed">
                This permanently deletes your StackRecall profile, subjects, cards, activity logs, stats, and login account. Type <strong>DELETE</strong> to confirm.
              </p>
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
                className="text-xs"
              />
              <Button
                variant="destructive"
                size="sm"
                className="w-full text-xs font-semibold"
                disabled={isDeletingAccount || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                onClick={handleDeleteAccount}
              >
                {isDeletingAccount ? 'Deleting Account...' : 'Permanently Delete Account & Data'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ═══════════════ TOAST NOTIFICATION ═══════════════ */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-elevated/95 border border-indigo-500/40 text-foreground text-xs sm:text-sm font-semibold shadow-2xl flex items-center gap-2 animate-fade-in backdrop-blur-md">
          <NeuralStackLogo className="w-4 h-4" animated={false} />
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
