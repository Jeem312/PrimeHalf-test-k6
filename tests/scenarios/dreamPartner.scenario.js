/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Dream Partner Scenario
 *  Tests: POST /dream-partner (save preference), GET /dream-partner (matches)
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders } from '../helpers/auth.helper.js';
import { expectOk }    from '../helpers/checks.helper.js';
import { BASE_URL }    from '../config/env.js';

const PRACTICE_LEVELS   = ['Practicing', 'Regular', 'Occasional', 'Not Practicing'];
const ECONOMICAL_STATUS = ['Low', 'Medium', 'High', 'Middle Class', 'Upper Middle Class'];
const HABITS            = ['Reading Books', 'Traveling', 'Cooking', 'Sports', 'Technology'];

export function dreamPartnerScenario(token) {
  const headers = authHeaders(token);

  // ── POST /dream-partner (save / update preference) ────────────────────
  const saveRes = http.post(
    `${BASE_URL}/dream-partner`,
    JSON.stringify({
      practiceLevel:    PRACTICE_LEVELS[__VU % PRACTICE_LEVELS.length],
      economicalStatus: ECONOMICAL_STATUS[__VU % ECONOMICAL_STATUS.length],
      habits:           [HABITS[__VU % HABITS.length], HABITS[(__VU + 1) % HABITS.length]],
    }),
    { ...headers, tags: { scenario: 'saveDreamPartner' } }
  );
  expectOk(saveRes, 'POST /dream-partner');
  sleep(0.5);

  // ── GET /dream-partner (find matches) ─────────────────────────────────
  const matchRes = http.get(
    `${BASE_URL}/dream-partner?page=1&limit=10`,
    { ...headers, tags: { scenario: 'getDreamPartnerMatches' } }
  );
  expectOk(matchRes, 'GET /dream-partner');
  sleep(0.5);
}
