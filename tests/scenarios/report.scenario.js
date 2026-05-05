/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Report Scenario
 *  Tests: POST /report/:userId, GET /report/my
 *  Note: We don't re-submit duplicate reports (409 handled gracefully)
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders } from '../helpers/auth.helper.js';
import { expectOk }    from '../helpers/checks.helper.js';
import { BASE_URL, TARGET_USER_IDS } from '../config/env.js';

const REPORT_REASONS = [
  'harassment',
  'fake_profile',
  'inappropriate_content',
  'spam',
];

export function reportScenario(token) {
  const headers  = authHeaders(token);
  const targetId = TARGET_USER_IDS[__VU % TARGET_USER_IDS.length];
  const reason   = REPORT_REASONS[__VU % REPORT_REASONS.length];

  // ── POST /report/:userId ─────────────────────────────────────────────
  const submitRes = http.post(
    `${BASE_URL}/report/${targetId}`,
    JSON.stringify({
      reason,
      details: `Performance test report — VU${__VU}`,
    }),
    { ...headers, tags: { scenario: 'submitReport' } }
  );
  // 201 = submitted, 409 = already reported (both valid in test)
  if (submitRes.status !== 201 && submitRes.status !== 409 && submitRes.status !== 404 && submitRes.status !== 429) {
    console.warn(`POST /report/:userId unexpected: ${submitRes.status} — ${submitRes.body?.slice(0, 100)}`);
  }
  sleep(0.5);

  // ── GET /report/my ────────────────────────────────────────────────────
  const myReportsRes = http.get(
    `${BASE_URL}/report/my`,
    { ...headers, tags: { scenario: 'getMyReports' } }
  );
  expectOk(myReportsRes, 'GET /report/my');
  sleep(0.3);
}
