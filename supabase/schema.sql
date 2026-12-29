-- ==============================================================================
-- StackRecall Pro — Production Database Schema (PostgreSQL / Supabase)
-- Strict Multi-User Architecture: 100% Data Isolation per User (Clerk Identity)
-- Mobile-Ready: Delta sync via updated_at + tombstones via deleted_at
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- Helper Trigger: Keep updated_at current on every row modification
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. Users & Subscription State Table
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY, -- Clerk User ID (JWT sub claim, e.g. user_2n...)
  email TEXT,
  name TEXT,
  is_pro BOOLEAN DEFAULT FALSE NOT NULL,
  pro_plan TEXT, -- 'pro_lifetime', 'pro_annual'
  pro_activated_at TIMESTAMPTZ,
  onboarded_at TIMESTAMPTZ, -- Set once after initial starter workspace is seeded
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Idempotent migration for existing databases
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS onboarded_at TIMESTAMPTZ;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Subjects / Knowledge Workspaces
CREATE TABLE IF NOT EXISTS public.subjects (
  id TEXT PRIMARY KEY, -- Globally unique UUID (never hardcoded shared IDs)
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT DEFAULT '📁',
  color TEXT DEFAULT '#6366F1',
  "desc" TEXT DEFAULT '',
  deleted_at TIMESTAMPTZ, -- Tombstone for offline-first mobile delta sync
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.subjects ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_subjects_user_id ON public.subjects(user_id);
CREATE INDEX IF NOT EXISTS idx_subjects_user_active ON public.subjects(user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_subjects_user_updated ON public.subjects(user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_subjects_updated_at ON public.subjects;
CREATE TRIGGER trg_subjects_updated_at
  BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Flashcards / Neural Permanent Stack
CREATE TABLE IF NOT EXISTS public.cards (
  id TEXT PRIMARY KEY, -- Globally unique UUID (never hardcoded shared IDs)
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL,
  subject_name TEXT DEFAULT 'General',
  concept TEXT NOT NULL,
  feynman TEXT DEFAULT '',
  self_test TEXT DEFAULT '',
  anchor TEXT DEFAULT '',
  stage INTEGER DEFAULT 0 NOT NULL CHECK (stage >= 0 AND stage <= 3),
  is_pinned BOOLEAN DEFAULT FALSE NOT NULL,
  last_reviewed_at BIGINT,
  next_review_at BIGINT,
  review_history JSONB DEFAULT '[]'::jsonb NOT NULL,
  deleted_at TIMESTAMPTZ, -- Tombstone for offline-first mobile delta sync
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.cards ADD COLUMN IF NOT EXISTS subject_name TEXT DEFAULT 'General';
ALTER TABLE public.cards ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_cards_user_id ON public.cards(user_id);
CREATE INDEX IF NOT EXISTS idx_cards_user_active ON public.cards(user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_cards_user_subject ON public.cards(user_id, subject_id);
CREATE INDEX IF NOT EXISTS idx_cards_next_review ON public.cards(user_id, next_review_at) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_cards_user_updated ON public.cards(user_id, updated_at DESC);

DROP TRIGGER IF EXISTS trg_cards_updated_at ON public.cards;
CREATE TRIGGER trg_cards_updated_at
  BEFORE UPDATE ON public.cards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. Activity Logs & Learning Audit Trail (Append-only)
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id TEXT PRIMARY KEY, -- Globally unique UUID
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  timestamp BIGINT NOT NULL,
  type TEXT NOT NULL,
  subject_id TEXT,
  subject_name TEXT,
  title TEXT NOT NULL,
  details TEXT DEFAULT '',
  badge TEXT DEFAULT '📝 Log',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON public.activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_timestamp ON public.activity_logs(user_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON public.activity_logs(user_id, created_at DESC);

-- 5. User Study Statistics & Streaks
CREATE TABLE IF NOT EXISTS public.user_stats (
  user_id TEXT PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  daily_streak INTEGER DEFAULT 0 NOT NULL CHECK (daily_streak >= 0),
  last_study_date TEXT,
  total_stacked INTEGER DEFAULT 0 NOT NULL CHECK (total_stacked >= 0),
  total_sprint_minutes INTEGER DEFAULT 0 NOT NULL CHECK (total_sprint_minutes >= 0),
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

DROP TRIGGER IF EXISTS trg_user_stats_updated_at ON public.user_stats;
CREATE TRIGGER trg_user_stats_updated_at
  BEFORE UPDATE ON public.user_stats
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Payment Transactions Audit Log (Razorpay — server-mutated only)
CREATE TABLE IF NOT EXISTS public.transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  razorpay_order_id TEXT NOT NULL UNIQUE,
  razorpay_payment_id TEXT,
  razorpay_signature TEXT,
  amount INTEGER NOT NULL CHECK (amount > 0), -- Smallest currency unit (99900 = ₹999)
  currency TEXT DEFAULT 'INR' NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('created', 'paid', 'failed')),
  plan TEXT NOT NULL CHECK (plan IN ('pro_lifetime', 'pro_annual')),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_order_id ON public.transactions(razorpay_order_id);

DROP TRIGGER IF EXISTS trg_transactions_updated_at ON public.transactions;
CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ==============================================================================
-- Row Level Security (RLS) Policies — Clerk Third-Party JWT Compatible
--
-- IMPORTANT: Clerk user IDs are TEXT strings (e.g. "user_2n..."), NOT UUIDs.
-- Use (auth.jwt() ->> 'sub') instead of auth.uid()::text so direct Supabase
-- RLS policies match Clerk JWT tokens correctly (defense-in-depth alongside
-- strict server-side user_id scoping using SUPABASE_SERVICE_ROLE_KEY).
--
-- Privileged columns (users.is_pro, pro_plan, pro_activated_at, transactions)
-- are read-only for end users and mutated exclusively by the server backend.
-- ==============================================================================

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Drop legacy auth.uid() policies if present so re-running this script upgrades cleanly
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can access own subjects" ON public.subjects;
DROP POLICY IF EXISTS "Users can access own cards" ON public.cards;
DROP POLICY IF EXISTS "Users can access own logs" ON public.activity_logs;
DROP POLICY IF EXISTS "Users can access own stats" ON public.user_stats;
DROP POLICY IF EXISTS "Users can view own transactions" ON public.transactions;

-- Users: read own row only (profile updates & Pro upgrades go through server API)
CREATE POLICY "Users can view own profile"
  ON public.users
  FOR SELECT
  USING (id = (SELECT auth.jwt() ->> 'sub'));

-- Subjects: full isolation per user
CREATE POLICY "Users can access own subjects"
  ON public.subjects
  FOR ALL
  USING (user_id = (SELECT auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (SELECT auth.jwt() ->> 'sub'));

-- Cards: full isolation per user
CREATE POLICY "Users can access own cards"
  ON public.cards
  FOR ALL
  USING (user_id = (SELECT auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (SELECT auth.jwt() ->> 'sub'));

-- Activity Logs: read & append own logs only
CREATE POLICY "Users can view own logs"
  ON public.activity_logs
  FOR SELECT
  USING (user_id = (SELECT auth.jwt() ->> 'sub'));

CREATE POLICY "Users can insert own logs"
  ON public.activity_logs
  FOR INSERT
  WITH CHECK (user_id = (SELECT auth.jwt() ->> 'sub'));

-- Stats: full isolation per user
CREATE POLICY "Users can access own stats"
  ON public.user_stats
  FOR ALL
  USING (user_id = (SELECT auth.jwt() ->> 'sub'))
  WITH CHECK (user_id = (SELECT auth.jwt() ->> 'sub'));

-- Transactions: read own receipts only (mutations strictly via server service_role)
CREATE POLICY "Users can view own transactions"
  ON public.transactions
  FOR SELECT
  USING (user_id = (SELECT auth.jwt() ->> 'sub'));
