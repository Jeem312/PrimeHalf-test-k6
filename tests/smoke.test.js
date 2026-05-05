/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — SMOKE TEST (UPDATED after optimization)
 *  Purpose : Quick sanity — does the server respond at all?
 *            + Redis cache warm-up check
 *            + Compression check
 *  Run     : k6 run tests/smoke.test.js -e BASE_URL=https://...
 *  Duration: ~2 minutes, 2 VUs max
 * ═══════════════════════════════════════════════════════════════
 */

import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, TIMEOUT } from './config/env.js';
import { loginAndGetToken, authHeaders } from './helpers/auth.helper.js';

// ─── Per-VU Token Cache ─────────────────────────────────────────
// প্রতিটি VU এর জন্য আলাদা token store (rate limiting এড়াতে)
let vuInitialized = false;
let vuToken = null;

export const options = {
  stages: [
    { duration: '30s', target: 2 },
    { duration: '1m',  target: 2 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed:   ['rate<0.05'],
    http_req_duration: ['p(95)<3000'],
  },
};

export default function () {
  // ── Initialize: প্রতিটি VU এর জন্য একবার লগইন ──────────────────
  if (!vuInitialized) {
    vuToken = loginAndGetToken();
    if (!vuToken) {
      console.error(`[VU${__VU}] Initialization failed - skipping all tests`);
      return;
    }
    vuInitialized = true;
    console.log(`[VU${__VU}] Initialization complete, starting tests...`);
  }

  const baseHeaders = {
    headers: { 'Content-Type': 'application/json' },
    timeout: TIMEOUT,
  };

  // ── 1. Server health ─────────────────────────────────────────────────────
  const rootRes = http.get(BASE_URL.replace('/api/v1', '/'), baseHeaders);
  check(rootRes, { '[smoke] server alive (200)': (r) => r.status === 200 });
  sleep(0.5);

  // ── 2. Health endpoint (rate limiter bypass করে) ─────────────────────────
  const healthRes = http.get(BASE_URL.replace('/api/v1', '/health'), baseHeaders);
  check(healthRes, {
    '[smoke] /health 200':       (r) => r.status === 200,
    '[smoke] /health has status': (r) => {
      try { return JSON.parse(r.body).status === 'ok'; } catch { return false; }
    },
  });
  sleep(0.5);

  // ── 3. Public: geo divisions ──────────────────────────────────────────────
  const geoRes = http.get(`${BASE_URL}/geo/divisions`, baseHeaders);
  check(geoRes, { '[smoke] geo 200': (r) => r.status === 200 });
  sleep(0.5);

  // ── 4. Public: personality questions ─────────────────────────────────────
  const questRes = http.get(`${BASE_URL}/personality-test/questions`, baseHeaders);
  check(questRes, { '[smoke] questions 200': (r) => r.status === 200 });
  sleep(0.5);

  // ── 5. Public: subscription plans ────────────────────────────────────────
  const plansRes = http.get(`${BASE_URL}/subscriptions/plans`, baseHeaders);
  check(plansRes, { '[smoke] plans 200': (r) => r.status === 200 });
  sleep(0.5);

  // ── 6. Auth: get me (cached token ব্যবহার করে) ───────────────────────────
  const meRes = http.get(`${BASE_URL}/auth/me`, authHeaders(vuToken));
  check(meRes, { '[smoke] /me 200': (r) => r.status === 200 });
  sleep(0.5);

  // ── 7. getMyProfile — 1st call (cache MISS, DB থেকে আসবে) ────────────────
  const myProfileRes1 = http.get(`${BASE_URL}/profile/my-profile`, authHeaders(vuToken));
  check(myProfileRes1, {
    '[smoke] my-profile 200':         (r) => r.status === 200,
    '[smoke] my-profile has data':    (r) => {
      try { return !!JSON.parse(r.body).data; } catch { return false; }
    },
  });
  sleep(0.5);

  // ── 8. getMyProfile — 2nd call (cache HIT, Redis থেকে আসবে) ─────────────
  const myProfileRes2 = http.get(
    `${BASE_URL}/profile/my-profile`,
    authHeaders(vuToken)
  );
  check(myProfileRes2, {
    '[smoke] my-profile cache hit 200': (r) => r.status === 200,
    '[smoke] my-profile fast (<500ms)': (r) => r.timings.duration < 500,
  });
  sleep(0.5);

  // ── 9. Compression check ─────────────────────────────────────────────────
  const profRes = http.get(
    `${BASE_URL}/profile?page=1&limit=5`,
    authHeaders(vuToken, { 'Accept-Encoding': 'gzip, deflate' })
  );
  check(profRes, {
    '[smoke] profile list 200':             (r) => r.status === 200,
    '[smoke] profile list compressed':      (r) =>
      r.headers['Content-Encoding'] === 'gzip' || r.headers['content-encoding'] === 'gzip',
  });
  sleep(0.5);

  // ── 10. Conversations ────────────────────────────────────────────────────
  const convRes = http.get(`${BASE_URL}/chat/conversations`, authHeaders(vuToken));
  check(convRes, { '[smoke] conversations 200': (r) => r.status === 200 });
  sleep(0.5);

  // ── 11. Unread notification count (Redis cache check) ───────────────────
  const unreadRes1 = http.get(`${BASE_URL}/notifications/unread-count`, authHeaders(vuToken));
  check(unreadRes1, {
    '[smoke] unread-count 200':      (r) => r.status === 200,
    '[smoke] unread-count has data': (r) => {
      try { return typeof JSON.parse(r.body).data?.unreadCount === 'number'; } catch { return false; }
    },
  });
  sleep(0.3);

  // 2nd call — Redis cache hit হওয়ার কথা
  const unreadRes2 = http.get(`${BASE_URL}/notifications/unread-count`, authHeaders(vuToken));
  check(unreadRes2, {
    '[smoke] unread-count cache fast (<100ms)': (r) => r.timings.duration < 100,
  });
  sleep(1);
}