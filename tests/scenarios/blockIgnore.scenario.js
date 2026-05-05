/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Block & Ignore Scenario
 *  Tests: POST /block/:userId, GET /block, GET /block/status/:userId
 *         POST /ignore/:userId, GET /ignore, GET /ignore/status/:userId
 *         GET /ignore/conversations
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders } from '../helpers/auth.helper.js';
import { expectOk }    from '../helpers/checks.helper.js';
import { BASE_URL, TARGET_USER_IDS } from '../config/env.js';

export function blockIgnoreScenario(token) {
  const headers  = authHeaders(token);
  const targetId = TARGET_USER_IDS[__VU % TARGET_USER_IDS.length];

  // ─────────────────────── BLOCK ────────────────────────────────────────

  // ── POST /block/:userId (toggle block/unblock) ───────────────────────
  const blockRes = http.post(
    `${BASE_URL}/block/${targetId}`,
    null,
    { ...headers, tags: { scenario: 'toggleBlock' } }
  );
  if (blockRes.status !== 200 && blockRes.status !== 404) {
    console.warn(`POST /block/:userId unexpected: ${blockRes.status}`);
  }
  sleep(0.3);

  // ── GET /block/status/:userId ────────────────────────────────────────
  const blockStatusRes = http.get(
    `${BASE_URL}/block/status/${targetId}`,
    { ...headers, tags: { scenario: 'blockStatus' } }
  );
  expectOk(blockStatusRes, 'GET /block/status/:userId');
  sleep(0.3);

  // ── GET /block (my block list) ───────────────────────────────────────
  const blockListRes = http.get(
    `${BASE_URL}/block`,
    { ...headers, tags: { scenario: 'getBlockList' } }
  );
  expectOk(blockListRes, 'GET /block (list)');
  sleep(0.3);

  // Unblock again so test data stays clean
  http.post(
    `${BASE_URL}/block/${targetId}`,
    null,
    { ...headers, tags: { scenario: 'toggleBlock' } }
  );
  sleep(0.2);

  // ─────────────────────── IGNORE ───────────────────────────────────────

  // ── POST /ignore/:userId (toggle) ────────────────────────────────────
  const ignoreRes = http.post(
    `${BASE_URL}/ignore/${targetId}`,
    null,
    { ...headers, tags: { scenario: 'toggleIgnore' } }
  );
  if (ignoreRes.status !== 200 && ignoreRes.status !== 404) {
    console.warn(`POST /ignore/:userId unexpected: ${ignoreRes.status}`);
  }
  sleep(0.3);

  // ── GET /ignore/status/:userId ───────────────────────────────────────
  const ignoreStatusRes = http.get(
    `${BASE_URL}/ignore/status/${targetId}`,
    { ...headers, tags: { scenario: 'ignoreStatus' } }
  );
  expectOk(ignoreStatusRes, 'GET /ignore/status/:userId');
  sleep(0.3);

  // ── GET /ignore (my ignore list) ─────────────────────────────────────
  const ignoreListRes = http.get(
    `${BASE_URL}/ignore`,
    { ...headers, tags: { scenario: 'getIgnoreList' } }
  );
  expectOk(ignoreListRes, 'GET /ignore (list)');
  sleep(0.3);

  // ── GET /ignore/conversations ─────────────────────────────────────────
  const ignoreConvRes = http.get(
    `${BASE_URL}/ignore/conversations`,
    { ...headers, tags: { scenario: 'ignoredConversations' } }
  );
  expectOk(ignoreConvRes, 'GET /ignore/conversations');
  sleep(0.3);

  // Unignore for cleanup
  http.post(
    `${BASE_URL}/ignore/${targetId}`,
    null,
    { ...headers, tags: { scenario: 'toggleIgnore' } }
  );
  sleep(0.2);
}
