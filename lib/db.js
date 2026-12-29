/**
 * Unified Multi-User Data Access Layer for StackRecall Pro.
 * Enforces strict data isolation per user (keyed strictly by verified Clerk userId).
 *
 * Security invariants:
 * - Server-side Supabase access uses SUPABASE_SERVICE_ROLE_KEY ONLY (never anon key).
 * - In production, Supabase errors throw (never silently fall back to a local file store).
 * - All mutations whitelist allowed fields and forbid cross-tenant user_id / id reassignment.
 * - Privileged fields (is_pro, pro_plan, pro_activated_at, onboarded_at) are mutated ONLY
 *   by dedicated server helpers (setUserPro, markUserOnboarded), never via client payloads.
 * - Deletes on subjects & cards write deleted_at tombstones so future Android/iOS apps
 *   can perform offline-first delta sync via updated_at cursors.
 * - Local file store (.data/store.json) is strictly limited to non-production dev/test.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';

export class DbError extends Error {
  constructor(message, { code = 'DB_ERROR', status = 500 } = {}) {
    super(message);
    this.name = 'DbError';
    this.code = code;
    this.status = status;
  }
}

// ------------------------------------------------------------------------------
// Supabase Client Initialization (Server-Side Service Role Only)
// ------------------------------------------------------------------------------
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const hasSupabaseUrl = Boolean(
  supabaseUrl &&
  !supabaseUrl.includes('your-project-id') &&
  !supabaseUrl.includes('your_')
);

const hasServiceRoleKey = Boolean(
  serviceRoleKey &&
  !serviceRoleKey.includes('your-') &&
  !serviceRoleKey.includes('your_')
);

if (hasSupabaseUrl && !hasServiceRoleKey) {
  console.error(
    '[DB] SUPABASE_SERVICE_ROLE_KEY is missing or still a placeholder. ' +
    'Server-side database operations require the service role key (never use anon key in lib/db.js).'
  );
}

let supabaseClient = null;
if (hasSupabaseUrl && hasServiceRoleKey) {
  try {
    supabaseClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
  } catch (err) {
    console.error('[DB] Failed to initialize Supabase client:', err.message);
  }
}

export function getDbMode() {
  if (supabaseClient) return 'supabase_postgres';
  const isProd = process.env.NODE_ENV === 'production';
  const allowLocalInProd = process.env.ALLOW_LOCAL_FILE_STORE === 'true';
  if (!isProd || allowLocalInProd) return 'local_file_dev';
  return 'unconfigured_prod';
}

function assertLocalStoreAllowed() {
  const mode = getDbMode();
  if (mode === 'unconfigured_prod') {
    throw new DbError(
      'Database is not configured for production. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
      { code: 'DATABASE_NOT_CONFIGURED', status: 503 }
    );
  }
}

function throwSupabaseError(operation, error) {
  console.error(`[DB:Supabase] ${operation} failed:`, error.message);
  if (error.code === '23505') {
    throw new DbError('Resource ID already exists.', { code: 'ID_CONFLICT', status: 409 });
  }
  if (error.code === '23503') {
    throw new DbError('Referenced user or resource does not exist.', { code: 'FOREIGN_KEY_VIOLATION', status: 400 });
  }
  throw new DbError(`Database error during ${operation}.`, { code: 'DB_ERROR', status: 500 });
}

// ------------------------------------------------------------------------------
// Local File Store (Strictly for Development & Vitest Unit Tests)
// ------------------------------------------------------------------------------
const DATA_DIR = path.join(process.cwd(), '.data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

let memStore = null;

function emptyStore() {
  return {
    users: {},
    subjects: {},
    cards: {},
    logs: {},
    stats: {},
    transactions: {}
  };
}

function getLocalStore() {
  assertLocalStoreAllowed();
  if (memStore) return memStore;

  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STORE_FILE)) {
      memStore = emptyStore();
      fs.writeFileSync(STORE_FILE, JSON.stringify(memStore, null, 2), 'utf-8');
      return memStore;
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    if (!raw || !raw.trim()) {
      memStore = emptyStore();
      return memStore;
    }
    const parsed = JSON.parse(raw);
    memStore = { ...emptyStore(), ...parsed };
    return memStore;
  } catch (err) {
    if (err instanceof DbError) throw err;
    if (memStore) return memStore;
    memStore = emptyStore();
    return memStore;
  }
}

function saveLocalStore(store) {
  assertLocalStoreAllowed();
  memStore = store;
  let tmpFile = null;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    tmpFile = path.join(DATA_DIR, `store.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`);
    fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpFile, STORE_FILE);
  } catch (err) {
    // Clean up failed temp file and fall back to direct write (Windows file locks)
    if (tmpFile) {
      try { fs.unlinkSync(tmpFile); } catch (_) {}
    }
    try {
      fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf-8');
    } catch (e) {
      console.error('[DB] Error saving local store:', e);
    }
  }
}

function findLocalOwner(bucket, recordId) {
  const store = getLocalStore();
  for (const [ownerId, records] of Object.entries(store[bucket] || {})) {
    if (Array.isArray(records) && records.some(r => r.id === recordId)) {
      return ownerId;
    }
  }
  return null;
}

function requireUserId(userId) {
  if (!userId || typeof userId !== 'string' || !userId.trim()) {
    throw new DbError('Valid userId is required.', { code: 'UNAUTHORIZED', status: 401 });
  }
  return userId.trim();
}

function parseSinceMs(since) {
  if (!since) return null;
  const ms = Date.parse(since);
  return Number.isNaN(ms) ? null : ms;
}

// ==============================================================================
// 1. User Management & Entitlements
// ==============================================================================

export async function getUser(userId) {
  if (!userId) return null;

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) throwSupabaseError('getUser', error);
    return data || null;
  }

  const store = getLocalStore();
  return store.users[userId] || null;
}

/**
 * Create or update basic user identity fields ONLY.
 * Privileged billing/onboarding fields (is_pro, pro_plan, pro_activated_at, onboarded_at)
 * can NEVER be set through this helper.
 */
