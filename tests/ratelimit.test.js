/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — RATE LIMITER TEST
 *  Purpose : Verify that rate limiters are working correctly
 *            (we EXPECT 429 responses here)
 *  Run     : k6 run tests/ratelimit.test.js -e BASE_URL=https://...
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { loginAndGetToken, authHeaders } from './helpers/auth.helper.js';
import { BASE_URL } from './config/env.js';

const rateLimitHits = new Counter('rate_limit_429s');

export const options = {
  // Single VU hammering fast to trigger rate limits
  vus:      1,
  duration: '3m',
  thresholds: {
    // We expect rate limits to kick in — so 429s are intentional
    rate_limit_429s: ['count>0'],  // Fail if we never hit a rate limit (means limiter is broken)
  },
};

export default function () {
  const token = loginAndGetToken();
  if (!token) return;

  const headers = authHeaders(token);

  // ── Hammer /profile (profileSearchLimiter: 60/min) ───────────────────
  console.log('Testing profile search rate limiter (60/min)...');
  let hitLimit = false;
  for (let i = 0; i < 70; i++) {
    const res = http.get(`${BASE_URL}/profile?page=1&limit=5`, headers);
    if (res.status === 429) {
      hitLimit = true;
      rateLimitHits.add(1);
      console.log(`✅ Rate limit hit at request #${i + 1} for /profile`);
      break;
    }
  }
  check(null, { '[ratelimit] profile limiter triggered': () => hitLimit });
  sleep(2);

  // ── Hammer /likes/:userId (likeLimiter: 30/min) ─────────────────────
  console.log('Testing like rate limiter (30/min)...');
  hitLimit = false;
  for (let i = 0; i < 35; i++) {
    const targetId = '665f1a2b3c4d5e6f7a8b9c01';
    const res = http.post(`${BASE_URL}/likes/${targetId}`, null, headers);
    if (res.status === 429) {
      hitLimit = true;
      rateLimitHits.add(1);
      console.log(`✅ Rate limit hit at request #${i + 1} for /likes`);
      break;
    }
    sleep(0.1);
  }
  check(null, { '[ratelimit] like limiter triggered': () => hitLimit });
  sleep(2);

  // ── Hammer /album/add (albumLimiter: 20/15min) ───────────────────────
  console.log('Testing album rate limiter (20/15min)...');
  hitLimit = false;
  for (let i = 0; i < 25; i++) {
    const res = http.post(
      `${BASE_URL}/album/add`,
      JSON.stringify({ url: 'https://picsum.photos/400', caption: `test ${i}` }),
      headers
    );
    if (res.status === 429) {
      hitLimit = true;
      rateLimitHits.add(1);
      console.log(`✅ Rate limit hit at request #${i + 1} for /album/add`);
      break;
    }
    sleep(0.2);
  }
  check(null, { '[ratelimit] album limiter triggered': () => hitLimit });
  sleep(5);
}
