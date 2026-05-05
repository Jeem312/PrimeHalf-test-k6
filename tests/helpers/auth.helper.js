/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Auth Helper (WITH TOKEN CACHING)
 *  Handles login + token extraction for all scenarios
 * ═══════════════════════════════════════════════════════════════
 */

import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';
import { BASE_URL, TEST_USERS, TIMEOUT } from '../config/env.js';

const authErrors = new Counter('errors', { type: 'auth' });

// ─── Token Cache (per VU) ─────────────────────────────────────
// প্রতিটি VU এর জন্য আলাদা token store
const vuTokens = new Map();
const TOKEN_EXPIRY_MS = 300000; // 5 minutes (জেফটি টোকেনের lifetime অনুযায়ী adjust করুন)

/**
 * Login with VU-specific test user and return accessToken.
 * Returns cached token if still valid, otherwise performs new login.
 */
export function loginAndGetToken() {
  // চেক করুন এই VU এর জন্য ক্যাশে token আছে কিনা
  const cached = vuTokens.get(__VU);
  if (cached && Date.now() < cached.expiry) {
    console.log(`[VU${__VU}] Using cached token for ${cached.userIdentifier}`);
    return cached.token;
  }
  
  // নাহলে নতুন login করুন
  const userIndex = (__VU - 1) % TEST_USERS.length;
  const user = TEST_USERS[userIndex];
  
  console.log(`[VU${__VU}] Logging in as ${user.identifier} (attempt ${(cached?.attempts || 0) + 1})`);

  const res = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({
      identifier: user.identifier,
      password: user.password,
    }),
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: TIMEOUT,
      tags: { scenario: 'login' },
    }
  );

  const ok = check(res, {
    '[login] status is 200': (r) => r.status === 200,
    '[login] has accessToken': (r) => {
      try { return !!JSON.parse(r.body).data?.accessToken; } catch { return false; }
    },
  });

  if (!ok) {
    authErrors.add(1);
    console.error(`[VU${__VU}] Login failed: ${res.status} — ${res.body?.slice(0, 200)}`);
    
    // Rate limit hit হলে বেশি انتظار করুন
    if (res.status === 429) {
      console.warn(`[VU${__VU}] Rate limit hit. Waiting 60 seconds...`);
      sleep(60);
    }
    return null;
  }

  const token = JSON.parse(res.body).data.accessToken;
  
  // ক্যাশে token সংরক্ষণ করুন
  vuTokens.set(__VU, {
    token: token,
    expiry: Date.now() + TOKEN_EXPIRY_MS,
    userIdentifier: user.identifier,
    attempts: (cached?.attempts || 0) + 1
  });
  
  console.log(`[VU${__VU}] Login successful! Token cached for 5 minutes`);
  return token;
}

/**
 * Clear token cache (useful for testing rate limiting scenarios)
 */
export function clearTokenCache() {
  vuTokens.delete(__VU);
}

/**
 * Build standard authenticated headers object.
 */
export function authHeaders(token, extra = {}) {
  return {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...extra,
    },
    timeout: TIMEOUT,
  };
}

// sleep ফাংশন ইম্পোর্ট করতে হবে (যেহেতু setTimeout কাজ করে না k6 এ)
import { sleep } from 'k6';