export async function upsertUser(userId, userData = {}) {
  const uid = requireUserId(userId);
  const now = new Date().toISOString();
  const existing = await getUser(uid);

  const userPayload = {
    id: uid,
    email: typeof userData.email === 'string' ? userData.email : (existing?.email || ''),
    name: typeof userData.name === 'string' ? userData.name : (existing?.name || ''),
    is_pro: Boolean(existing?.is_pro),
    pro_plan: existing?.pro_plan || null,
    pro_activated_at: existing?.pro_activated_at || null,
    onboarded_at: existing?.onboarded_at || null,
    created_at: existing?.created_at || now,
    updated_at: now
  };

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('users')
      .upsert(userPayload, { onConflict: 'id' })
      .select()
      .single();
    if (error) throwSupabaseError('upsertUser', error);
    return data;
  }

  const store = getLocalStore();
  store.users[uid] = userPayload;
  saveLocalStore(store);
  return userPayload;
}

export async function updateUserProfile(userId, { name } = {}) {
  const uid = requireUserId(userId);
  const now = new Date().toISOString();
  const updateData = { updated_at: now };
  if (typeof name === 'string') {
    updateData.name = name.trim().slice(0, 120);
  }

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('users')
      .update(updateData)
      .eq('id', uid)
      .select()
      .maybeSingle();
    if (error) throwSupabaseError('updateUserProfile', error);
    return data || null;
  }

  const store = getLocalStore();
  if (!store.users[uid]) return null;
  store.users[uid] = { ...store.users[uid], ...updateData };
  saveLocalStore(store);
  return store.users[uid];
}

export async function markUserOnboarded(userId) {
  const uid = requireUserId(userId);
  const now = new Date().toISOString();

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('users')
      .update({ onboarded_at: now, updated_at: now })
      .eq('id', uid)
      .select()
      .maybeSingle();
    if (error) throwSupabaseError('markUserOnboarded', error);
    return data || null;
  }

  const store = getLocalStore();
  if (!store.users[uid]) return null;
  store.users[uid] = { ...store.users[uid], onboarded_at: now, updated_at: now };
  saveLocalStore(store);
  return store.users[uid];
}

/**
 * Server-only Pro entitlement updater (called exclusively after verified Razorpay payment).
 */
export async function setUserPro(userId, { isPro = true, plan = 'pro_lifetime' } = {}) {
  const uid = requireUserId(userId);
  const now = new Date().toISOString();
  const normalizedPlan = plan === 'pro_annual' ? 'pro_annual' : (plan === 'lifetime' ? 'pro_lifetime' : plan);
  const updateData = {
    is_pro: Boolean(isPro),
    pro_plan: isPro ? normalizedPlan : null,
    pro_activated_at: isPro ? now : null,
    updated_at: now
  };

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('users')
      .update(updateData)
      .eq('id', uid)
      .select()
      .maybeSingle();
    if (error) throwSupabaseError('setUserPro', error);
    if (!data) {
      const { data: inserted, error: insertError } = await supabaseClient
        .from('users')
        .insert({ id: uid, created_at: now, ...updateData })
        .select()
        .single();
      if (insertError) throwSupabaseError('setUserPro:insert', insertError);
      return inserted;
    }
    return data;
  }

  const store = getLocalStore();
  if (store.users[uid]) {
    store.users[uid] = { ...store.users[uid], ...updateData };
  } else {
    store.users[uid] = { id: uid, email: '', name: '', onboarded_at: null, created_at: now, ...updateData };
  }
  saveLocalStore(store);
  return store.users[uid];
}

/**
 * Permanently wipe a single user's entire data footprint (GDPR / App Store / Play Store compliance).
 */
export async function deleteUserAccount(userId) {
  const uid = requireUserId(userId);

  if (supabaseClient) {
    // ON DELETE CASCADE removes child rows; deleting users row clears everything atomically
    const { error } = await supabaseClient.from('users').delete().eq('id', uid);
    if (error) throwSupabaseError('deleteUserAccount', error);
    return true;
  }

  const store = getLocalStore();
  delete store.users[uid];
  delete store.subjects[uid];
  delete store.cards[uid];
  delete store.logs[uid];
  delete store.stats[uid];
  delete store.transactions[uid];
  saveLocalStore(store);
  return true;
}

// ==============================================================================
// 2. Subjects / Knowledge Workspaces (Isolated by userId)
// ==============================================================================

