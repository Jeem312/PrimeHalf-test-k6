/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Chat Scenario
 *  Tests: GET /chat/conversations, GET /chat/:userId
 *  Note: Actual message sending goes through Socket.IO (not HTTP),
 *        so we only test the REST read endpoints here.
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep, check } from 'k6';
import { authHeaders }          from '../helpers/auth.helper.js';
import { expectOk, chatErrors } from '../helpers/checks.helper.js';
import { BASE_URL, TARGET_USER_IDS } from '../config/env.js';

export function chatScenario(token) {
  const headers = authHeaders(token);

  // ── GET /chat/conversations (inbox list) ────────────────────────────────
  const convRes = http.get(
    `${BASE_URL}/chat/conversations`,
    { ...headers, tags: { scenario: 'conversations' } }
  );
  expectOk(convRes, 'GET /chat/conversations');

  // Validate shape
  check(convRes, {
    '[chat] data is array': (r) => {
      try { return Array.isArray(JSON.parse(r.body).data); }
      catch { return false; }
    },
  });
  sleep(0.5);

  // ── GET /chat/:userId (message history, paginated) ──────────────────────
  const targetId = TARGET_USER_IDS[__VU % TARGET_USER_IDS.length];
  const histRes  = http.get(
    `${BASE_URL}/chat/${targetId}?page=1&limit=20`,
    { ...headers, tags: { scenario: 'chatHistory' } }
  );

  // 200 or 400 (invalid user) are both fine in test environment
  if (histRes.status !== 200 && histRes.status !== 400) {
    chatErrors.add(1);
    console.warn(`GET /chat/:userId unexpected status: ${histRes.status}`);
  }
  sleep(0.5);

  // ── Pagination test (page 2) ─────────────────────────────────────────────
  const histPage2 = http.get(
    `${BASE_URL}/chat/${targetId}?page=2&limit=20`,
    { ...headers, tags: { scenario: 'chatHistory' } }
  );
  if (histPage2.status !== 200 && histPage2.status !== 400) {
    chatErrors.add(1);
  }
  sleep(0.3);
}
