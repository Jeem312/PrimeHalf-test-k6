/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Like Scenario
 *  Tests: POST /likes/:userId (toggle), GET /likes/my-likes,
 *         GET /likes/count/:userId, GET /likes/who-liked-me
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders }  from '../helpers/auth.helper.js';
import { expectOk }     from '../helpers/checks.helper.js';
import { BASE_URL, TARGET_USER_IDS } from '../config/env.js';

export function likeScenario(token) {
  const headers  = authHeaders(token);
  const targetId = TARGET_USER_IDS[__VU % TARGET_USER_IDS.length];

  // ── POST /likes/:userId (toggle like/unlike) ──────────────────────────
  const toggleRes = http.post(
    `${BASE_URL}/likes/${targetId}`,
    null,
    { ...headers, tags: { scenario: 'toggleLike' } }
  );
  // 200 = liked/unliked, 404 = user not found in test DB — both OK
  if (toggleRes.status !== 200 && toggleRes.status !== 404 && toggleRes.status !== 429) {
    console.warn(`POST /likes/:userId unexpected: ${toggleRes.status}`);
  }
  sleep(0.5);

  // ── GET /likes/count/:userId ─────────────────────────────────────────
  const countRes = http.get(
    `${BASE_URL}/likes/count/${targetId}`,
    { ...headers, tags: { scenario: 'likeCount' } }
  );
  expectOk(countRes, 'GET /likes/count/:userId');
  sleep(0.3);

  // ── GET /likes/my-likes ──────────────────────────────────────────────
  const myLikesRes = http.get(
    `${BASE_URL}/likes/my-likes`,
    { ...headers, tags: { scenario: 'myLikes' } }
  );
  expectOk(myLikesRes, 'GET /likes/my-likes');
  sleep(0.3);

  // ── GET /likes/who-liked-me (premium only → expect 200 or 403) ───────
  const whoRes = http.get(
    `${BASE_URL}/likes/who-liked-me`,
    { ...headers, tags: { scenario: 'whoLikedMe' } }
  );
  if (whoRes.status !== 200 && whoRes.status !== 403) {
    console.warn(`GET /likes/who-liked-me unexpected: ${whoRes.status}`);
  }
  sleep(0.3);
}