export async function getSubjects(userId, { includeDeleted = false, since = null } = {}) {
  if (!userId) return [];
  const sinceMs = parseSinceMs(since);

  if (supabaseClient) {
    let query = supabaseClient
      .from('subjects')
      .select('*')
      .eq('user_id', userId);
    if (!includeDeleted) {
      query = query.is('deleted_at', null);
    }
    if (sinceMs !== null) {
      query = query.gt('updated_at', new Date(sinceMs).toISOString());
    }
    const { data, error } = await query.order('created_at', { ascending: true });
    if (error) throwSupabaseError('getSubjects', error);
    return (data || []).map(normalizeSubject);
  }

  const store = getLocalStore();
  let list = (store.subjects[userId] || []).map(normalizeSubject);
  if (!includeDeleted) {
    list = list.filter(s => !s.deletedAt);
  }
  if (sinceMs !== null) {
    list = list.filter(s => Date.parse(s.updatedAt || s.createdAt || 0) > sinceMs);
  }
  return list;
}

export async function getSubjectById(userId, subjectId) {
  if (!userId || !subjectId) return null;

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('subjects')
      .select('*')
      .eq('id', subjectId)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .maybeSingle();
    if (error) throwSupabaseError('getSubjectById', error);
    return data ? normalizeSubject(data) : null;
  }

  const store = getLocalStore();
  const found = (store.subjects[userId] || []).find(s => s.id === subjectId && !s.deleted_at);
  return found ? normalizeSubject(found) : null;
}

