/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Profile Visit Scenario
 *  Tests: GET /profile-visits/count, GET /profile-visits
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders } from '../helpers/auth.helper.js';
import { expectOk }    from '../helpers/checks.helper.js';
import { BASE_URL }    from '../config/env.js';

export function profileVisitScenario(token) {
  const headers = authHeaders(token);

  // ── GET /profile-visits/count ────────────────────────────────────────
  const countRes = http.get(
    `${BASE_URL}/profile-visits/count`,
    { ...headers, tags: { scenario: 'visitCount' } }
  );
  expectOk(countRes, 'GET /profile-visits/count');
  sleep(0.3);

  // ── GET /profile-visits (premium only → 200 or 403) ──────────────────
  const visitorsRes = http.get(
    `${BASE_URL}/profile-visits?page=1&limit=20`,
    { ...headers, tags: { scenario: 'getVisitors' } }
  );
  if (visitorsRes.status !== 200 && visitorsRes.status !== 403) {
    console.warn(`GET /profile-visits unexpected: ${visitorsRes.status}`);
  }
  sleep(0.3);
}
