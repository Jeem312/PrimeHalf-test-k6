/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Album Scenario
 *  Tests: GET /album, POST /album/add, PATCH /album/:photoId,
 *         DELETE /album/delete/:photoId
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders }              from '../helpers/auth.helper.js';
import { expectOk, parseBody }      from '../helpers/checks.helper.js';
import { BASE_URL, SAMPLE_PHOTO_URLS, TARGET_USER_IDS } from '../config/env.js';

export function albumScenario(token) {
  const headers = authHeaders(token);

  // ── GET /album (my album) ────────────────────────────────────────────
  const myAlbumRes = http.get(
    `${BASE_URL}/album`,
    { ...headers, tags: { scenario: 'getMyAlbum' } }
  );
  expectOk(myAlbumRes, 'GET /album (my)');
  sleep(0.3);

  // ── GET /album/:userId (another user's album) ────────────────────────
  const targetId  = TARGET_USER_IDS[__VU % TARGET_USER_IDS.length];
  const userAlbum = http.get(
    `${BASE_URL}/album/${targetId}`,
    { ...headers, tags: { scenario: 'getUserAlbum' } }
  );
  expectOk(userAlbum, 'GET /album/:userId');
  sleep(0.3);

  // ── POST /album/add (add single photo) ───────────────────────────────
  const addRes = http.post(
    `${BASE_URL}/album/add`,
    JSON.stringify({
      url:     SAMPLE_PHOTO_URLS[__VU % SAMPLE_PHOTO_URLS.length],
      caption: `Perf test photo — VU${__VU} iter${__ITER}`,
    }),
    { ...headers, tags: { scenario: 'addPhoto' } }
  );
  expectOk(addRes, 'POST /album/add');

  // Extract first photo id for update/delete tests
  const addBody = parseBody(addRes);
  const photos  = addBody?.data?.photos;
  if (photos && photos.length > 0) {
    const photoId = photos[photos.length - 1]._id;
    sleep(0.3);

    // ── PATCH /album/:photoId (update caption) ───────────────────────
    const updateRes = http.patch(
      `${BASE_URL}/album/${photoId}`,
      JSON.stringify({ caption: `Updated caption VU${__VU}` }),
      { ...headers, tags: { scenario: 'updatePhoto' } }
    );
    expectOk(updateRes, 'PATCH /album/:photoId');
    sleep(0.3);

    // ── DELETE /album/delete/:photoId ────────────────────────────────
    const delRes = http.del(
      `${BASE_URL}/album/delete/${photoId}`,
      null,
      { ...headers, tags: { scenario: 'deletePhoto' } }
    );
    expectOk(delRes, 'DELETE /album/delete/:photoId');
  }
  sleep(0.3);
}