export async function createSubject(userId, subject = {}) {
  const uid = requireUserId(userId);
  const id = subject.id && typeof subject.id === 'string' && subject.id.trim()
    ? subject.id.trim()
    : `subj-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  const record = {
    id,
    user_id: uid,
    name: String(subject.name || '').trim().slice(0, 80),
    icon: String(subject.icon || '📁').slice(0, 8),
    color: String(subject.color || '#6366F1').slice(0, 20),
    desc: String(subject.desc || '').trim().slice(0, 400),
    deleted_at: null,
    created_at: subject.created_at || (subject.createdAt ? new Date(subject.createdAt).toISOString() : now),
    updated_at: now
  };

  if (supabaseClient) {
    // Check if ID already exists for another user (prevents cross-tenant collision)
    const { data: existing, error: lookupErr } = await supabaseClient
      .from('subjects')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();
    if (lookupErr) throwSupabaseError('createSubject:lookup', lookupErr);
    if (existing && existing.user_id !== uid) {
      throw new DbError('Subject ID conflict.', { code: 'ID_CONFLICT', status: 409 });
    }
    if (existing && existing.user_id === uid) {
      // Idempotent retry for same user (mobile offline queue safe)
      const { data, error } = await supabaseClient
        .from('subjects')
        .update({
          name: record.name,
          icon: record.icon,
          color: record.color,
          desc: record.desc,
          deleted_at: null,
          updated_at: now
        })
        .eq('id', id)
        .eq('user_id', uid)
        .select()
        .single();
      if (error) throwSupabaseError('createSubject:idempotent', error);
      return normalizeSubject(data);
    }

    const { data, error } = await supabaseClient
      .from('subjects')
      .insert(record)
      .select()
      .single();
    if (error) throwSupabaseError('createSubject', error);
    return normalizeSubject(data);
  }

  const owner = findLocalOwner('subjects', id);
  if (owner && owner !== uid) {
    throw new DbError('Subject ID conflict.', { code: 'ID_CONFLICT', status: 409 });
  }

  const store = getLocalStore();
  if (!store.subjects[uid]) store.subjects[uid] = [];
  const existingIdx = store.subjects[uid].findIndex(s => s.id === id);
  if (existingIdx !== -1) {
    store.subjects[uid][existingIdx] = {
      ...store.subjects[uid][existingIdx],
      name: record.name,
      icon: record.icon,
      color: record.color,
      desc: record.desc,
      deleted_at: null,
      updated_at: now
    };
    saveLocalStore(store);
    return normalizeSubject(store.subjects[uid][existingIdx]);
  }
  store.subjects[uid].push(record);
  saveLocalStore(store);
  return normalizeSubject(record);
}

export async function updateSubject(userId, subjectId, updateData = {}) {
  const uid = requireUserId(userId);
  if (!subjectId) throw new DbError('subjectId is required.', { code: 'BAD_REQUEST', status: 400 });

  const now = new Date().toISOString();
  // Strict field whitelist — never allow id, user_id, created_at, deleted_at injection
  const payload = { updated_at: now };
  if (updateData.name !== undefined) payload.name = String(updateData.name).trim().slice(0, 80);
  if (updateData.icon !== undefined) payload.icon = String(updateData.icon).slice(0, 8);
  if (updateData.color !== undefined) payload.color = String(updateData.color).slice(0, 20);
  if (updateData.desc !== undefined) payload.desc = String(updateData.desc).trim().slice(0, 400);

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('subjects')
      .update(payload)
      .eq('id', subjectId)
      .eq('user_id', uid)
      .is('deleted_at', null)
      .select()
      .maybeSingle();
    if (error) throwSupabaseError('updateSubject', error);
    return data ? normalizeSubject(data) : null;
  }

  const store = getLocalStore();
  const list = store.subjects[uid] || [];
  const idx = list.findIndex(s => s.id === subjectId && !s.deleted_at);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...payload };
  store.subjects[uid] = list;
  saveLocalStore(store);
  return normalizeSubject(list[idx]);
}

export async function deleteSubject(userId, subjectId) {
  const uid = requireUserId(userId);
  if (!subjectId) throw new DbError('subjectId is required.', { code: 'BAD_REQUEST', status: 400 });

  const now = new Date().toISOString();

  if (supabaseClient) {
    // Soft-delete cards inside the subject for delta sync tombstones
    const { error: cardErr } = await supabaseClient
      .from('cards')
      .update({ deleted_at: now, updated_at: now })
      .eq('user_id', uid)
      .eq('subject_id', subjectId)
      .is('deleted_at', null);
    if (cardErr) throwSupabaseError('deleteSubject:cards', cardErr);

    const { data, error } = await supabaseClient
      .from('subjects')
      .update({ deleted_at: now, updated_at: now })
      .eq('id', subjectId)
      .eq('user_id', uid)
      .is('deleted_at', null)
      .select('id');
    if (error) throwSupabaseError('deleteSubject', error);
    return Array.isArray(data) && data.length > 0;
  }

  const store = getLocalStore();
  let deleted = false;
  if (store.subjects[uid]) {
    const idx = store.subjects[uid].findIndex(s => s.id === subjectId && !s.deleted_at);
    if (idx !== -1) {
      store.subjects[uid][idx] = { ...store.subjects[uid][idx], deleted_at: now, updated_at: now };
      deleted = true;
    }
  }
  if (store.cards[uid]) {
    store.cards[uid] = store.cards[uid].map(c =>
      (c.subject_id === subjectId || c.subjectId === subjectId) && !c.deleted_at
        ? { ...c, deleted_at: now, updated_at: now }
        : c
    );
  }
  if (deleted) saveLocalStore(store);
  return deleted;
}

// ==============================================================================
// 3. Flashcards / Permanent Neural Stack (Isolated by userId)
// ==============================================================================

export async function getCards(userId, subjectId = null, { includeDeleted = false, since = null } = {}) {
  if (!userId) return [];
  const sinceMs = parseSinceMs(since);

  if (supabaseClient) {
    let query = supabaseClient.from('cards').select('*').eq('user_id', userId);
    if (!includeDeleted) {
      query = query.is('deleted_at', null);
    }
    if (subjectId && subjectId !== 'all') {
      query = query.eq('subject_id', subjectId);
    }
    if (sinceMs !== null) {
      query = query.gt('updated_at', new Date(sinceMs).toISOString());
    }
    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throwSupabaseError('getCards', error);
    return (data || []).map(normalizeCardToCamel);
  }

  const store = getLocalStore();
  let cards = (store.cards[userId] || []).map(normalizeCardToCamel);
  if (!includeDeleted) {
    cards = cards.filter(c => !c.deletedAt);
  }
  if (subjectId && subjectId !== 'all') {
    cards = cards.filter(c => c.subjectId === subjectId);
  }
  if (sinceMs !== null) {
    cards = cards.filter(c => Date.parse(c.updatedAt || 0) > sinceMs);
  }
  return cards;
}

export async function getCardById(userId, cardId) {
  if (!userId || !cardId) return null;

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('cards')
      .select('*')
      .eq('id', cardId)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .maybeSingle();
    if (error) throwSupabaseError('getCardById', error);
    return data ? normalizeCardToCamel(data) : null;
  }

  const store = getLocalStore();
  const found = (store.cards[userId] || []).find(c => c.id === cardId && !c.deleted_at);
  return found ? normalizeCardToCamel(found) : null;
}

export async function createCard(userId, card = {}) {
  const uid = requireUserId(userId);
  const id = card.id && typeof card.id === 'string' && card.id.trim()
    ? card.id.trim()
    : `card-${crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();

  const record = {
    id,
    user_id: uid,
    subject_id: String(card.subjectId || card.subject_id || 'general').slice(0, 120),
    subject_name: String(card.subjectName || card.subject_name || 'General').slice(0, 80),
    concept: String(card.concept || '').trim().slice(0, 200),
    feynman: String(card.feynman || '').trim().slice(0, 2000),
    self_test: String(card.selfTest || card.self_test || '').trim().slice(0, 500),
    anchor: String(card.anchor || '').trim().slice(0, 500),
    stage: clampStage(card.stage),
    is_pinned: Boolean(card.isPinned ?? card.is_pinned ?? false),
    last_reviewed_at: toSafeTimestamp(card.lastReviewedAt ?? card.last_reviewed_at, nowMs),
    next_review_at: toSafeTimestamp(card.nextReviewAt ?? card.next_review_at, nowMs + 86_400_000),
    review_history: Array.isArray(card.reviewHistory || card.review_history)
      ? (card.reviewHistory || card.review_history).slice(-100)
      : [],
    deleted_at: null,
    created_at: card.createdAt ? new Date(card.createdAt).toISOString() : nowIso,
    updated_at: nowIso
  };

  if (supabaseClient) {
    const { data: existing, error: lookupErr } = await supabaseClient
      .from('cards')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();
    if (lookupErr) throwSupabaseError('createCard:lookup', lookupErr);
    if (existing && existing.user_id !== uid) {
      throw new DbError('Card ID conflict.', { code: 'ID_CONFLICT', status: 409 });
    }
    if (existing && existing.user_id === uid) {
      const { user_id: _u, id: _i, created_at: _c, ...mutable } = record;
      const { data, error } = await supabaseClient
        .from('cards')
        .update(mutable)
        .eq('id', id)
        .eq('user_id', uid)
        .select()
        .single();
      if (error) throwSupabaseError('createCard:idempotent', error);
      return normalizeCardToCamel(data);
    }

    const { data, error } = await supabaseClient
      .from('cards')
      .insert(record)
      .select()
      .single();
    if (error) throwSupabaseError('createCard', error);
    return normalizeCardToCamel(data);
  }

  const owner = findLocalOwner('cards', id);
  if (owner && owner !== uid) {
    throw new DbError('Card ID conflict.', { code: 'ID_CONFLICT', status: 409 });
  }

  const store = getLocalStore();
  if (!store.cards[uid]) store.cards[uid] = [];
  const existingIdx = store.cards[uid].findIndex(c => c.id === id);
  if (existingIdx !== -1) {
    store.cards[uid][existingIdx] = { ...store.cards[uid][existingIdx], ...record };
    saveLocalStore(store);
    return normalizeCardToCamel(store.cards[uid][existingIdx]);
  }
  store.cards[uid].unshift(record);
  saveLocalStore(store);
  return normalizeCardToCamel(record);
}

export async function updateCard(userId, cardId, updateData = {}) {
  const uid = requireUserId(userId);
  if (!cardId) throw new DbError('cardId is required.', { code: 'BAD_REQUEST', status: 400 });

  const now = new Date().toISOString();
  // Strict whitelist — never allows user_id, id, created_at, deleted_at injection
  const dbData = { updated_at: now };

  if (updateData.subjectId !== undefined || updateData.subject_id !== undefined) {
    dbData.subject_id = String(updateData.subjectId ?? updateData.subject_id).slice(0, 120);
  }
  if (updateData.subjectName !== undefined || updateData.subject_name !== undefined) {
    dbData.subject_name = String(updateData.subjectName ?? updateData.subject_name).slice(0, 80);
  }
  if (updateData.concept !== undefined) {
    dbData.concept = String(updateData.concept).trim().slice(0, 200);
  }
  if (updateData.feynman !== undefined) {
    dbData.feynman = String(updateData.feynman).trim().slice(0, 2000);
  }
  if (updateData.selfTest !== undefined || updateData.self_test !== undefined) {
    dbData.self_test = String(updateData.selfTest ?? updateData.self_test).trim().slice(0, 500);
  }
  if (updateData.anchor !== undefined) {
    dbData.anchor = String(updateData.anchor).trim().slice(0, 500);
  }
  if (updateData.stage !== undefined) {
    dbData.stage = clampStage(updateData.stage);
  }
  if (updateData.isPinned !== undefined || updateData.is_pinned !== undefined) {
    dbData.is_pinned = Boolean(updateData.isPinned ?? updateData.is_pinned);
  }
  if (updateData.lastReviewedAt !== undefined || updateData.last_reviewed_at !== undefined) {
    dbData.last_reviewed_at = toSafeTimestamp(updateData.lastReviewedAt ?? updateData.last_reviewed_at, Date.now());
  }
  if (updateData.nextReviewAt !== undefined || updateData.next_review_at !== undefined) {
    dbData.next_review_at = toSafeTimestamp(updateData.nextReviewAt ?? updateData.next_review_at, Date.now());
  }
  if (updateData.reviewHistory !== undefined || updateData.review_history !== undefined) {
    const raw = updateData.reviewHistory ?? updateData.review_history;
    if (Array.isArray(raw)) {
      dbData.review_history = raw.slice(-100);
    }
  }

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('cards')
      .update(dbData)
      .eq('id', cardId)
      .eq('user_id', uid)
      .is('deleted_at', null)
      .select()
      .maybeSingle();
    if (error) throwSupabaseError('updateCard', error);
    return data ? normalizeCardToCamel(data) : null;
  }

  const store = getLocalStore();
  const list = store.cards[uid] || [];
  const idx = list.findIndex(c => c.id === cardId && !c.deleted_at);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...dbData };
  store.cards[uid] = list;
  saveLocalStore(store);
  return normalizeCardToCamel(list[idx]);
}

