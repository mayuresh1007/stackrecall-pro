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
  FolderOpen,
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
  ShieldAlert,
  ShieldCheck,
  Smartphone,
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
  AlertCircle,
  Lock
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { NeuralStackLogo } from "../components/NeuralStackLogo";
import { AuthControls } from "../components/AuthControls";
import { AuthGate, ConfigRequiredGate } from "../components/AuthGate";
import { SubjectIcon, SUBJECT_ICON_OPTIONS, LogEventIcon } from "../components/SubjectIcon";
import { MobileBottomNav } from "../components/MobileBottomNav";
import { playChime, playStackSound, unlockAudio } from "../lib/audio";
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

  // ── Wall-Clock Timer Refs (Zero drift on mobile sleep / Strict Mode safe) ──
  const sprintEndAtRef = useRef(null);
  const sprintRemainingMsRef = useRef(25 * 60 * 1000);
  const sprintDurationSecondsRef = useRef(25 * 60);
  const sprintFinishedRef = useRef(false);
  const nextGapAtElapsedRef = useRef(450);
  const gapEndAtRef = useRef(null);
  const gapFinishedRef = useRef(false);
  const diffuseEndAtRef = useRef(null);
  const diffuseFinishedRef = useRef(false);
  const wakeLockRef = useRef(null);
  const toastTimeoutRef = useRef(null);
  const latestSprintMetaRef = useRef({
    pfSubjectId: '',
    pfTarget: '',
    sprintCue: ''
  });
  latestSprintMetaRef.current = { pfSubjectId, pfTarget, sprintCue };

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
  const [subjFormColor, setSubjFormColor] = useState('#5B6AF0');
  const [subjFormDesc, setSubjFormDesc] = useState('');
  const [formError, setFormError] = useState(null);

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
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(null), 3200);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, []);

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
    if (pct >= 0.7) return 'var(--emerald-solid)';
    if (pct >= 0.3) return 'var(--amber-solid)';
    return 'var(--danger-solid)';
  };

  const getRetentionTextColor = (pct) => {
    if (pct >= 0.7) return 'var(--emerald-text)';
    if (pct >= 0.3) return 'var(--amber-text)';
    return 'var(--danger-text)';
  };

  const handleCardKeyDown = (e, action) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  // ── Filtered & Due Cards ────────────────────────────────────────
  const now = isMounted ? Date.now() : 1734700000000;
  const dueCards = cards.filter(c => c.nextReviewAt <= now);
  const pinnedCards = cards.filter(c => c.isPinned);
  const filteredCards = selectedSubjectId === 'all'
    ? cards
    : cards.filter(c => c.subjectId === selectedSubjectId);

  const activeSubject = subjects.find(s => s.id === selectedSubjectId);

  // ── Wake Lock Helper (keeps mobile screen awake during focus sprints) ──
  const releaseWakeLock = () => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (lock && typeof lock.release === 'function') {
      lock.release().catch(() => {});
    }
  };

  const acquireWakeLock = async () => {
    if (typeof navigator === 'undefined' || !navigator.wakeLock) return;
    if (wakeLockRef.current) return;
    try {
      const lock = await navigator.wakeLock.request('screen');
      wakeLockRef.current = lock;
      lock.addEventListener?.('release', () => {
        if (wakeLockRef.current === lock) wakeLockRef.current = null;
      });
    } catch (_) {
      // Unsupported or rejected (low battery / background tab) — safe to ignore
    }
  };

  useEffect(() => {
    if (currentView === 'sprint' && isSprintRunning && !gapActive) {
      acquireWakeLock();
    } else {
      releaseWakeLock();
    }
    const handleVisibilityWake = () => {
      if (document.visibilityState === 'visible' && currentView === 'sprint' && isSprintRunning && !gapActive) {
        acquireWakeLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityWake);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityWake);
      releaseWakeLock();
    };
  }, [currentView, isSprintRunning, gapActive]);

  // ── Browser Tab Live Timer Title ────────────────────────────────
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const baseTitle = 'StackRecall Pro — The Neuroscience-Backed Learning Operating System';
    if (currentView === 'sprint') {
      const mins = Math.floor(sprintTimeRemaining / 60);
      const secs = String(sprintTimeRemaining % 60).padStart(2, '0');
      document.title = `${mins}:${secs} ${isSprintRunning && !gapActive ? '• Focus' : '• Paused'} | StackRecall Pro`;
    } else if (currentView === 'diffuse') {
      const mins = Math.floor(diffuseTimeRemaining / 60);
      const secs = String(diffuseTimeRemaining % 60).padStart(2, '0');
      document.title = `${mins}:${secs} • Recovery | StackRecall Pro`;
    } else {
      document.title = baseTitle;
    }
    return () => {
      document.title = baseTitle;
    };
  }, [currentView, sprintTimeRemaining, diffuseTimeRemaining, isSprintRunning, gapActive]);

  // ── Checkpoint 4: Wall-Clock Sprint Timer & Auto Gap Pauses ─────
  // Uses absolute end timestamp so mobile screen lock / background tab throttling
  // never drifts or drops time, and keeps all side effects outside state updaters
  // so React 19 Strict Mode never double-fires completion logs or chimes.
  useEffect(() => {
    if (currentView !== 'sprint' || !isSprintRunning || gapActive || sprintFinishedRef.current) {
      return;
    }

    if (!sprintEndAtRef.current) {
      sprintEndAtRef.current = Date.now() + sprintRemainingMsRef.current;
    }

    const syncSprintClock = () => {
      if (sprintFinishedRef.current || !sprintEndAtRef.current) return;
      const remainingMs = Math.max(0, sprintEndAtRef.current - Date.now());
      sprintRemainingMsRef.current = remainingMs;

      const remainingSecs = Math.ceil(remainingMs / 1000);
      const elapsedSecs = Math.max(0, sprintDurationSecondsRef.current - Math.floor(remainingMs / 1000));

      setSprintTimeRemaining(prev => (prev === remainingSecs ? prev : remainingSecs));
      setSprintElapsedSeconds(prev => (prev === elapsedSecs ? prev : elapsedSecs));

      if (remainingMs <= 0) {
        completeSprintSession(true);
        return;
      }

      // Trigger at most one 15s gap pause per 450s interval, skipping the final 15s
      if (gapPausesEnabled && elapsedSecs >= nextGapAtElapsedRef.current && remainingSecs > 15) {
        nextGapAtElapsedRef.current = (Math.floor(elapsedSecs / 450) + 1) * 450;
        startGapPause();
      }
    };

    syncSprintClock();
    const interval = setInterval(syncSprintClock, 250);
    document.addEventListener('visibilitychange', syncSprintClock);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncSprintClock);
    };
  }, [currentView, isSprintRunning, gapActive, gapPausesEnabled]);

  // ── Checkpoint 4: Wall-Clock Hippocampal Gap Pause Countdown ────
  useEffect(() => {
    if (!gapActive) return;
    if (!gapEndAtRef.current) {
      gapEndAtRef.current = Date.now() + 15_000;
    }
    gapFinishedRef.current = false;

    const syncGapClock = () => {
      if (gapFinishedRef.current || !gapEndAtRef.current) return;
      const remainingMs = Math.max(0, gapEndAtRef.current - Date.now());
      const remainingSecs = Math.ceil(remainingMs / 1000);
      setGapSecondsRemaining(prev => (prev === remainingSecs ? prev : remainingSecs));

      if (remainingMs <= 0) {
        gapFinishedRef.current = true;
        gapEndAtRef.current = null;
        setGapActive(false);
        setGapSecondsRemaining(15);
        // Resume sprint clock from exact saved remainingMs
        if (isSprintRunning && !sprintFinishedRef.current) {
          sprintEndAtRef.current = Date.now() + sprintRemainingMsRef.current;
        }
        playChime();
        recordLog(
          'GAP_PAUSE',
          latestSprintMetaRef.current.pfSubjectId,
          'Hippocampal Replay Micro-Pause Completed',
          '15s quiet neuro-replay at 20-30x speed.',
          '🧠 Replay'
        );
        showToast('🧠 Hippocampal replay complete — Flow auto-resumed.');
      }
    };

    syncGapClock();
    const gapInterval = setInterval(syncGapClock, 250);
    document.addEventListener('visibilitychange', syncGapClock);
    return () => {
      clearInterval(gapInterval);
      document.removeEventListener('visibilitychange', syncGapClock);
    };
  }, [gapActive, isSprintRunning]);

  // ── Checkpoint 8: Wall-Clock Diffuse Mode Timer ─────────────────
  useEffect(() => {
    if (currentView !== 'diffuse' || diffuseFinishedRef.current) return;
    if (!diffuseEndAtRef.current) {
      diffuseEndAtRef.current = Date.now() + diffuseTimeRemaining * 1000;
    }

    const syncDiffuseClock = () => {
      if (diffuseFinishedRef.current || !diffuseEndAtRef.current) return;
      const remainingMs = Math.max(0, diffuseEndAtRef.current - Date.now());
      const remainingSecs = Math.ceil(remainingMs / 1000);
      setDiffuseTimeRemaining(prev => (prev === remainingSecs ? prev : remainingSecs));

      if (remainingMs <= 0) {
        diffuseFinishedRef.current = true;
        diffuseEndAtRef.current = null;
        playChime();
        setCurrentView('command-deck');
      }
    };

    syncDiffuseClock();
    const interval = setInterval(syncDiffuseClock, 250);
    document.addEventListener('visibilitychange', syncDiffuseClock);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncDiffuseClock);
    };
  }, [currentView]);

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
    setFormError(null);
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

  const startGapPause = () => {
    if (gapActive || sprintFinishedRef.current) return;
    // Freeze exact remaining sprint milliseconds so the 15s gap does not eat focus time
    if (sprintEndAtRef.current) {
      sprintRemainingMsRef.current = Math.max(0, sprintEndAtRef.current - Date.now());
      sprintEndAtRef.current = null;
    }
    gapEndAtRef.current = Date.now() + 15_000;
    gapFinishedRef.current = false;
    setGapSecondsRemaining(15);
    setGapActive(true);
    playChime();
  };

  const skipGapPause = () => {
    gapFinishedRef.current = true;
    gapEndAtRef.current = null;
    setGapActive(false);
    setGapSecondsRemaining(15);
    if (isSprintRunning && !sprintFinishedRef.current) {
      sprintEndAtRef.current = Date.now() + sprintRemainingMsRef.current;
    }
    playChime();
  };

  const toggleSprintRunning = () => {
    if (gapActive || sprintFinishedRef.current) return;
    setIsSprintRunning(prev => {
      if (prev) {
        // Pausing: save exact remaining milliseconds
        if (sprintEndAtRef.current) {
          sprintRemainingMsRef.current = Math.max(0, sprintEndAtRef.current - Date.now());
          sprintEndAtRef.current = null;
        }
        const remainingSecs = Math.ceil(sprintRemainingMsRef.current / 1000);
        setSprintTimeRemaining(remainingSecs);
        return false;
      }
      // Resuming: anchor new wall-clock end timestamp
      sprintEndAtRef.current = Date.now() + sprintRemainingMsRef.current;
      unlockAudio();
      return true;
    });
  };

  const completeSprintSession = (completedNaturally = false) => {
    if (sprintFinishedRef.current) return;
    sprintFinishedRef.current = true;

    const remainingMs = sprintEndAtRef.current
      ? Math.max(0, sprintEndAtRef.current - Date.now())
      : sprintRemainingMsRef.current;
    sprintEndAtRef.current = null;
    sprintRemainingMsRef.current = 0;
    gapEndAtRef.current = null;
    gapFinishedRef.current = true;

    setGapActive(false);
    setIsSprintRunning(false);
    setSprintTimeRemaining(0);
    releaseWakeLock();

    const meta = latestSprintMetaRef.current;
    const totalSecs = sprintDurationSecondsRef.current;
    const elapsedSecs = completedNaturally
      ? totalSecs
      : Math.max(0, totalSecs - Math.round(remainingMs / 1000));
    const completedMinutes = Math.max(1, Math.round(elapsedSecs / 60));

    if (completedNaturally) {
      playChime();
    }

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

    recordLog('SPRINT_FINISH', meta.pfSubjectId, `Completed Sprint (${completedMinutes}m)`, `Target: ${meta.pfTarget}`, '🏆 Done');

    // Proceed to Closed-Book Feynman Blurt
    setFormError(null);
    setBlurtFeynman('');
    setBlurtSelfTest('');
    setBlurtAnchor(meta.sprintCue ? `Anchor word: ${meta.sprintCue}` : '');
    setCurrentView('blurt');
  };

  const handleLaunchSprint = () => {
    if (!pfTarget.trim()) {
      setFormError('Please enter your single target concept for this sprint.');
      return;
    }
    if (!pfPhoneLocked) {
      setFormError('Please confirm your phone is out of sight to protect working memory.');
      return;
    }
    setFormError(null);
    // Unlock Web Audio inside user gesture so chimes play on iOS/Android
    unlockAudio();

    const secs = pfDuration * 60;
    sprintDurationSecondsRef.current = secs;
    sprintRemainingMsRef.current = secs * 1000;
    sprintEndAtRef.current = Date.now() + secs * 1000;
    sprintFinishedRef.current = false;
    nextGapAtElapsedRef.current = 450;
    gapEndAtRef.current = null;
    gapFinishedRef.current = false;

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
    startGapPause();
  };

  const handleFinishSprint = () => {
    completeSprintSession(false);
  };

  const handleCancelSprint = () => {
    if (!confirm('Cancel this focus sprint? Elapsed time will not be logged.')) return;
    sprintFinishedRef.current = true;
    sprintEndAtRef.current = null;
    sprintRemainingMsRef.current = 0;
    gapEndAtRef.current = null;
    gapFinishedRef.current = true;
    setGapActive(false);
    setIsSprintRunning(false);
    releaseWakeLock();
    setCurrentView('command-deck');
  };

  // ── Checkpoint 5: Push to Knowledge Stack (Closed-Book Capture) ─
  const handlePushToStack = () => {
    if (!blurtFeynman.trim()) {
      setFormError('Write your concise Feynman synthesis before stacking (under 350 characters).');
      return;
    }
    if (blurtFeynman.length > 350) {
      setFormError(`Feynman synthesis is capped at 350 characters (currently ${blurtFeynman.length}).`);
      return;
    }
    if (!blurtSelfTest.trim()) {
      setFormError('Add a future self-test question for your next active recall drill.');
      return;
    }
    if (!blurtAnchor.trim()) {
      setFormError('Add an anchor analogy or link to connect this concept to existing knowledge.');
      return;
    }
    setFormError(null);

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
    diffuseFinishedRef.current = false;
    diffuseEndAtRef.current = Date.now() + 300_000;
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
    setFormError(null);
    setEditingSubject(null);
    setSubjFormName('');
    setSubjFormIcon('🟨');
    setSubjFormColor('#5B6AF0');
    setSubjFormDesc('');
    setShowSubjectModal(true);
  };

  const openEditSubjectModal = (subj) => {
    setFormError(null);
    setEditingSubject(subj);
    setSubjFormName(subj.name);
    setSubjFormIcon(subj.icon);
    setSubjFormColor(subj.color);
    setSubjFormDesc(subj.desc || '');
    setShowSubjectModal(true);
  };

  const handleSaveSubject = () => {
    if (!subjFormName.trim()) {
      setFormError('Subject name is required.');
      return;
    }
    setFormError(null);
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

      // Space to Pause / Resume sprint timer (ignored during gap pause overlay)
      if (e.key === ' ' && currentView === 'sprint' && !gapActive && !isInput) {
        e.preventDefault();
        toggleSprintRunning();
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
        } else if (showAccountModal) {
          setShowAccountModal(false);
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
    gapActive,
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
    showAccountModal,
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
    <div
      className="min-h-[100dvh] bg-background text-foreground transition-colors duration-200 antialiased font-sans selection:bg-brand/25 selection:text-brand-text"
      data-theme={theme}
    >
      {/* ═══════════════ APP HEADER (Clean Top Bar, Safe-Area Aware) ═══════════════ */}
      <header
        className={`sticky top-0 z-40 border-b border-subtle bg-header-glass backdrop-blur-xl pt-safe transition-all duration-300 ${
          currentView === 'sprint' || currentView === 'diffuse' ? 'hidden' : 'block'
        }`}
      >
        <div className="max-w-6xl mx-auto h-[60px] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo & Brand */}
          <button
            type="button"
            onClick={() => setCurrentView('command-deck')}
            className="flex items-center gap-2 cursor-pointer select-none group min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md pr-1"
            aria-label="StackRecall Pro Command Deck"
          >
            <NeuralStackLogo className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
            <div className="flex flex-col leading-none min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[15px] sm:text-base tracking-tight text-foreground truncate">StackRecall</span>
                <Badge variant="pro" className="hidden sm:inline-flex text-[9px] px-1.5 py-0 font-bold tracking-wider">PRO</Badge>
              </div>
              <span className="text-[10px] font-medium text-text-ter hidden sm:inline mt-0.5 tracking-wider uppercase">
                Learning OS
              </span>
            </div>
          </button>

          {/* Desktop Telemetry Pills */}
          <div className="hidden lg:flex items-center gap-2">
            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-subtle text-xs tabular-nums"
              title="Daily study streak"
            >
              <Flame className="w-3.5 h-3.5 text-amber" />
              <span className="font-bold text-foreground">{stats.dailyStreak}</span>
              <span className="text-text-ter">streak</span>
            </div>

            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-subtle text-xs tabular-nums"
              title="Total concepts stored in permanent stack"
            >
              <Sparkles className="w-3.5 h-3.5 text-brand-text" />
              <span className="font-bold text-foreground">{cards.length}</span>
              <span className="text-text-ter">stacked</span>
            </div>

            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-subtle text-xs tabular-nums"
              title="Total focused sprint minutes"
            >
              <Clock className="w-3.5 h-3.5 text-success-text" />
              <span className="font-bold text-foreground">{stats.totalSprintMinutes}m</span>
              <span className="text-text-ter">focus</span>
            </div>
          </div>

          {/* Right Action Controls (No overflow on 375px phones; secondary items live in bottom nav on mobile) */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            {/* Desktop Quick Recall */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => startRecallCheck('all')}
              className="relative hidden md:inline-flex border-brand/30 text-brand-text hover:bg-brand-dim font-semibold text-xs gap-1.5"
              title="Test Active Recall"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Recall</span>
              {dueCards.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0 rounded-full bg-warning text-white text-[10px] font-bold tabular-nums">
                  {dueCards.length}
                </span>
              )}
            </Button>

            {/* Desktop Logs */}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowLogModal(true)}
              className="hidden md:inline-flex text-xs px-3 gap-1.5"
              title="View activity audit trail"
            >
              <FileText className="w-3.5 h-3.5 text-text-sub" />
              <span>Logs</span>
              <span className="text-text-ter text-[11px] tabular-nums">{logs.length}</span>
            </Button>

            {/* Desktop Help */}
            <Link href="/help" className="hidden md:inline-flex">
              <Button
                variant="ghost"
                size="icon"
                className="text-text-sub hover:text-foreground"
                title="Neuroscience Guide & Help Center"
                aria-label="Help Center"
              >
                <HelpCircle className="w-4 h-4" />
              </Button>
            </Link>

            {/* Theme Toggle (Always accessible) */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              id="btn-theme-toggle"
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="text-text-sub hover:text-foreground"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-warning-text" />
              ) : (
                <Moon className="w-4 h-4 text-brand-text" />
              )}
            </Button>

            {/* Pro Upgrade / Status (icon-only on narrow phones so 320px headers never overflow) */}
            <Button
              variant="pro"
              size="sm"
              onClick={() => setShowProModal(true)}
              className="text-xs px-2.5 sm:px-3 gap-1.5 w-9 h-9 sm:w-auto sm:h-auto min-h-[36px] flex-shrink-0"
              aria-label={isPro ? 'StackRecall Pro active' : 'Upgrade to StackRecall Pro'}
              title={isPro ? 'StackRecall Pro active' : 'Upgrade to StackRecall Pro'}
            >
              <Crown className="w-4 h-4 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
              <span className="hidden sm:inline">{isPro ? 'Pro' : 'Upgrade'}</span>
            </Button>

            {/* Auth Controls */}
            <AuthControls
              isCloudSynced={isCloudSynced}
              isSyncing={isSyncing}
              syncError={syncError}
              onRetrySync={() => runCloudSync()}
              onOpenAccount={isCloudMode ? () => { setDeleteConfirmText(''); setShowAccountModal(true); } : null}
            />

            {/* Desktop Export / Import */}
            <Button
              variant="ghost"
              size="icon"
              onClick={exportAllData}
              title="Export Knowledge Stack as JSON"
              aria-label="Export JSON backup"
              className="hidden lg:inline-flex text-text-sub hover:text-foreground"
            >
              <Upload className="w-4 h-4" />
            </Button>

            <label
              className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-md hover:bg-hover text-text-sub hover:text-foreground cursor-pointer transition-colors"
              title="Import Knowledge Stack JSON"
              aria-label="Import JSON backup"
            >
              <Download className="w-4 h-4" />
              <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
            </label>
          </div>
        </div>
      </header>

      {/* ═══════════════ MAIN VIEWPORT CONTAINER ═══════════════ */}
      <main
        className={`max-w-6xl mx-auto px-4 sm:px-6 ${
          currentView === 'sprint' || currentView === 'diffuse'
            ? 'min-h-[100dvh] flex flex-col justify-center py-6 pt-safe pb-safe'
            : 'py-5 sm:py-8 bottom-nav-clearance md:pb-24'
        }`}
      >

        {/* Cloud Sync Error or Local Dev Mode Notice */}
        {isCloudMode && syncError && (
          <div className="mb-5 p-3.5 rounded-lg border border-destructive/30 bg-destructive-dim flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-destructive-text animate-fade-in">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>
                <strong className="font-semibold">Sync Notice:</strong> {syncError}
              </span>
            </div>
            <Button variant="secondary" size="xs" onClick={() => runCloudSync()}>
              Retry Sync
            </Button>
          </div>
        )}

        {!isCloudMode && (
          <div className="mb-5 px-3.5 py-2.5 rounded-lg border border-warning/30 bg-warning-dim flex items-center gap-2.5 text-xs text-warning-text animate-fade-in">
            <Cloud className="w-4 h-4 flex-shrink-0" />
            <span className="leading-snug">
              <strong className="font-semibold">Local Sandbox:</strong> Add Clerk &amp; Supabase keys in{' '}
              <code className="px-1.5 py-0.5 rounded bg-elevated/70 border border-warning/25 font-mono text-[11px]">.env.local</code>{' '}
              to enable private cloud sync.
            </span>
          </div>
        )}

        {/* ── VIEW 1: COMMAND DECK ── */}
        {currentView === 'command-deck' && (
          <div className="space-y-6">

            {/* Mobile Telemetry Bento Strip (visible < lg where header stats collapse) */}
            <div className="lg:hidden grid grid-cols-3 gap-2.5">
              <div className="rounded-lg border border-subtle bg-elevated px-3 py-2.5 shadow-card">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-text-ter">
                  <Flame className="w-3.5 h-3.5 text-amber" />
                  <span>Streak</span>
                </div>
                <div className="text-lg font-bold text-foreground tabular-nums mt-0.5">{stats.dailyStreak}d</div>
              </div>
              <div className="rounded-lg border border-subtle bg-elevated px-3 py-2.5 shadow-card">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-text-ter">
                  <Sparkles className="w-3.5 h-3.5 text-brand-text" />
                  <span>Stacked</span>
                </div>
                <div className="text-lg font-bold text-foreground tabular-nums mt-0.5">{cards.length}</div>
              </div>
              <div className="rounded-lg border border-subtle bg-elevated px-3 py-2.5 shadow-card">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-text-ter">
                  <Clock className="w-3.5 h-3.5 text-success-text" />
                  <span>Focus</span>
                </div>
                <div className="text-lg font-bold text-foreground tabular-nums mt-0.5">{stats.totalSprintMinutes}m</div>
              </div>
            </div>

            {/* Subject Workspaces Tab Bar */}
            <section aria-label="Subject workspaces" className="rounded-lg border border-subtle bg-elevated p-3.5 sm:p-4 shadow-card">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 font-semibold text-xs text-text-ter uppercase tracking-wider">
                  <FolderOpen className="w-4 h-4 text-brand-text" />
                  <span>Workspaces</span>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openNewSubjectModal}
                  className="gap-1.5 border-dashed text-text-sub hover:text-foreground hover:border-brand/60 text-xs min-h-[36px] h-9 px-3"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Folder</span>
                </Button>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none snap-x">
                <button
                  type="button"
                  aria-pressed={selectedSubjectId === 'all'}
                  className={`snap-start flex items-center gap-2 px-3.5 min-h-[40px] rounded-md text-xs sm:text-sm font-medium transition-all flex-shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selectedSubjectId === 'all'
                      ? 'bg-brand text-white border-brand shadow-sm'
                      : 'bg-surface hover:bg-hover text-text-sub hover:text-foreground border-subtle'
                  }`}
                  onClick={() => setSelectedSubjectId('all')}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>All Subjects</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                      selectedSubjectId === 'all' ? 'bg-white/20 text-white' : 'bg-hover text-text-ter'
                    }`}
                  >
                    {cards.length}
                  </span>
                </button>

                {subjects.map(subj => {
                  const count = cards.filter(c => c.subjectId === subj.id).length;
                  const isActive = selectedSubjectId === subj.id;
                  return (
                    <button
                      type="button"
                      key={subj.id}
                      aria-pressed={isActive}
                      className={`snap-start flex items-center gap-2 px-3.5 min-h-[40px] rounded-md text-xs sm:text-sm font-medium transition-all flex-shrink-0 border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isActive
                          ? 'bg-elevated text-foreground shadow-sm'
                          : 'bg-surface hover:bg-hover text-text-sub hover:text-foreground border-subtle'
                      }`}
                      style={isActive ? { borderColor: subj.color, boxShadow: `0 0 0 1px ${subj.color}40` } : undefined}
                      onClick={() => setSelectedSubjectId(subj.id)}
                    >
                      <span
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: subj.color }}
                        aria-hidden="true"
                      />
                      <SubjectIcon icon={subj.icon} className="w-3.5 h-3.5 text-text-sub" />
                      <span>{subj.name}</span>
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none bg-hover text-text-ter">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Subject Hero Card */}
            {selectedSubjectId !== 'all' && activeSubject && (
              <div
                className="rounded-lg border border-subtle bg-elevated p-4 sm:p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-[3px]"
                  style={{ backgroundColor: activeSubject.color }}
                />
                <div className="flex items-start gap-4">
                  <div
                    className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg flex items-center justify-center flex-shrink-0 border border-subtle bg-surface"
                    style={{ color: activeSubject.color }}
                  >
                    <SubjectIcon icon={activeSubject.icon} className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground truncate">
                        {activeSubject.name}
                      </h2>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditSubjectModal(activeSubject)}
                        aria-label={`Edit ${activeSubject.name}`}
                        title="Edit Subject"
                        className="text-text-ter hover:text-foreground flex-shrink-0"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    </div>
                    <p className="text-xs sm:text-sm text-text-sub mt-0.5 max-w-xl line-clamp-2">
                      {activeSubject.desc || 'Subject study stack.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 sm:gap-6 border-t md:border-t-0 md:border-l border-subtle pt-4 md:pt-0 md:pl-6">
                  <div className="flex items-center gap-5 sm:gap-6">
                    <div>
                      <div className="text-lg sm:text-xl font-bold text-foreground tabular-nums">{activeSubjCards.length}</div>
                      <div className="text-[11px] text-text-ter font-medium uppercase tracking-wide">Concepts</div>
                    </div>
                    <div>
                      <div
                        className="text-lg sm:text-xl font-bold tabular-nums"
                        style={{ color: activeSubjDue > 0 ? 'var(--amber-text)' : 'var(--text-primary)' }}
                      >
                        {activeSubjDue}
                      </div>
                      <div className="text-[11px] text-text-ter font-medium uppercase tracking-wide">Due</div>
                    </div>
                    <div>
                      <div
                        className="text-lg sm:text-xl font-bold tabular-nums"
                        style={{ color: getRetentionTextColor(avgRetention / 100) }}
                      >
                        {avgRetention}%
                      </div>
                      <div className="text-[11px] text-text-ter font-medium uppercase tracking-wide">Retention</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
                    <Button
                      size="sm"
                      onClick={() => initiateSprintFlow(activeSubject.id)}
                      className="flex-1 sm:flex-none gap-1.5 font-semibold text-xs"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Sprint</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => startRecallCheck(activeSubject.id)}
                      className="flex-1 sm:flex-none gap-1.5 text-xs"
                    >
                      <Zap className="w-3.5 h-3.5 text-warning-text" />
                      <span>Review</span>
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Checkpoint 7: Daily Recall Gate Banner */}
            {cards.length > 0 && selectedSubjectId === 'all' && (
              <button
                type="button"
                onClick={() => startRecallCheck('all')}
                className={`w-full rounded-lg border p-4 sm:p-5 transition-all duration-200 shadow-card group text-left flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  dueCards.length > 0
                    ? 'border-warning/35 bg-warning-dim/60 hover:border-warning/60'
                    : 'border-brand/25 bg-brand-dim/55 hover:border-brand/50'
                }`}
              >
                <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-md flex items-center justify-center flex-shrink-0 border ${
                      dueCards.length > 0
                        ? 'bg-warning-dim border-warning/35 text-warning-text'
                        : 'bg-brand-dim border-brand/25 text-brand-text'
                    }`}
                  >
                    <Zap className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-foreground">
                        {dueCards.length > 0
                          ? `Daily Recall Gate · ${dueCards.length} Due`
                          : 'Daily Recall Gate'}
                      </h3>
                      {dueCards.length > 0 ? (
                        <Badge variant="warning" className="text-[10px]">Action Recommended</Badge>
                      ) : (
                        <Badge variant="success" className="text-[10px]">Consolidated</Badge>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-text-sub mt-0.5 leading-snug line-clamp-2">
                      {dueCards.length > 0
                        ? 'Test decaying concepts before starting a new sprint to prevent retroactive interference.'
                        : 'All concepts are above threshold. Run a quick active-recall drill anytime.'}
                    </p>
                  </div>
                </div>

                <div
                  className={`flex items-center gap-1.5 flex-shrink-0 font-semibold text-xs transition-transform group-hover:translate-x-0.5 ${
                    dueCards.length > 0 ? 'text-warning-text' : 'text-brand-text'
                  }`}
                >
                  <span className="hidden sm:inline">{dueCards.length > 0 ? 'Review Now' : 'Practice'}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </button>
            )}

            {/* ── CHECKPOINT 1: 80/20 PARETO HIGH-YIELD SHELF ── */}
            {pinnedCards.length > 0 && selectedSubjectId === 'all' && (
              <section aria-label="Core 20 percent high-yield priorities" className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Star className="w-4 h-4 text-warning-text fill-current flex-shrink-0" />
                    <h3 className="text-sm sm:text-base font-bold text-foreground truncate">
                      Core 20% Priorities
                    </h3>
                    <Badge variant="warning" className="tabular-nums flex-shrink-0">
                      {pinnedCards.length}/3
                    </Badge>
                  </div>
                  <span className="text-xs text-text-ter hidden md:inline">
                    Highest-leverage concepts driving 80% of outcomes
                  </span>
                </div>

                {/* Snap-scroll horizontal carousel on mobile, 3-col grid on tablet/desktop */}
                <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 scrollbar-none -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-3 md:overflow-visible">
                  {pinnedCards.map(card => {
                    const retention = calculateRetention(card);
                    const retentionPct = Math.round(retention * 100);

                    return (
                      <div
                        key={card.id}
                        role="button"
                        tabIndex={0}
                        onClick={(e) => openActiveRecallCard(card, e)}
                        onKeyDown={(e) => handleCardKeyDown(e, () => openActiveRecallCard(card))}
                        className="snap-start min-w-[270px] w-[82vw] max-w-[340px] md:min-w-0 md:w-auto md:max-w-none flex-shrink-0 rounded-lg border border-warning/35 bg-elevated hover:border-warning/60 p-4 flex flex-col justify-between transition-all shadow-card cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-warning-text">
                              Core Priority
                            </span>
                            <button
                              type="button"
                              onClick={(e) => togglePin(card.id, e)}
                              aria-label={`Unpin ${card.concept}`}
                              title="Unpin priority"
                              className="w-9 h-9 -mr-2 -mt-2 rounded-md flex items-center justify-center text-warning-text hover:bg-warning-dim transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <Star className="w-4 h-4 fill-current" />
                            </button>
                          </div>
                          <h4 className="font-bold text-sm text-foreground group-hover:text-brand-text line-clamp-1">
                            {card.concept}
                          </h4>
                          <p className="text-xs text-text-sub line-clamp-2 leading-relaxed">
                            {card.selfTest}
                          </p>
                        </div>

                        <div className="pt-3 mt-3 border-t border-subtle space-y-2.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-text-ter">{STAGE_LABELS[card.stage]}</span>
                            <span className="font-mono font-bold tabular-nums" style={{ color: getRetentionTextColor(retention) }}>
                              {retentionPct}%
                            </span>
                          </div>
                          <Progress
                            value={retentionPct}
                            className="h-1.5"
                            indicatorColor={getRetentionColor(retention)}
                          />
                          <div className="flex items-center gap-2 pt-0.5">
                            <Button
                              size="xs"
                              variant="secondary"
                              onClick={(e) => {
                                e.stopPropagation();
                                openActiveRecallCard(card, e);
                              }}
                              className="flex-1 text-xs gap-1"
                            >
                              <Zap className="w-3 h-3" />
                              <span>Recall</span>
                            </Button>
                            <Button
                              size="xs"
                              onClick={(e) => {
                                e.stopPropagation();
                                initiateSprintFlow(card.subjectId);
                              }}
                              className="flex-1 text-xs gap-1"
                            >
                              <Play className="w-3 h-3 fill-current" />
                              <span>Sprint</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Section Header: Living Knowledge Stack */}
            <div className="flex flex-wrap items-end justify-between gap-2 pt-1">
              <div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
                  <span>Knowledge Stack</span>
                  <Badge variant="secondary" className="tabular-nums">
                    {filteredCards.length}
                  </Badge>
                </h3>
                <p className="text-xs sm:text-sm text-text-sub mt-0.5">
                  1 → 3 → 7 → 21 day spaced-decay engine. Tap any card to test retrieval closed-book.
                </p>
              </div>
            </div>

            {/* Knowledge Stack Grid */}
            {filteredCards.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
                {filteredCards.map(card => {
                  const cardSubj = subjects.find(s => s.id === card.subjectId);
                  const accentColor = cardSubj?.color || '#5B6AF0';
                  const retention = calculateRetention(card);
                  const retentionPct = Math.round(retention * 100);
                  const isDue = card.nextReviewAt <= now;

                  return (
                    <Card
                      key={card.id}
                      role="button"
                      tabIndex={0}
                      onClick={(e) => openActiveRecallCard(card, e)}
                      onKeyDown={(e) => handleCardKeyDown(e, () => openActiveRecallCard(card))}
                      className={`cursor-pointer hover:-translate-y-0.5 hover:shadow-elevated transition-all duration-150 group flex flex-col justify-between border-l-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isDue ? 'border-warning/50 hover:border-warning' : 'hover:border-focus'
                      }`}
                      style={{ borderLeftColor: isDue ? 'var(--amber-solid)' : accentColor }}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-bold text-sm sm:text-[15px] leading-snug text-foreground group-hover:text-brand-text transition-colors line-clamp-2 pt-0.5">
                            {card.concept}
                          </h4>
                          <button
                            type="button"
                            onClick={(e) => togglePin(card.id, e)}
                            aria-label={card.isPinned ? `Unpin ${card.concept}` : `Pin ${card.concept} to priorities`}
                            title={card.isPinned ? 'Core 80/20 Priority' : 'Pin to 80/20 Priorities (max 3)'}
                            className={`w-10 h-10 -mr-2 -mt-2 rounded-md flex items-center justify-center flex-shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                              card.isPinned
                                ? 'text-warning-text hover:bg-warning-dim'
                                : 'text-text-mut hover:text-warning-text hover:bg-hover'
                            }`}
                          >
                            <Star className={`w-4 h-4 ${card.isPinned ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <div className="mt-2.5 p-3 rounded-md bg-surface border border-subtle">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-text-ter block mb-1">
                            Retrieval Prompt
                          </span>
                          <p className="text-xs sm:text-[13px] line-clamp-2 font-medium text-foreground leading-relaxed">
                            {card.selfTest}
                          </p>
                        </div>
                      </CardHeader>

                      <CardContent className="pt-0 pb-3">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-text-ter font-medium flex items-center gap-1.5">
                              <span>Retention</span>
                              {isDue && (
                                <Badge variant="warning" className="text-[9px] px-1.5 py-0">Due</Badge>
                              )}
                            </span>
                            <span
                              className="font-bold font-mono tabular-nums"
                              style={{ color: getRetentionTextColor(retention) }}
                            >
                              {retentionPct}%
                            </span>
                          </div>
                          <Progress
                            value={retentionPct}
                            className="h-1.5"
                            indicatorColor={getRetentionColor(retention)}
                          />
                        </div>
                      </CardContent>

                      <CardFooter className="py-2.5 flex items-center justify-between gap-2 text-xs border-t border-subtle">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-surface border border-subtle text-foreground truncate max-w-[55%]">
                          <span
                            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: accentColor }}
                            aria-hidden="true"
                          />
                          <SubjectIcon icon={cardSubj?.icon} className="w-3 h-3 text-text-sub flex-shrink-0" />
                          <span className="truncate">{card.subjectName || cardSubj?.name}</span>
                        </span>

                        <span className="text-text-ter text-[11px] font-medium flex-shrink-0 tabular-nums">
                          Stage {card.stage + 1}/4
                        </span>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-subtle bg-elevated/50 bg-subtle-grid p-8 sm:p-14 text-center space-y-3">
                <div className="w-12 h-12 rounded-xl bg-brand-dim border border-brand/25 mx-auto flex items-center justify-center text-brand-text">
                  <Layers className="w-6 h-6" />
                </div>
                <h4 className="text-base sm:text-lg font-bold text-foreground">No concepts in this workspace yet</h4>
                <p className="text-xs sm:text-sm text-text-sub max-w-sm mx-auto leading-relaxed">
                  Complete your first focus sprint to synthesize a concept into the living Knowledge Stack.
                </p>
                <div className="pt-1">
                  <Button
                    onClick={() => initiateSprintFlow(selectedSubjectId !== 'all' ? selectedSubjectId : null)}
                    className="gap-2 font-semibold"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Start Focus Sprint</span>
                  </Button>
                </div>
              </div>
            )}

            {/* Desktop Primary Sprint FAB (mobile uses centered button in MobileBottomNav) */}
            <div className="hidden md:block fixed bottom-7 right-7 z-30">
              <Button
                size="lg"
                onClick={() => initiateSprintFlow()}
                className="rounded-full shadow-elevated gap-2.5 font-bold px-6 hover:scale-[1.03] transition-transform"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Start Focus Sprint</span>
              </Button>
            </div>
          </div>
        )}

        {/* ── VIEW 2: PRE-FLIGHT DISTRACTION & REGRET AIRLOCK ── */}
        {currentView === 'preflight' && (
          <div className="max-w-lg mx-auto py-2 sm:py-6">
            <Card className="border border-subtle shadow-modal rounded-xl overflow-hidden">
              <CardHeader className="border-b border-subtle bg-surface/60 pb-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Shield className="w-4 h-4 text-brand-text flex-shrink-0" />
                    <span className="font-bold text-xs sm:text-sm text-foreground truncate">Pre-Flight Airlock</span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge variant="outline" className="text-[11px] tabular-nums">
                      {pfStep} / 3
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => { setFormError(null); setCurrentView('command-deck'); }}
                      aria-label="Cancel sprint setup"
                      className="text-text-ter hover:text-foreground"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                {/* Segmented step progress bar */}
                <div className="grid grid-cols-3 gap-1.5 pt-3" aria-hidden="true">
                  {[1, 2, 3].map(step => (
                    <span
                      key={step}
                      className={`h-1 rounded-full transition-colors ${step <= pfStep ? 'bg-brand' : 'bg-hover'}`}
                    />
                  ))}
                </div>
              </CardHeader>

              <CardContent className="p-5 sm:p-6 space-y-5">
                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive-dim px-3 py-2.5 text-xs text-destructive-text"
                  >
                    <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Step 1: Single Target Concept & 80/20 Selector */}
                {pfStep === 1 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        Lock Onto 1 Concept
                      </h2>
                      <p className="text-xs sm:text-sm text-text-sub mt-1">
                        Zero multitasking. Choose one focused target for this sprint.
                      </p>
                    </div>

                    {pinnedCards.length > 0 && (
                      <div className="p-3 rounded-lg bg-warning-dim/60 border border-warning/30 space-y-2">
                        <div className="text-[11px] font-bold text-warning-text flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span>Quick-pick from Core 20% Priorities:</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {pinnedCards.map(p => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => {
                                setPfTarget(p.concept);
                                setPfSubjectId(p.subjectId);
                                setFormError(null);
                              }}
                              className="inline-flex items-center gap-1.5 text-xs px-3 min-h-[36px] rounded-md bg-elevated hover:bg-hover border border-subtle text-foreground text-left transition-colors"
                            >
                              <Star className="w-3 h-3 text-warning-text fill-current flex-shrink-0" />
                              <span className="truncate max-w-[200px]">{p.concept}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="pf-target" className="text-xs font-semibold text-text-sub">Target Concept</label>
                      <Input
                        id="pf-target"
                        placeholder='e.g. "Microtasks vs Macrotasks priority queue"'
                        value={pfTarget}
                        onChange={(e) => { setPfTarget(e.target.value); setFormError(null); }}
                        autoFocus
                        className="font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                      <div className="space-y-1.5">
                        <label htmlFor="pf-subject" className="text-xs font-semibold text-text-sub">Workspace</label>
                        <select
                          id="pf-subject"
                          className="flex min-h-[44px] h-11 w-full rounded-md border border-subtle bg-surface px-3 py-2 text-base sm:text-sm text-foreground shadow-sm focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                          value={pfSubjectId}
                          onChange={(e) => setPfSubjectId(e.target.value)}
                        >
                          {subjects.map(s => (
                            <option key={s.id} value={s.id}>{s.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs font-semibold text-text-sub block">Duration</span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {[15, 25, 45].map(d => (
                            <button
                              key={d}
                              type="button"
                              aria-pressed={pfDuration === d}
                              className={`min-h-[44px] h-11 rounded-md text-xs font-bold border tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                                pfDuration === d
                                  ? 'bg-brand text-white border-brand shadow-sm'
                                  : 'bg-surface text-text-sub border-subtle hover:bg-hover hover:text-foreground'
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
                      className="w-full font-semibold gap-1.5 mt-2"
                      onClick={() => {
                        if (!pfTarget.trim()) {
                          setFormError('Please enter your target concept.');
                          return;
                        }
                        setFormError(null);
                        setPfStep(2);
                      }}
                    >
                      <span>Next: Distraction Check</span>
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                )}

                {/* Step 2: Phone Out-of-Sight Confirmation */}
                {pfStep === 2 && (
                  <div className="space-y-4 animate-fade-in">
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                        Phone Out-of-Sight Protocol
                      </h2>
                      <p className="text-xs sm:text-sm text-text-sub mt-1">
                        Dr. Sahar Yousef &amp; UT Austin attention protocol.
                      </p>
                    </div>

                    <div className="p-3.5 rounded-lg border border-brand/25 bg-brand-dim/60 text-xs text-text-sub leading-relaxed space-y-1.5">
                      <div className="font-bold text-brand-text flex items-center gap-1.5">
                        <Brain className="w-4 h-4 flex-shrink-0" />
                        <span>Brain Drain Research</span>
                      </div>
                      <p>
                        Keeping a smartphone within view — even silent or face down — drains working memory capacity and lowers fluid reasoning.
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-pressed={pfPhoneLocked}
                      onClick={() => { setPfPhoneLocked(!pfPhoneLocked); setFormError(null); }}
                      className={`w-full p-4 rounded-lg border text-left transition-all flex items-center justify-between gap-3 min-h-[68px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        pfPhoneLocked
                          ? 'border-success/50 bg-success-dim/60'
                          : 'border-subtle bg-surface hover:bg-hover'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0 border ${
                            pfPhoneLocked
                              ? 'bg-success-dim border-success/40 text-success-text'
                              : 'bg-elevated border-subtle text-text-sub'
                          }`}
                        >
                          {pfPhoneLocked ? <ShieldCheck className="w-5 h-5" /> : <Smartphone className="w-5 h-5" />}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-foreground">Phone Out of Visual Sight</div>
                          <div className="text-xs text-text-sub">Another room, drawer, or zipped bag</div>
                        </div>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-md border flex items-center justify-center flex-shrink-0 transition-colors ${
                          pfPhoneLocked ? 'bg-success border-success text-white' : 'border-focus bg-elevated'
                        }`}
                      >
                        {pfPhoneLocked && <Check className="w-4 h-4 stroke-[3]" />}
                      </span>
                    </button>

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <Button variant="ghost" onClick={() => { setFormError(null); setPfStep(1); }}>Back</Button>
                      <Button
                        onClick={() => {
                          if (!pfPhoneLocked) {
                            setFormError('Confirm your phone is out of sight to proceed.');
                            return;
                          }
                          setFormError(null);
                          setPfStep(3);
                        }}
                        disabled={!pfPhoneLocked}
                        className="gap-1.5 font-semibold"
                      >
                        <span>Next: Mind Dump</span>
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
                        Worry &amp; Regret Shredder
                      </h2>
                      <p className="text-xs sm:text-sm text-text-sub mt-1">
                        Offload distracting thoughts so working memory starts clean.
                      </p>
                    </div>

                    <div className={`space-y-3 transition-all duration-500 ${shredAnimation ? 'scale-95 opacity-0 blur-sm' : 'scale-100 opacity-100'}`}>
                      <div className="space-y-1.5">
                        <label htmlFor="pf-worry" className="text-xs font-semibold text-text-sub block">
                          A · Open Loops &amp; Worries
                        </label>
                        <Textarea
                          id="pf-worry"
                          placeholder="Errands, unread messages, nagging tasks..."
                          rows={2}
                          value={pfWorryDump}
                          onChange={(e) => setPfWorryDump(e.target.value)}
                          className="min-h-[76px]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="pf-regret" className="text-xs font-semibold text-text-sub block">
                          B · Past Wasted Time
                        </label>
                        <Textarea
                          id="pf-regret"
                          placeholder="e.g. 'Earlier doesn't matter — this sprint is a clean slate.'"
                          rows={2}
                          value={pfRegretDump}
                          onChange={(e) => setPfRegretDump(e.target.value)}
                          className="min-h-[76px]"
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
                            showToast('Mental clutter shredded. Working memory cleared.');
                          }, 500);
                        }}
                        className="w-full gap-1.5 border-dashed border-destructive/35 text-destructive-text hover:bg-destructive-dim"
                      >
                        <Trash2 className="w-4 h-4" />
                        <span>Shred &amp; Clear</span>
                      </Button>
                    )}

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <Button variant="ghost" onClick={() => { setFormError(null); setPfStep(2); }}>Back</Button>
                      <Button onClick={handleLaunchSprint} className="gap-2 font-bold px-6">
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
        {currentView === 'sprint' && (() => {
          const sprintProgress = sprintDurationSeconds > 0
            ? Math.max(0, Math.min(1, sprintTimeRemaining / sprintDurationSeconds))
            : 0;
          const nextGapInSecs = Math.max(0, nextGapAtElapsedRef.current - sprintElapsedSeconds);
          const nextGapLabel = `${Math.floor(nextGapInSecs / 60)}:${String(nextGapInSecs % 60).padStart(2, '0')}`;

          return (
          <div className="w-full max-w-lg mx-auto flex flex-col items-center text-center space-y-5 sm:space-y-6">
            <div className="w-full flex items-center justify-between gap-2">
              <Badge variant="default" className="max-w-[70%] truncate">
                {subjects.find(s => s.id === pfSubjectId)?.name || 'Deep Focus'}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCancelSprint}
                className="text-text-ter hover:text-foreground text-xs gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </Button>
            </div>

            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground max-w-md mx-auto break-words">
                {pfTarget}
              </h2>
            </div>

            {/* Circular Timer Ring with subtle ambient glow */}
            <div className="relative w-52 h-52 sm:w-64 sm:h-64 flex items-center justify-center flex-shrink-0">
              <div
                aria-hidden="true"
                className="absolute inset-4 rounded-full bg-brand/10 blur-2xl pointer-events-none"
              />
              <svg className="relative w-full h-full -rotate-90 transform" viewBox="0 0 200 200" aria-hidden="true">
                <circle
                  cx="100"
                  cy="100"
                  r="88"
                  className="stroke-surface"
                  strokeWidth="7"
                  fill="none"
                />
                <circle
                  cx="100"
                  cy="100"
                  r="88"
                  stroke="var(--brand)"
                  strokeWidth="7"
                  strokeDasharray={CIRC}
                  strokeDashoffset={CIRC * (1 - sprintProgress)}
                  strokeLinecap="round"
                  fill="none"
                  className="transition-[stroke-dashoffset] duration-300 ease-linear"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl sm:text-5xl font-light tracking-tight font-mono tabular-nums text-foreground">
                  {Math.floor(sprintTimeRemaining / 60)}:{String(sprintTimeRemaining % 60).padStart(2, '0')}
                </span>
                <span className="text-[11px] text-text-ter uppercase tracking-wider font-semibold mt-1.5">
                  {gapActive ? 'Replay Pause' : isSprintRunning ? 'Deep Flow' : 'Paused'}
                </span>
              </div>
            </div>

            {/* Anti-Illusion Scratchpad */}
            <div className="w-full rounded-lg border border-subtle bg-elevated p-4 text-left space-y-2 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="sprint-cue" className="text-[11px] font-bold uppercase tracking-wider text-brand-text flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Anchor Scratchpad</span>
                </label>
                <span className="text-[11px] font-mono tabular-nums text-text-ter">
                  {sprintCue.length}/60
                </span>
              </div>
              <p className="text-xs text-text-sub leading-relaxed">
                Avoid full note-taking during study. Capture only 1–2 anchor keywords for your closed-book blurt:
              </p>
              <Input
                id="sprint-cue"
                placeholder="One anchor word or formula..."
                value={sprintCue}
                maxLength={60}
                onChange={(e) => setSprintCue(e.target.value)}
                className="font-mono"
              />
            </div>

            {/* Manual Gap Pause Trigger & Live Countdown */}
            <div className="w-full p-3.5 rounded-lg border border-subtle bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-2.5 min-w-0">
                <Brain className="w-4 h-4 text-neural-text flex-shrink-0" />
                <div className="text-xs text-text-sub leading-snug">
                  {gapPausesEnabled ? (
                    <span>
                      Next 15s replay pause in{' '}
                      <strong className="font-mono tabular-nums text-foreground">{nextGapLabel}</strong>
                    </span>
                  ) : (
                    <span>Auto replay pauses are turned off.</span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setGapPausesEnabled(prev => !prev)}
                  className="text-xs px-2.5"
                >
                  {gapPausesEnabled ? 'Auto: On' : 'Auto: Off'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={triggerManualGapPause}
                  className="text-xs border-neural/35 text-neural-text hover:bg-neural-dim"
                >
                  15s Pause
                </Button>
              </div>
            </div>

            {/* Sprint Primary Controls */}
            <div className="grid grid-cols-2 gap-3 w-full pt-1">
              <Button
                variant="secondary"
                size="lg"
                onClick={toggleSprintRunning}
                disabled={gapActive}
                className="gap-2 font-semibold"
              >
                {isSprintRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isSprintRunning ? 'Pause' : 'Resume'}</span>
              </Button>

              <Button
                variant="default"
                size="lg"
                onClick={handleFinishSprint}
                className="gap-2 font-semibold bg-success hover:opacity-90"
              >
                <Check className="w-4 h-4" />
                <span>Finish Sprint</span>
              </Button>
            </div>
          </div>
          );
        })()}

        {/* ── VIEW 4: CLOSED-BOOK FEYNMAN "BLURT" CAPTURE ── */}
        {currentView === 'blurt' && (
          <div className="max-w-xl mx-auto py-3 sm:py-6 space-y-5 animate-fade-in">
            <div className="p-4 rounded-lg border border-destructive/30 bg-destructive-dim flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-destructive-text flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-text-sub leading-relaxed">
                <strong className="text-destructive-text block font-bold mb-0.5">Closed-Book Active Recall</strong>
                Close books, videos, and docs. Retrieving from memory without peeking builds lasting synaptic pathways.
              </div>
            </div>

            <div className="space-y-1.5 text-center">
              <Badge variant="outline">
                {subjects.find(s => s.id === pfSubjectId)?.name || 'Feynman Synthesis'}
              </Badge>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{pfTarget}</h2>
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive-dim px-3 py-2.5 text-xs text-destructive-text"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="rounded-xl border border-subtle bg-elevated p-5 sm:p-6 shadow-card space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <label htmlFor="blurt-feynman" className="font-semibold text-foreground">
                    Feynman Synthesis
                  </label>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      blurtFeynman.length > 300 ? 'text-warning-text font-bold' : 'text-text-ter'
                    }`}
                  >
                    {blurtFeynman.length}/350
                  </span>
                </div>
                <Textarea
                  id="blurt-feynman"
                  placeholder="Explain this concept simply in your own words without jargon..."
                  rows={4}
                  maxLength={350}
                  value={blurtFeynman}
                  onChange={(e) => { setBlurtFeynman(e.target.value); setFormError(null); }}
                  autoFocus
                />
                <Progress
                  value={blurtFeynman.length}
                  max={350}
                  className="h-1"
                  indicatorColor={blurtFeynman.length > 315 ? 'var(--amber-solid)' : 'var(--brand)'}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="blurt-selftest" className="text-xs font-semibold text-foreground flex items-center justify-between gap-2">
                  <span>Self-Test Question <span className="text-destructive-text">*</span></span>
                  <span className="text-text-ter font-normal">Prompt for tomorrow</span>
                </label>
                <Input
                  id="blurt-selftest"
                  placeholder='e.g. "What triggers a microtask before a macrotask?"'
                  maxLength={200}
                  value={blurtSelfTest}
                  onChange={(e) => { setBlurtSelfTest(e.target.value); setFormError(null); }}
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="blurt-anchor" className="text-xs font-semibold text-foreground flex items-center justify-between gap-2">
                  <span>Anchor Analogy <span className="text-destructive-text">*</span></span>
                  <span className="text-text-ter font-normal">Link to prior knowledge</span>
                </label>
                <Input
                  id="blurt-anchor"
                  placeholder='e.g. "Like an ambulance cutting ahead at a red light"'
                  maxLength={150}
                  value={blurtAnchor}
                  onChange={(e) => { setBlurtAnchor(e.target.value); setFormError(null); }}
                />
              </div>

              <Button
                size="lg"
                onClick={handlePushToStack}
                className="w-full font-bold gap-2 mt-2"
              >
                <NeuralStackLogo className="w-4 h-4" animated={false} />
                <span>Push to Knowledge Stack</span>
                <kbd className="hidden sm:inline-flex text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono font-normal">
                  Ctrl+Enter
                </kbd>
              </Button>
            </div>
          </div>
        )}

        {/* ── VIEW 5: MANDATORY 5-MINUTE DIFFUSE MODE RECOVERY ── */}
        {currentView === 'diffuse' && (
          <div className="max-w-md mx-auto py-10 sm:py-16 text-center space-y-6">
            <div className="w-28 h-28 rounded-full bg-brand/15 mx-auto animate-breathe flex items-center justify-center border border-brand/25">
              <div className="w-16 h-16 rounded-full bg-brand/25 blur-md" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                5-Minute Diffuse Recovery
              </h2>
              <p className="text-xs sm:text-sm text-text-sub leading-relaxed max-w-sm mx-auto">
                Step away from screens. Walk, drink water, or look outside — no scrolling. Your default mode network is wiring synapses.
              </p>
            </div>

            <div className="text-5xl font-light font-mono tabular-nums text-foreground">
              {Math.floor(diffuseTimeRemaining / 60)}:{String(diffuseTimeRemaining % 60).padStart(2, '0')}
            </div>

            <Button
              variant="ghost"
              onClick={() => {
                diffuseFinishedRef.current = true;
                diffuseEndAtRef.current = null;
                setCurrentView('command-deck');
              }}
              className="text-text-sub hover:text-foreground text-xs"
            >
              Skip to Command Deck
            </Button>
          </div>
        )}

        {/* ── VIEW 6: RECALL CHECK QUEUE DRILL ── */}
        {currentView === 'recall' && (
          <div className="w-full max-w-xl mx-auto py-2 sm:py-6">
            {(() => {
              const currentCard = recallQueue[recallIndex];
              if (!currentCard) return null;
              const subj = subjects.find(s => s.id === currentCard.subjectId);
              const accentColor = subj?.color || '#5B6AF0';

              return (
                <div className="w-full space-y-4">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-text-sub">
                    <span className="tabular-nums">Card {recallIndex + 1} of {recallQueue.length}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setCurrentView('command-deck')}
                      className="text-text-ter hover:text-foreground gap-1.5"
                    >
                      <X className="w-4 h-4" />
                      <span>Exit</span>
                    </Button>
                  </div>

                  <Progress
                    value={recallIndex + 1}
                    max={recallQueue.length}
                    className="h-2"
                  />

                  <div className="fc-card-container w-full">
                    <div className={`fc-card ${recallFlipped ? 'flipped' : ''}`}>
                      {/* FRONT FACE */}
                      <div className="fc-face fc-front p-5 sm:p-8 justify-between">
                        <div className="w-full flex justify-center">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-surface border border-subtle text-foreground">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: accentColor }}
                              aria-hidden="true"
                            />
                            <SubjectIcon icon={subj?.icon} className="w-3.5 h-3.5 text-text-sub" />
                            <span>{currentCard.subjectName || subj?.name}</span>
                          </span>
                        </div>

                        <div className="my-auto py-6 space-y-2.5 text-center">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-text-ter">
                            Retrieval Prompt
                          </span>
                          <p className="text-lg sm:text-xl font-bold text-foreground leading-relaxed max-w-md mx-auto break-words">
                            {currentCard.selfTest}
                          </p>
                        </div>

                        <div className="w-full space-y-3 pt-2">
                          <Input
                            placeholder="Mentally recall or type your answer..."
                            value={recallUserAnswer}
                            onChange={(e) => setRecallUserAnswer(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') setRecallFlipped(true);
                            }}
                            autoFocus
                            className="text-center font-medium max-w-md mx-auto"
                          />

                          <Button
                            size="lg"
                            onClick={() => setRecallFlipped(true)}
                            className="w-full max-w-md mx-auto flex font-bold gap-2"
                          >
                            <Eye className="w-4 h-4" />
                            <span>Reveal Explanation</span>
                            <kbd className="hidden sm:inline-flex text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono font-normal">
                              Enter
                            </kbd>
                          </Button>
                        </div>
                      </div>

                      {/* BACK FACE */}
                      <div className="fc-face fc-back p-5 sm:p-8 justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 border-b border-subtle pb-3 mb-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-surface border border-subtle text-foreground">
                              <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: accentColor }}
                                aria-hidden="true"
                              />
                              <SubjectIcon icon={subj?.icon} className="w-3.5 h-3.5 text-text-sub" />
                              <span>{currentCard.subjectName || subj?.name}</span>
                            </span>
                            <span className="text-[11px] font-bold text-text-ter uppercase tracking-wider">
                              Feynman Synthesis
                            </span>
                          </div>

                          <div
                            className="rounded-lg p-4 sm:p-5 bg-surface border-l-4 text-sm text-foreground leading-relaxed break-words"
                            style={{ borderLeftColor: accentColor }}
                          >
                            {currentCard.feynman}
                          </div>

                          {currentCard.anchor && (
                            <div className="rounded-md p-3 bg-surface border border-subtle text-xs text-text-sub mt-3 leading-relaxed break-words">
                              <span className="font-bold text-foreground">Anchor: </span>
                              <span className="italic">{currentCard.anchor}</span>
                            </div>
                          )}
                        </div>

                        <div className="pt-5 border-t border-subtle space-y-2.5 mt-4">
                          <p className="text-xs font-medium text-text-ter text-center">
                            How accurately did you retrieve this?
                          </p>
                          <div className="grid grid-cols-3 gap-2.5 w-full">
                            <button
                              type="button"
                              onClick={() => handleQueueRecallRate('hard')}
                              className="min-h-[56px] flex flex-col items-center justify-center py-2 px-2 rounded-lg border border-destructive/30 bg-destructive-dim hover:opacity-90 text-destructive-text font-bold transition-all text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span className="flex items-center gap-1">
                                <kbd className="hidden sm:inline px-1 rounded bg-elevated/60 text-[10px] font-mono">1</kbd>
                                <span>Hard</span>
                              </span>
                              <span className="text-[10px] opacity-80 font-normal mt-0.5">Reset · 1d</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleQueueRecallRate('good')}
                              className="min-h-[56px] flex flex-col items-center justify-center py-2 px-2 rounded-lg border border-brand/30 bg-brand-dim hover:opacity-90 text-brand-text font-bold transition-all text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span className="flex items-center gap-1">
                                <kbd className="hidden sm:inline px-1 rounded bg-elevated/60 text-[10px] font-mono">2</kbd>
                                <span>Good</span>
                              </span>
                              <span className="text-[10px] opacity-80 font-normal mt-0.5">Next Stage</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleQueueRecallRate('easy')}
                              className="min-h-[56px] flex flex-col items-center justify-center py-2 px-2 rounded-lg border border-success/30 bg-success-dim hover:opacity-90 text-success-text font-bold transition-all text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            >
                              <span className="flex items-center gap-1">
                                <kbd className="hidden sm:inline px-1 rounded bg-elevated/60 text-[10px] font-mono">3</kbd>
                                <span>Easy</span>
                              </span>
                              <span className="text-[10px] opacity-80 font-normal mt-0.5">Jump +2</span>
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

      {/* ═══════════════ MOBILE BOTTOM NAVIGATION BAR (iOS TabView / Android NavBar) ═══════════════ */}
      {currentView !== 'sprint' && currentView !== 'diffuse' && (
        <MobileBottomNav
          currentView={currentView}
          dueCount={dueCards.length}
          onSelectDeck={() => setCurrentView('command-deck')}
          onStartRecall={() => startRecallCheck('all')}
          onStartSprint={() => initiateSprintFlow(selectedSubjectId !== 'all' ? selectedSubjectId : null)}
          onOpenLogs={() => setShowLogModal(true)}
        />
      )}

      {/* ═══════════════ CHECKPOINT 4: HIPPOCAMPAL GAP OVERLAY ═══════════════ */}
      {gapActive && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Hippocampal replay pause"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0D11]/95 backdrop-blur-2xl animate-fade-in text-[#F4F6FA] p-6 pt-safe pb-safe"
        >
          <div className="text-center max-w-sm mx-auto space-y-6">
            <div className="w-32 h-32 relative mx-auto flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 120 120" aria-hidden="true">
                <circle cx="60" cy="60" r="50" stroke="rgba(255,255,255,0.12)" strokeWidth="6" fill="none" />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  stroke="#A78BFA"
                  strokeWidth="6"
                  strokeDasharray={GAP_CIRC}
                  strokeDashoffset={GAP_CIRC * (1 - gapSecondsRemaining / 15)}
                  strokeLinecap="round"
                  fill="none"
                  className="transition-all duration-1000 ease-linear"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-light font-mono tabular-nums text-white">{gapSecondsRemaining}s</span>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#271B45] text-[#C4B5FD] border border-[#A78BFA]/35 text-[11px] font-bold uppercase tracking-wider">
                <Brain className="w-3.5 h-3.5" />
                <span>Hippocampal Replay</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Close Your Eyes Now</h2>
              <p className="text-sm text-[#B3BCCB] leading-relaxed">
                During this 15-second pause, your hippocampus replays the material at <strong className="text-white">20–30x speed</strong>, writing it into long-term memory.
              </p>
            </div>

            <Button
              variant="ghost"
              size="default"
              onClick={skipGapPause}
              className="text-xs text-[#B3BCCB] hover:text-white hover:bg-white/10"
            >
              Skip Pause &amp; Resume Flow
            </Button>
          </div>
        </div>
      )}

      {/* ═══════════════ CHECKPOINT 7: ACTIVE RECALL CARD MODAL ═══════════════ */}
      {activeRecallCard && (
        <Dialog
          open={Boolean(activeRecallCard)}
          onOpenChange={() => setActiveRecallCard(null)}
          ariaLabel={`Active recall for ${activeRecallCard.concept}`}
        >
          <DialogHeader>
            <DialogTitle className="truncate">
              <Zap className="w-4 h-4 text-warning-text flex-shrink-0" />
              <span className="truncate">{activeRecallCard.concept}</span>
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setActiveRecallCard(null)}
              aria-label="Close active recall"
              className="text-text-ter hover:text-foreground flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </Button>
          </DialogHeader>

          <DialogContent className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <Badge variant="default">
                {activeRecallCard.subjectName}
              </Badge>
              <span className="text-text-ter font-medium tabular-nums">
                {STAGE_LABELS[activeRecallCard.stage]} · {Math.round(calculateRetention(activeRecallCard) * 100)}%
              </span>
            </div>

            <div className="space-y-1.5 p-4 rounded-lg bg-surface border border-subtle">
              <span className="text-[11px] font-bold uppercase tracking-wider text-warning-text flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5" />
                <span>Retrieval Prompt</span>
              </span>
              <p className="text-sm sm:text-base font-semibold text-foreground pt-1 leading-relaxed">
                {activeRecallCard.selfTest}
              </p>
            </div>

            {!activeRecallFlipped ? (
              <div className="space-y-3">
                <Input
                  placeholder="Mentally commit or type your answer..."
                  value={activeRecallAnswer}
                  onChange={(e) => setActiveRecallAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setActiveRecallFlipped(true);
                  }}
                  autoFocus
                  className="font-medium"
                />

                <Button
                  size="lg"
                  onClick={() => setActiveRecallFlipped(true)}
                  className="w-full font-bold gap-2"
                >
                  <Eye className="w-4 h-4" />
                  <span>Reveal Feynman Explanation</span>
                </Button>
              </div>
            ) : (
              <div className="space-y-3 animate-fade-in">
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-brand-text">
                    Feynman Explanation
                  </span>
                  <div className="p-4 rounded-lg bg-surface border-l-4 border-brand text-sm text-foreground leading-relaxed">
                    {activeRecallCard.feynman}
                  </div>
                </div>

                {activeRecallCard.anchor && (
                  <div className="p-3 rounded-md bg-surface border border-subtle text-xs text-text-sub italic leading-relaxed">
                    <strong className="text-foreground not-italic font-semibold">Anchor: </strong>
                    {activeRecallCard.anchor}
                  </div>
                )}

                <div className="pt-3 border-t border-subtle space-y-2.5">
                  <span className="text-xs font-medium text-text-ter block text-center">
                    Grade your retrieval to update spaced decay:
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <Button
                      size="default"
                      variant="secondary"
                      onClick={() => handleGradeActiveRecall('hard')}
                      className="text-xs font-bold border-destructive/30 bg-destructive-dim text-destructive-text hover:opacity-90"
                    >
                      Hard (1d)
                    </Button>
                    <Button
                      size="default"
                      variant="secondary"
                      onClick={() => handleGradeActiveRecall('good')}
                      className="text-xs font-bold border-brand/30 bg-brand-dim text-brand-text hover:opacity-90"
                    >
                      Good (Next)
                    </Button>
                    <Button
                      size="default"
                      variant="secondary"
                      onClick={() => handleGradeActiveRecall('easy')}
                      className="text-xs font-bold border-success/30 bg-success-dim text-success-text hover:opacity-90"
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
        <Dialog open={showDailyGateModal} onOpenChange={setShowDailyGateModal} ariaLabel="Daily active recall gate">
          <DialogHeader>
            <DialogTitle className="text-warning-text">
              <Zap className="w-5 h-5" />
              <span>Daily Recall Gate</span>
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowDailyGateModal(false)}
              aria-label="Close daily recall gate"
              className="text-text-ter hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </Button>
          </DialogHeader>

          <DialogContent className="space-y-4">
            <div className="p-4 rounded-lg border border-warning/30 bg-warning-dim/60 space-y-1.5">
              <h4 className="font-bold text-sm text-foreground">
                {dueCards.length} decaying {dueCards.length === 1 ? 'concept' : 'concepts'} due for review
              </h4>
              <p className="text-xs text-text-sub leading-relaxed">
                Retrieving overdue concepts before starting a new sprint prevents retroactive interference and primes plasticity.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <Button
                onClick={() => startRecallCheck('all')}
                className="flex-1 font-bold gap-2 bg-warning hover:opacity-90 text-white"
              >
                <Zap className="w-4 h-4" />
                <span>Review First ({dueCards.length})</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => startPreflight(pendingSprintSubjectId)}
                className="text-text-sub hover:text-foreground"
              >
                Skip to Sprint
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* ═══════════════ CHECKPOINT 8: DEV BAR MECHANICS SIMULATOR ═══════════════ */}
      {process.env.NODE_ENV !== 'production' && (
        <div className="fixed bottom-[calc(4.75rem+var(--safe-bottom))] left-3 md:bottom-6 md:left-6 z-30">
          {!devBarExpanded ? (
            <button
              type="button"
              onClick={() => setDevBarExpanded(true)}
              className="flex items-center gap-1.5 px-3 min-h-[36px] rounded-full bg-elevated/95 hover:bg-hover border border-brand/35 text-[11px] font-semibold text-brand-text shadow-elevated backdrop-blur-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              title="Open Learning Science Test Dev Bar (Development Only)"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dev Mechanics</span>
            </button>
          ) : (
            <div className="rounded-xl border border-brand/35 bg-elevated/95 p-4 shadow-modal backdrop-blur-xl space-y-2.5 w-64 animate-fade-in text-xs">
              <div className="flex items-center justify-between border-b border-subtle pb-2">
                <span className="font-bold text-brand-text flex items-center gap-1.5">
                  <Brain className="w-3.5 h-3.5" />
                  <span>Dev Simulator</span>
                </span>
                <button
                  type="button"
                  onClick={() => setDevBarExpanded(false)}
                  aria-label="Close dev simulator"
                  className="w-8 h-8 -mr-1.5 rounded-md flex items-center justify-center text-text-ter hover:text-foreground hover:bg-hover"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-[11px] text-text-sub leading-snug">
                Test hippocampal gap pauses and spaced decay instantly:
              </p>

              <div className="space-y-1.5 pt-0.5">
                <Button
                  size="sm"
                  onClick={triggerManualGapPause}
                  className="w-full text-xs font-semibold gap-1.5 justify-start"
                >
                  <Brain className="w-3.5 h-3.5" />
                  <span>Gap Pause Now (15s)</span>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={simulateTimeDecay24h}
                  className="w-full text-xs font-semibold gap-1.5 justify-start border-warning/35 text-warning-text hover:bg-warning-dim"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Simulate +24h Decay</span>
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={resetDemoCards}
                  className="w-full text-xs text-text-ter hover:text-foreground justify-start gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Reset Demo Cards</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ MODAL: LOGS AUDIT TRAIL & DATA BACKUP ═══════════════ */}
      <Dialog open={showLogModal} onOpenChange={setShowLogModal} ariaLabel="Activity audit trail">
        <DialogHeader>
          <DialogTitle>
            <FileText className="w-5 h-5 text-brand-text" />
            <span>Activity Logs</span>
          </DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowLogModal(false)}
            aria-label="Close activity logs"
            className="text-text-ter hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <DialogContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-subtle">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Filter logs by subject"
                className="min-h-[38px] rounded-md border border-subtle bg-surface px-2.5 text-base sm:text-xs text-foreground focus:outline-none focus:border-brand"
                value={logFilterSubject}
                onChange={(e) => setLogFilterSubject(e.target.value)}
              >
                <option value="all">All Subjects</option>
                {subjects.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>

              <select
                aria-label="Filter logs by event type"
                className="min-h-[38px] rounded-md border border-subtle bg-surface px-2.5 text-base sm:text-xs text-foreground focus:outline-none focus:border-brand"
                value={logFilterType}
                onChange={(e) => setLogFilterType(e.target.value)}
              >
                <option value="all">All Events</option>
                <option value="SPRINT_FINISH">Sprint Completed</option>
                <option value="BLURT_STACK">Concept Stacked</option>
                <option value="RECALL_GRADE">Recall Check</option>
                <option value="GAP_PAUSE">Gap Pause</option>
              </select>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <Button variant="outline" size="xs" onClick={exportLogsCSV} className="gap-1.5">
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </Button>
              <Button variant="outline" size="xs" onClick={exportAllData} className="gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>Backup</span>
              </Button>
              <label className="inline-flex items-center justify-center gap-1.5 min-h-[36px] sm:min-h-[32px] px-2.5 rounded-sm border border-subtle bg-transparent hover:bg-hover text-xs font-semibold text-foreground cursor-pointer transition-colors">
                <Download className="w-3.5 h-3.5" />
                <span>Import</span>
                <input type="file" accept=".json" onChange={handleImportJSON} className="hidden" />
              </label>
            </div>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {displayLogs.length > 0 ? (
              displayLogs.map(log => (
                <div key={log.id} className="flex items-start gap-3 p-3 rounded-lg border border-subtle bg-surface/60 text-xs">
                  <LogEventIcon type={log.type} />
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-foreground truncate">{log.title}</span>
                      <span className="text-[11px] text-text-ter font-mono tabular-nums flex-shrink-0">
                        {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    {log.details && (
                      <p className="text-text-sub text-[11px] leading-relaxed">{log.details}</p>
                    )}
                    <span className="text-[10px] font-medium text-text-ter inline-block pt-0.5">
                      {log.subjectName}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-10 text-text-ter text-xs">No activity logged yet.</div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══════════════ MODAL: GO PRO (RAZORPAY INTEGRATION) ═══════════════ */}
      <Dialog open={showProModal} onOpenChange={setShowProModal} ariaLabel="StackRecall Pro membership">
        <DialogHeader>
          <DialogTitle className="text-warning-text">
            <Crown className="w-5 h-5" />
            <span>StackRecall Pro</span>
          </DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowProModal(false)}
            aria-label="Close Pro modal"
            className="text-text-ter hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <DialogContent className="space-y-4">
          {isPro ? (
            <div className="space-y-4 py-1">
              <div className="p-4 rounded-lg border border-success/30 bg-success-dim flex items-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-success-text flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-success-text">Active Pro Membership</h4>
                  <p className="text-xs text-text-sub mt-0.5 leading-relaxed">
                    Full access to unlimited workspaces, concept stacks, and cross-device cloud sync.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3.5 rounded-lg border border-subtle bg-surface">
                  <span className="text-[10px] text-text-ter uppercase font-bold">Workspaces</span>
                  <p className="font-bold text-foreground mt-0.5">Unlimited</p>
                </div>
                <div className="p-3.5 rounded-lg border border-subtle bg-surface">
                  <span className="text-[10px] text-text-ter uppercase font-bold">Concepts</span>
                  <p className="font-bold text-foreground mt-0.5">Unlimited</p>
                </div>
              </div>

              <Button onClick={() => setShowProModal(false)} className="w-full font-semibold">
                Back to Learning OS
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-lg border border-warning/30 bg-warning-dim/70 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-sm text-warning-text">Unlimited Memory Capacity</h4>
                  <Badge variant="pro">50% OFF</Badge>
                </div>
                <p className="text-xs text-text-sub leading-snug">
                  Built for engineers, medical students, researchers, and focused self-learners.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Select Pro plan">
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedProPlan === 'pro_lifetime'}
                  onClick={() => setSelectedProPlan('pro_lifetime')}
                  className={`p-4 rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selectedProPlan === 'pro_lifetime'
                      ? 'border-warning bg-warning-dim/50 ring-1 ring-warning/40'
                      : 'border-subtle bg-surface hover:border-focus'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-xs text-foreground">Lifetime Founder</span>
                    <Badge variant="warning" className="text-[9px] px-1.5 py-0">Best Value</Badge>
                  </div>
                  <div className="flex items-baseline gap-1.5 my-1 tabular-nums">
                    <span className="text-xl font-extrabold text-foreground">₹999</span>
                    <span className="text-xs text-text-ter line-through">₹1,999</span>
                    <span className="text-[10px] text-text-sub">once</span>
                  </div>
                  <p className="text-[11px] text-text-sub">Pay once, own forever across web &amp; mobile.</p>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedProPlan === 'pro_annual'}
                  onClick={() => setSelectedProPlan('pro_annual')}
                  className={`p-4 rounded-lg border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    selectedProPlan === 'pro_annual'
                      ? 'border-brand bg-brand-dim/60 ring-1 ring-brand/40'
                      : 'border-subtle bg-surface hover:border-focus'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-xs text-foreground">Annual Access</span>
                  </div>
                  <div className="flex items-baseline gap-1.5 my-1 tabular-nums">
                    <span className="text-xl font-extrabold text-foreground">₹499</span>
                    <span className="text-[10px] text-text-sub">/ year</span>
                  </div>
                  <p className="text-[11px] text-text-sub">Billed yearly. Cancel anytime.</p>
                </button>
              </div>

              <div className="space-y-2 text-xs text-text-sub pt-1">
                {[
                  'Unlimited Subject Workspaces (Free: 3)',
                  'Unlimited Permanent Stack Concepts (Free: 15)',
                  'Cross-Device Cloud Sync ready for iOS & Android',
                  'Full Activity Logs & CSV / JSON backup export',
                  'Adaptive Spaced Retention (Kukushkin Formula)'
                ].map(item => (
                  <div key={item} className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-success-text flex-shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-subtle space-y-2">
                <Button
                  size="lg"
                  onClick={() => handleRazorpayCheckout(selectedProPlan)}
                  disabled={isPaymentProcessing}
                  className="w-full font-bold bg-warning hover:opacity-90 text-white gap-2"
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
                        Upgrade — {selectedProPlan === 'pro_annual' ? '₹499/yr' : '₹999 Lifetime'}
                      </span>
                    </>
                  )}
                </Button>
                <p className="text-[11px] text-center text-text-ter flex items-center justify-center gap-1.5">
                  <Lock className="w-3 h-3" />
                  <span>Secured by Razorpay · UPI, Cards, Netbanking</span>
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ═══════════════ MODAL: NEW / EDIT SUBJECT ═══════════════ */}
      <Dialog open={showSubjectModal} onOpenChange={setShowSubjectModal} ariaLabel="Subject workspace form">
        <DialogHeader>
          <DialogTitle>
            <Folder className="w-5 h-5 text-brand-text" />
            <span>{editingSubject ? 'Edit Workspace' : 'New Workspace'}</span>
          </DialogTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowSubjectModal(false)}
            aria-label="Close workspace modal"
            className="text-text-ter hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </Button>
        </DialogHeader>

        <DialogContent className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive-dim px-3 py-2.5 text-xs text-destructive-text"
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="subj-name" className="text-xs font-semibold text-foreground">Workspace Name</label>
            <Input
              id="subj-name"
              placeholder='e.g. "Distributed Systems", "Rust", "Biochemistry"'
              value={subjFormName}
              onChange={(e) => { setSubjFormName(e.target.value); setFormError(null); }}
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground block">Icon</span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {SUBJECT_ICON_OPTIONS.map(({ key, label, value, Icon }) => {
                const selected = subjFormIcon === value || subjFormIcon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={label}
                    aria-pressed={selected}
                    title={label}
                    onClick={() => setSubjFormIcon(value)}
                    className={`min-h-[44px] min-w-[44px] rounded-md border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected
                        ? 'border-brand bg-brand-dim text-brand-text'
                        : 'border-subtle bg-surface text-text-sub hover:bg-hover hover:text-foreground'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-foreground block">Accent Color</span>
            <div className="flex flex-wrap items-center gap-2.5">
              {[
                { hex: '#5B6AF0', label: 'Cobalt' },
                { hex: '#10B981', label: 'Emerald' },
                { hex: '#F59E0B', label: 'Amber' },
                { hex: '#EF4444', label: 'Coral' },
                { hex: '#EC4899', label: 'Rose' },
                { hex: '#0EA5E9', label: 'Sky' }
              ].map(({ hex, label }) => {
                const selected = subjFormColor === hex;
                return (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`${label} accent`}
                    aria-pressed={selected}
                    onClick={() => setSubjFormColor(hex)}
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      selected ? 'scale-105 ring-2 ring-offset-2 ring-offset-elevated ring-foreground' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  >
                    {selected && <Check className="w-4 h-4 text-white stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="subj-desc" className="text-xs font-semibold text-foreground">Description (Optional)</label>
            <Textarea
              id="subj-desc"
              placeholder="What core competencies or domains belong here?"
              rows={2}
              value={subjFormDesc}
              onChange={(e) => setSubjFormDesc(e.target.value)}
              className="min-h-[80px]"
            />
          </div>
        </DialogContent>

        <DialogFooter>
          {editingSubject && (
            <Button
              variant="destructive"
              size="default"
              onClick={() => handleDeleteSubject(editingSubject.id)}
              className="sm:mr-auto text-xs"
            >
              Delete Folder
            </Button>
          )}
          <Button variant="ghost" size="default" onClick={() => setShowSubjectModal(false)} className="text-xs">
            Cancel
          </Button>
          <Button size="default" onClick={handleSaveSubject} className="text-xs font-semibold">
            Save Folder
          </Button>
        </DialogFooter>
      </Dialog>

      {/* ═══════════════ MODAL: ACCOUNT, PRIVACY & DATA DELETION ═══════════════ */}
      {isCloudMode && (
        <Dialog open={showAccountModal} onOpenChange={setShowAccountModal} ariaLabel="Account and privacy settings">
          <DialogHeader>
            <DialogTitle>
              <Shield className="w-5 h-5 text-brand-text" />
              <span>Account &amp; Privacy</span>
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowAccountModal(false)}
              aria-label="Close account modal"
              className="text-text-ter hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </Button>
          </DialogHeader>

          <DialogContent className="space-y-4">
            <div className="p-4 rounded-lg border border-subtle bg-surface space-y-1 text-xs">
              <div className="text-[10px] uppercase font-bold text-text-ter tracking-wider">Private Account</div>
              <div className="font-semibold text-foreground break-all">{currentUserProfile?.email || activeUserId}</div>
              <div className="text-text-sub">
                Plan: <strong className="text-foreground">{isPro ? 'StackRecall Pro' : 'Free Tier (3 subjects / 15 cards)'}</strong>
              </div>
              <div className="text-[11px] text-text-ter leading-relaxed pt-0.5">
                Subjects, cards, logs, and stats are strictly isolated to your account ID.
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" className="text-xs gap-1.5" onClick={exportAllData}>
                <Upload className="w-3.5 h-3.5" />
                <span>Export Data (JSON)</span>
              </Button>
              <Button variant="secondary" size="sm" className="text-xs gap-1.5" onClick={handleCleanSignOut}>
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out &amp; Clear Cache</span>
              </Button>
            </div>

            <div className="p-4 rounded-lg border border-destructive/30 bg-destructive-dim space-y-2.5">
              <div className="text-xs font-bold text-destructive-text flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span>Permanently Delete Account</span>
              </div>
              <p className="text-xs text-text-sub leading-relaxed">
                This permanently deletes your profile, workspaces, cards, logs, and stats. Type <strong className="text-foreground">DELETE</strong> to confirm.
              </p>
              <Input
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE to confirm"
              />
              <Button
                variant="destructive"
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
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(5.25rem+var(--safe-bottom))] md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-full bg-elevated/95 border border-brand/35 text-foreground text-xs sm:text-sm font-semibold shadow-modal flex items-center gap-2 animate-fade-in backdrop-blur-md"
        >
          <NeuralStackLogo className="w-4 h-4 flex-shrink-0" animated={false} />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
