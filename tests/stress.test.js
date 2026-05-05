/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — STRESS TEST (UPDATED after optimization)
 *  Purpose : Find the server's breaking point
 *            Optimized endpoints এ higher throughput expect করছি
 *  Run     : k6 run tests/stress_test.js -e BASE_URL=https://...
 *  Duration: ~15 minutes, ramps to 200 VUs
 *
 *  Before optimization (baseline):
 *    - getProfiles   p95 ~3000ms
 *    - getMyProfile  p95 ~2017ms
 *    - conversations p95 ~1098ms
 *  After optimization (target):
 *    - getProfiles   p95 <1500ms  (indexes)
 *    - getMyProfile  p95 <200ms   (Redis cache)
 *    - conversations p95 <300ms   (aggregation)
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';
import { loginAndGetToken, authHeaders } from './helpers/auth_helper.js';
import { BASE_URL } from './config/env.js';

// ─── Custom Metrics — optimization আগে/পরে compare করতে ────────────────────
const profileListTrend   = new Trend('custom_profile_list_duration',   true);
const myProfileTrend     = new Trend('custom_my_profile_duration',     true);
const conversationTrend  = new Trend('custom_conversations_duration',  true);
const notificationTrend  = new Trend('custom_notifications_duration',  true);
const dreamPartnerTrend  = new Trend('custom_dream_partner_duration',  true);
const cacheHitRate       = new Rate('custom_cache_hit_rate');

export const options = {
  stages: [
    { duration: '2m',  target: 50  },
    { duration: '3m',  target: 100 },
    { duration: '3m',  target: 150 },
    { duration: '3m',  target: 200 },
    { duration: '2m',  target: 200 },  // hold max
    { duration: '2m',  target: 0   },  // ramp down
  ],
  thresholds: {
    // ── Global ───────────────────────────────────────────────────────────
    http_req_duration: ['p(95)<5000'],   // relaxed for stress
    http_req_failed:   ['rate<0.10'],

    // ── Optimized endpoint specific thresholds ────────────────────────────
    // Indexes + cache এর কারণে এগুলো আগের চেয়ে অনেক ভালো হওয়ার কথা
    'custom_profile_list_duration':  ['p(95)<1500'],  // আগে ~3000ms
    'custom_my_profile_duration':    ['p(95)<300'],   // আগে ~2017ms (cache!)
    'custom_conversations_duration': ['p(95)<500'],   // আগে ~1098ms (aggregation!)
    'custom_notifications_duration': ['p(95)<300'],
    'custom_dream_partner_duration': ['p(95)<1500'],
    'custom_cache_hit_rate':         ['rate>0.70'],   // 70%+ cache hit expect করছি
  },
  cloud: {
    name: 'ShadiMate — Stress Test (Post-Optimization)',
  },
};

export default function () {
  const token = loginAndGetToken();
  if (!token) { sleep(2); return; }

  const headers = authHeaders(token);

  // ── 1. Profile list (indexes এর কারণে দ্রুত হওয়ার কথা) ──────────────────
  const profRes = http.get(
    `${BASE_URL}/profile?page=1&limit=10`,
    { ...headers, tags: { endpoint: 'profile_list' } }
  );
  profileListTrend.add(profRes.timings.duration);
  check(profRes, { '[stress] profile list 200': (r) => r.status === 200 });
  sleep(0.5);

  // ── 2. My Profile — 1st call ───────────────────────────────────────────────
  const myProf1 = http.get(
    `${BASE_URL}/profile/my-profile`,
    { ...headers, tags: { endpoint: 'my_profile_miss' } }
  );
  myProfileTrend.add(myProf1.timings.duration);
  check(myProf1, { '[stress] my-profile 200': (r) => r.status === 200 });
  sleep(0.2);

  // ── 3. My Profile — 2nd call (cache HIT হওয়ার কথা) ──────────────────────
  const myProf2 = http.get(
    `${BASE_URL}/profile/my-profile`,
    { ...headers, tags: { endpoint: 'my_profile_hit' } }
  );
  myProfileTrend.add(myProf2.timings.duration);
  // Cache hit হলে 2nd call অনেক দ্রুত হবে (< 200ms)
  cacheHitRate.add(myProf2.timings.duration < 200 ? 1 : 0);
  sleep(0.3);

  // ── 4. Conversations (aggregation — N+1 fix এর কারণে দ্রুত) ─────────────
  const convRes = http.get(
    `${BASE_URL}/chat/conversations`,
    { ...headers, tags: { endpoint: 'conversations' } }
  );
  conversationTrend.add(convRes.timings.duration);
  check(convRes, { '[stress] conversations 200': (r) => r.status === 200 });
  sleep(0.5);

  // ── 5. Notifications (index এর কারণে দ্রুত) ──────────────────────────────
  const notifRes = http.get(
    `${BASE_URL}/notifications?page=1&limit=20`,
    { ...headers, tags: { endpoint: 'notifications' } }
  );
  notificationTrend.add(notifRes.timings.duration);
  check(notifRes, { '[stress] notifications 200': (r) => r.status === 200 });
  sleep(0.3);

  // ── 6. Unread count (Redis cache) ─────────────────────────────────────────
  const unreadRes = http.get(
    `${BASE_URL}/notifications/unread-count`,
    { ...headers, tags: { endpoint: 'unread_count' } }
  );
  check(unreadRes, {
    '[stress] unread-count 200':          (r) => r.status === 200,
    '[stress] unread-count fast (<150ms)': (r) => r.timings.duration < 150,
  });
  sleep(0.3);

  // ── 7. Likes ──────────────────────────────────────────────────────────────
  const likesRes = http.get(
    `${BASE_URL}/likes/my-likes`,
    { ...headers, tags: { endpoint: 'my_likes' } }
  );
  check(likesRes, { '[stress] my-likes 200': (r) => r.status === 200 });
  sleep(0.5);

  // ── 8. Dream Partner matches (optimized aggregation) ─────────────────────
  const dreamRes = http.get(
    `${BASE_URL}/dream-partner?page=1&limit=10`,
    { ...headers, tags: { endpoint: 'dream_partner' } }
  );
  dreamPartnerTrend.add(dreamRes.timings.duration);
  check(dreamRes, { '[stress] dream-partner 200': (r) => r.status === 200 });
  sleep(1);
}