export async function deleteCard(userId, cardId) {
  const uid = requireUserId(userId);
  if (!cardId) throw new DbError('cardId is required.', { code: 'BAD_REQUEST', status: 400 });

  const now = new Date().toISOString();

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('cards')
      .update({ deleted_at: now, updated_at: now })
      .eq('id', cardId)
      .eq('user_id', uid)
      .is('deleted_at', null)
      .select('id');
    if (error) throwSupabaseError('deleteCard', error);
    return Array.isArray(data) && data.length > 0;
  }

  const store = getLocalStore();
  if (!store.cards[uid]) return false;
  const idx = store.cards[uid].findIndex(c => c.id === cardId && !c.deleted_at);
  if (idx === -1) return false;
  store.cards[uid][idx] = { ...store.cards[uid][idx], deleted_at: now, updated_at: now };
  saveLocalStore(store);
  return true;
}

/**
 * Safely upsert a batch of cards strictly owned by userId.
 * Rejects the entire batch if ANY card id belongs to a different user.
 */
export async function saveCards(userId, cardsList = []) {
  const uid = requireUserId(userId);
  if (!Array.isArray(cardsList)) {
    throw new DbError('cards must be an array.', { code: 'BAD_REQUEST', status: 400 });
  }
  const nowIso = new Date().toISOString();
  const nowMs = Date.now();

  const normalized = cardsList.map(c => ({
    id: c.id && typeof c.id === 'string' && c.id.trim() ? c.id.trim() : `card-${crypto.randomUUID()}`,
    user_id: uid,
    subject_id: String(c.subjectId || c.subject_id || 'general').slice(0, 120),
    subject_name: String(c.subjectName || c.subject_name || 'General').slice(0, 80),
    concept: String(c.concept || '').trim().slice(0, 200),
    feynman: String(c.feynman || '').trim().slice(0, 2000),
    self_test: String(c.selfTest || c.self_test || '').trim().slice(0, 500),
    anchor: String(c.anchor || '').trim().slice(0, 500),
    stage: clampStage(c.stage),
    is_pinned: Boolean(c.isPinned ?? c.is_pinned ?? false),
    last_reviewed_at: toSafeTimestamp(c.lastReviewedAt ?? c.last_reviewed_at, nowMs),
    next_review_at: toSafeTimestamp(c.nextReviewAt ?? c.next_review_at, nowMs + 86_400_000),
    review_history: Array.isArray(c.reviewHistory || c.review_history)
      ? (c.reviewHistory || c.review_history).slice(-100)
      : [],
    deleted_at: null,
    updated_at: nowIso
  }));

  const ids = normalized.map(c => c.id);

  if (supabaseClient) {
    if (ids.length > 0) {
      const { data: existingRows, error: checkErr } = await supabaseClient
        .from('cards')
        .select('id, user_id')
        .in('id', ids);
      if (checkErr) throwSupabaseError('saveCards:ownershipCheck', checkErr);
      const conflict = (existingRows || []).find(r => r.user_id !== uid);
      if (conflict) {
        throw new DbError('Cannot overwrite a card owned by another account.', { code: 'ID_CONFLICT', status: 409 });
      }
    }

    if (normalized.length > 0) {
      const { error } = await supabaseClient.from('cards').upsert(normalized, { onConflict: 'id' });
      if (error) throwSupabaseError('saveCards', error);
    }
    return normalized.map(normalizeCardToCamel);
  }

  for (const id of ids) {
    const owner = findLocalOwner('cards', id);
    if (owner && owner !== uid) {
      throw new DbError('Cannot overwrite a card owned by another account.', { code: 'ID_CONFLICT', status: 409 });
    }
  }

  const store = getLocalStore();
  if (!store.cards[uid]) store.cards[uid] = [];
  const byId = new Map(store.cards[uid].map(c => [c.id, c]));
  for (const record of normalized) {
    const prev = byId.get(record.id);
    byId.set(record.id, {
      created_at: prev?.created_at || nowIso,
      ...prev,
      ...record
    });
  }
  store.cards[uid] = Array.from(byId.values());
  saveLocalStore(store);
  return normalized.map(normalizeCardToCamel);
}

