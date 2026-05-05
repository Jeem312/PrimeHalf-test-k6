/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Auth Scenario
 *  Tests: GET /me, refresh token, logout
 *  (Registration tested separately in seed script)
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders } from '../helpers/auth.helper.js';
import { expectOk }   from '../helpers/checks.helper.js';
import { BASE_URL }   from '../config/env.js';

export function authScenario(token) {

  // ── GET /auth/me ────────────────────────────────────────────────────────
  const meRes = http.get(
    `${BASE_URL}/auth/me`,
    { ...authHeaders(token), tags: { scenario: 'getMe' } }
  );
  expectOk(meRes, 'GET /auth/me');
  sleep(0.3);

  // ── PATCH /auth (update name) ────────────────────────────────────────────
  const updateRes = http.patch(
    `${BASE_URL}/auth`,
    JSON.stringify({ name: `PerfUser_${__VU}_${Date.now()}` }),
    { ...authHeaders(token), tags: { scenario: 'updateUser' } }
  );
  expectOk(updateRes, 'PATCH /auth (updateUser)');
  sleep(0.3);
}
