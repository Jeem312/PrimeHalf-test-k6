/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Profile Scenario
 *  Tests: GET /profile, GET /profile/my, GET /profile/:userId
 *         PATCH /profile (update)
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders }                     from '../helpers/auth.helper.js';
import { expectOk, expectPaginated, parseBody, profileErrors } from '../helpers/checks.helper.js';
import { BASE_URL, TARGET_USER_IDS }       from '../config/env.js';

export function profileScenario(token) {
  const headers = authHeaders(token);

  // ── GET /profile (browse with pagination) ───────────────────────────────
  const browseRes = http.get(
    `${BASE_URL}/profile?page=1&limit=10`,
    { ...headers, tags: { scenario: 'getProfiles' } }
  );
  expectOk(browseRes, 'GET /profile (browse)');
  expectPaginated(browseRes, 'GET /profile (browse)');
  sleep(0.5);

  // ── GET /profile?search=... (search filter) ──────────────────────────────
  const searchRes = http.get(
    `${BASE_URL}/profile?search=Dhaka&page=1&limit=5`,
    { ...headers, tags: { scenario: 'getProfiles' } }
  );
  expectOk(searchRes, 'GET /profile (search)');
  sleep(0.3);

  // ── GET /profile?faith=Islam&practiceLevel=Practicing ────────────────────
  const filterRes = http.get(
    `${BASE_URL}/profile?faith=Islam&practiceLevel=Practicing&page=1&limit=5`,
    { ...headers, tags: { scenario: 'getProfiles' } }
  );
  expectOk(filterRes, 'GET /profile (filtered)');
  sleep(0.3);

  // ── GET /profile/my ───────────────────────────────────────────────────────
  const myRes = http.get(
    `${BASE_URL}/profile/my`,
    { ...headers, tags: { scenario: 'getMyProfile' } }
  );
  expectOk(myRes, 'GET /profile/my');
  sleep(0.3);

  // ── GET /profile/:userId (view another user's profile) ───────────────────
  const targetId = TARGET_USER_IDS[__VU % TARGET_USER_IDS.length];
  const singleRes = http.get(
    `${BASE_URL}/profile/${targetId}`,
    { ...headers, tags: { scenario: 'getProfileById' } }
  );
  // 200 or 404 are both acceptable here (user may not exist in test DB)
  if (singleRes.status !== 200 && singleRes.status !== 404) {
    profileErrors.add(1);
    console.warn(`GET /profile/:id unexpected status: ${singleRes.status}`);
  }
  sleep(0.3);

  // ── PATCH /profile (update a field) ──────────────────────────────────────
  const updateRes = http.patch(
    `${BASE_URL}/profile`,
    JSON.stringify({ aboutMe: `Performance test update — VU ${__VU}` }),
    { ...headers, tags: { scenario: 'updateProfile' } }
  );
  expectOk(updateRes, 'PATCH /profile');
  sleep(0.5);
}