// ==============================================================================
// 4. Activity Logs (Isolated by userId, append-only)
// ==============================================================================

export async function getLogs(userId, limit = 100, { since = null } = {}) {
  if (!userId) return [];
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);
  const sinceMs = parseSinceMs(since);

  if (supabaseClient) {
    let query = supabaseClient
      .from('activity_logs')
      .select('*')
      .eq('user_id', userId);
    if (sinceMs !== null) {
      query = query.gt('created_at', new Date(sinceMs).toISOString());
    }
    const { data, error } = await query
      .order('timestamp', { ascending: false })
      .limit(safeLimit);
    if (error) throwSupabaseError('getLogs', error);
    return (data || []).map(normalizeLog);
  }

  const store = getLocalStore();
  let list = (store.logs[userId] || []).map(normalizeLog);
  if (sinceMs !== null) {
    list = list.filter(l => (l.createdAt ? Date.parse(l.createdAt) : l.timestamp) > sinceMs);
  }
  return list.slice(0, safeLimit);
}

export async function createLog(userId, log = {}) {
  const uid = requireUserId(userId);
  const id = log.id && typeof log.id === 'string' && log.id.trim()
    ? log.id.trim()
    : `log-${crypto.randomUUID()}`;
  const nowIso = new Date().toISOString();

  const record = {
    id,
    user_id: uid,
    timestamp: toSafeTimestamp(log.timestamp, Date.now()),
    type: String(log.type || 'EVENT').slice(0, 60),
    subject_id: log.subjectId || log.subject_id ? String(log.subjectId || log.subject_id).slice(0, 120) : null,
    subject_name: log.subjectName || log.subject_name ? String(log.subjectName || log.subject_name).slice(0, 80) : null,
    title: String(log.title || 'Activity').trim().slice(0, 200),
    details: String(log.details || '').trim().slice(0, 1000),
    badge: String(log.badge || '⚡ Activity').slice(0, 40),
    created_at: nowIso
  };

  if (supabaseClient) {
    const { data: existing, error: lookupErr } = await supabaseClient
      .from('activity_logs')
      .select('id, user_id')
      .eq('id', id)
      .maybeSingle();
    if (lookupErr) throwSupabaseError('createLog:lookup', lookupErr);
    if (existing && existing.user_id !== uid) {
      throw new DbError('Log ID conflict.', { code: 'ID_CONFLICT', status: 409 });
    }
    if (existing && existing.user_id === uid) {
      return normalizeLog(record);
    }

    const { data, error } = await supabaseClient
      .from('activity_logs')
      .insert(record)
      .select()
      .single();
    if (error) throwSupabaseError('createLog', error);
    return normalizeLog(data);
  }

  const owner = findLocalOwner('logs', id);
  if (owner && owner !== uid) {
    throw new DbError('Log ID conflict.', { code: 'ID_CONFLICT', status: 409 });
  }

  const store = getLocalStore();
  if (!store.logs[uid]) store.logs[uid] = [];
  if (!store.logs[uid].some(l => l.id === id)) {
    store.logs[uid].unshift(normalizeLog(record));
    saveLocalStore(store);
  }
  return normalizeLog(record);
}

