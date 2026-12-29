/**
 * Shared API Client for StackRecall Pro (Web + Future Native Android & iOS Apps).
 *
 * Targets the versioned /api/v1/* REST contract:
 * - On Web: authenticates automatically via Clerk HTTP-only session cookies.
 * - On Native Android / iOS (React Native / Expo): call setApiBaseUrl() and
 *   setAuthTokenProvider(() => getToken()) to attach Authorization: Bearer <jwt>.
 */

let apiBaseUrl = '';
let authTokenProvider = null;

export function setApiBaseUrl(baseUrl) {
  apiBaseUrl = (baseUrl || '').replace(/\/+$/, '');
}

export function setAuthTokenProvider(providerFn) {
  authTokenProvider = typeof providerFn === 'function' ? providerFn : null;
}

async function fetchJSON(path, options = {}) {
  try {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };

    if (authTokenProvider) {
      const token = await authTokenProvider();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    }

    const res = await fetch(`${apiBaseUrl}${path}`, {
      credentials: 'include',
      ...options,
      headers
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        code: data.code || data.error || 'REQUEST_FAILED',
        error: data.message || data.error || 'Request failed',
        data
      };
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      code: 'NETWORK_ERROR',
      error: err.message,
      networkError: true
    };
  }
}

// ── Identity, Bootstrap & Account Lifecycle ──────────────────────

export async function apiGetMe() {
  return fetchJSON('/api/v1/me');
}

export async function apiSyncUser() {
  return apiGetMe();
}

export async function apiUpdateProfile(profileData) {
  return fetchJSON('/api/v1/me', {
    method: 'PATCH',
    body: JSON.stringify(profileData)
  });
}

export async function apiDeleteAccount() {
  return fetchJSON('/api/v1/me', {
    method: 'DELETE'
  });
}

/**
 * Single round-trip bootstrap or delta sync.
 * Pass `since` (ISO-8601 serverTime from previous sync) for mobile offline-first updates.
 */
export async function apiSyncBootstrap(since = null) {
  const query = since ? `?since=${encodeURIComponent(since)}` : '';
  return fetchJSON(`/api/v1/sync${query}`);
}

// ── Subjects ─────────────────────────────────────────────────────

export async function apiGetSubjects(since = null) {
  const query = since ? `?since=${encodeURIComponent(since)}` : '';
  return fetchJSON(`/api/v1/subjects${query}`);
}

export async function apiCreateSubject(subject) {
  return fetchJSON('/api/v1/subjects', {
    method: 'POST',
    body: JSON.stringify(subject)
  });
}

export async function apiUpdateSubject(id, updateData) {
  return fetchJSON(`/api/v1/subjects/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(updateData)
  });
}

export async function apiDeleteSubject(id) {
  return fetchJSON(`/api/v1/subjects/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ── Cards ────────────────────────────────────────────────────────

export async function apiGetCards(subjectId = null, since = null) {
  const params = new URLSearchParams();
  if (subjectId && subjectId !== 'all') params.set('subjectId', subjectId);
  if (since) params.set('since', since);
  const qs = params.toString();
  return fetchJSON(`/api/v1/cards${qs ? `?${qs}` : ''}`);
}

export async function apiCreateCard(card) {
  return fetchJSON('/api/v1/cards', {
    method: 'POST',
    body: JSON.stringify(card)
  });
}

export async function apiUpdateCard(id, updateData) {
  return fetchJSON(`/api/v1/cards/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(updateData)
  });
}

export async function apiBatchSaveCards(cards) {
  return fetchJSON('/api/v1/cards', {
    method: 'PUT',
    body: JSON.stringify({ cards })
  });
}

export async function apiDeleteCard(id) {
  return fetchJSON(`/api/v1/cards/${encodeURIComponent(id)}`, {
    method: 'DELETE'
  });
}

// ── Activity Logs ────────────────────────────────────────────────

export async function apiGetLogs(limit = 100, since = null) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (since) params.set('since', since);
  return fetchJSON(`/api/v1/logs?${params.toString()}`);
}

export async function apiCreateLog(log) {
  return fetchJSON('/api/v1/logs', {
    method: 'POST',
    body: JSON.stringify(log)
  });
}

// ── User Stats ───────────────────────────────────────────────────

export async function apiGetStats() {
  return fetchJSON('/api/v1/stats');
}

export async function apiSaveStats(stats) {
  return fetchJSON('/api/v1/stats', {
    method: 'PUT',
    body: JSON.stringify(stats)
  });
}

// ── Payments (Razorpay) ──────────────────────────────────────────

export async function apiCreateRazorpayOrder(plan = 'pro_lifetime') {
  return fetchJSON('/api/v1/payments/create-order', {
    method: 'POST',
    body: JSON.stringify({ plan })
  });
}

export async function apiVerifyPayment(paymentData) {
  return fetchJSON('/api/v1/payments/verify', {
    method: 'POST',
    body: JSON.stringify(paymentData)
  });
}