// ==============================================================================
// 5. User Stats (Isolated by userId)
// ==============================================================================

export async function getStats(userId) {
  if (!userId) return null;

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('user_stats')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throwSupabaseError('getStats', error);
    if (data) {
      return {
        dailyStreak: data.daily_streak,
        lastStudyDate: data.last_study_date,
        totalStacked: data.total_stacked,
        totalSprintMinutes: data.total_sprint_minutes
      };
    }
  } else {
    const store = getLocalStore();
    if (store.stats[userId]) return store.stats[userId];
  }

  return {
    dailyStreak: 0,
    lastStudyDate: null,
    totalStacked: 0,
    totalSprintMinutes: 0
  };
}

export async function saveStats(userId, statsData = {}) {
  const uid = requireUserId(userId);
  const now = new Date().toISOString();
  const record = {
    user_id: uid,
    daily_streak: toNonNegInt(statsData.dailyStreak ?? statsData.daily_streak, 0),
    last_study_date: statsData.lastStudyDate ?? statsData.last_study_date ?? null,
    total_stacked: toNonNegInt(statsData.totalStacked ?? statsData.total_stacked, 0),
    total_sprint_minutes: toNonNegInt(statsData.totalSprintMinutes ?? statsData.total_sprint_minutes, 0),
    updated_at: now
  };

  if (supabaseClient) {
    const { error } = await supabaseClient.from('user_stats').upsert(record, { onConflict: 'user_id' });
    if (error) throwSupabaseError('saveStats', error);
    return {
      dailyStreak: record.daily_streak,
      lastStudyDate: record.last_study_date,
      totalStacked: record.total_stacked,
      totalSprintMinutes: record.total_sprint_minutes
    };
  }

  const store = getLocalStore();
  store.stats[uid] = {
    dailyStreak: record.daily_streak,
    lastStudyDate: record.last_study_date,
    totalStacked: record.total_stacked,
    totalSprintMinutes: record.total_sprint_minutes
  };
  saveLocalStore(store);
  return store.stats[uid];
}

// ==============================================================================
// 6. Full / Delta Sync Snapshot (Web + Future Native Android & iOS Clients)
// ==============================================================================

export async function getSyncSnapshot(userId, since = null) {
  const uid = requireUserId(userId);
  const serverTime = new Date().toISOString();
  const fullSync = !since || parseSinceMs(since) === null;

  const [user, rawSubjects, rawCards, logs, stats] = await Promise.all([
    getUser(uid),
    getSubjects(uid, { includeDeleted: !fullSync, since: fullSync ? null : since }),
    getCards(uid, null, { includeDeleted: !fullSync, since: fullSync ? null : since }),
    getLogs(uid, 200, { since: fullSync ? null : since }),
    getStats(uid)
  ]);

  const subjects = rawSubjects.filter(s => !s.deletedAt);
  const deletedSubjectIds = rawSubjects.filter(s => Boolean(s.deletedAt)).map(s => s.id);
  const cards = rawCards.filter(c => !c.deletedAt);
  const deletedCardIds = rawCards.filter(c => Boolean(c.deletedAt)).map(c => c.id);

  return {
    serverTime,
    fullSync,
    user: sanitizeUserForClient(user),
    isPro: Boolean(user?.is_pro),
    subjects,
    cards,
    logs,
    stats,
    deletedSubjectIds,
    deletedCardIds
  };
}

// ==============================================================================
// 7. Payment Transactions Audit Log (Server-Only Mutations)
// ==============================================================================

export async function createTransaction(userId, tx = {}) {
  const uid = requireUserId(userId);
  const id = tx.id || `tx-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  const record = {
    id,
    user_id: uid,
    razorpay_order_id: String(tx.razorpayOrderId || tx.razorpay_order_id || ''),
    razorpay_payment_id: tx.razorpayPaymentId || tx.razorpay_payment_id || null,
    razorpay_signature: tx.razorpaySignature || tx.razorpay_signature || null,
    amount: toNonNegInt(tx.amount, 0),
    currency: String(tx.currency || 'INR').slice(0, 8),
    status: ['created', 'paid', 'failed'].includes(tx.status) ? tx.status : 'created',
    plan: tx.plan === 'pro_annual' ? 'pro_annual' : 'pro_lifetime',
    created_at: now,
    updated_at: now
  };

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('transactions')
      .insert(record)
      .select()
      .single();
    if (error) throwSupabaseError('createTransaction', error);
    return data;
  }

  const store = getLocalStore();
  if (!store.transactions[uid]) store.transactions[uid] = [];
  store.transactions[uid].push(record);
  saveLocalStore(store);
  return record;
}

export async function updateTransaction(orderId, updateData = {}) {
  const now = new Date().toISOString();
  const payload = { updated_at: now };
  if (['created', 'paid', 'failed'].includes(updateData.status)) {
    payload.status = updateData.status;
  }
  if (updateData.razorpay_payment_id !== undefined) {
    payload.razorpay_payment_id = updateData.razorpay_payment_id;
  }
  if (updateData.razorpay_signature !== undefined) {
    payload.razorpay_signature = updateData.razorpay_signature;
  }

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('transactions')
      .update(payload)
      .eq('razorpay_order_id', orderId)
      .select()
      .maybeSingle();
    if (error) throwSupabaseError('updateTransaction', error);
    return data || null;
  }

  const store = getLocalStore();
  for (const uid in store.transactions) {
    const list = store.transactions[uid];
    const idx = list.findIndex(t => t.razorpay_order_id === orderId);
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...payload };
      saveLocalStore(store);
      return list[idx];
    }
  }
  return null;
}

export async function getTransactionByOrderId(orderId) {
  if (!orderId) return null;

  if (supabaseClient) {
    const { data, error } = await supabaseClient
      .from('transactions')
      .select('*')
      .eq('razorpay_order_id', orderId)
      .maybeSingle();
    if (error) throwSupabaseError('getTransactionByOrderId', error);
    return data || null;
  }

  const store = getLocalStore();
  for (const uid in store.transactions) {
    const found = store.transactions[uid].find(t => t.razorpay_order_id === orderId);
    if (found) return found;
  }
  return null;
}

// ==============================================================================
// Normalization Helpers
// ==============================================================================

export function sanitizeUserForClient(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email || '',
    name: user.name || '',
    isPro: Boolean(user.is_pro),
    is_pro: Boolean(user.is_pro),
    proPlan: user.pro_plan || null,
    proActivatedAt: user.pro_activated_at || null,
    onboardedAt: user.onboarded_at || null,
    createdAt: user.created_at || null
  };
}

function normalizeSubject(row) {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon || '📁',
    color: row.color || '#6366F1',
    desc: row.desc || '',
    createdAt: row.created_at ? new Date(row.created_at).getTime() : (row.createdAt || Date.now()),
    updatedAt: row.updated_at || row.updatedAt || null,
    deletedAt: row.deleted_at || null
  };
}

function normalizeCardToCamel(dbCard) {
  return {
    id: dbCard.id,
    concept: dbCard.concept,
    subjectId: dbCard.subject_id || dbCard.subjectId,
    subjectName: dbCard.subject_name || dbCard.subjectName || 'General',
    feynman: dbCard.feynman || '',
    selfTest: dbCard.self_test || dbCard.selfTest || '',
    anchor: dbCard.anchor || '',
    createdAt: dbCard.created_at ? new Date(dbCard.created_at).getTime() : (dbCard.createdAt || Date.now()),
    updatedAt: dbCard.updated_at || dbCard.updatedAt || null,
    deletedAt: dbCard.deleted_at || null,
    lastReviewedAt: Number(dbCard.last_reviewed_at || dbCard.lastReviewedAt || Date.now()),
    nextReviewAt: Number(dbCard.next_review_at || dbCard.nextReviewAt || Date.now()),
    stage: clampStage(dbCard.stage),
    reviewHistory: Array.isArray(dbCard.review_history)
      ? dbCard.review_history
      : (Array.isArray(dbCard.reviewHistory) ? dbCard.reviewHistory : []),
    isPinned: Boolean(dbCard.is_pinned ?? dbCard.isPinned ?? false)
  };
}

function normalizeLog(l) {
  return {
    id: l.id,
    timestamp: Number(l.timestamp || Date.now()),
    type: l.type || 'EVENT',
    subjectId: l.subject_id ?? l.subjectId ?? null,
    subjectName: l.subject_name ?? l.subjectName ?? null,
    title: l.title || 'Activity',
    details: l.details || '',
    badge: l.badge || '⚡ Activity',
    createdAt: l.created_at || l.createdAt || null
  };
}

function clampStage(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(3, Math.trunc(num)));
}

function toSafeTimestamp(val, fallback) {
  const num = Number(val);
  return Number.isFinite(num) && num > 0 ? Math.trunc(num) : fallback;
}

function toNonNegInt(val, fallback = 0) {
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Math.trunc(num) : fallback;
}
