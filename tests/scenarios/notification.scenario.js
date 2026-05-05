/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Notification Scenario
 *  Tests: GET /notifications, GET /notifications/unread-count,
 *         PATCH /notifications/mark-all-read
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders } from '../helpers/auth.helper.js';
import { expectOk, parseBody } from '../helpers/checks.helper.js';
import { BASE_URL } from '../config/env.js';

export function notificationScenario(token) {
  const headers = authHeaders(token);

  // ── GET /notifications?page=1&limit=20 ──────────────────────────────
  const listRes = http.get(
    `${BASE_URL}/notifications?page=1&limit=20`,
    { ...headers, tags: { scenario: 'getNotifications' } }
  );
  expectOk(listRes, 'GET /notifications');
  sleep(0.3);

  // ── GET /notifications/unread-count ─────────────────────────────────
  const countRes = http.get(
    `${BASE_URL}/notifications/unread-count`,
    { ...headers, tags: { scenario: 'unreadCount' } }
  );
  expectOk(countRes, 'GET /notifications/unread-count');
  sleep(0.3);

  // ── PATCH /notifications/mark-all-read ──────────────────────────────
  const markRes = http.patch(
    `${BASE_URL}/notifications/mark-all-read`,
    null,
    { ...headers, tags: { scenario: 'markAllRead' } }
  );
  expectOk(markRes, 'PATCH /notifications/mark-all-read');
  sleep(0.3);

  // ── Delete first notification if exists ─────────────────────────────
  const body = parseBody(listRes);
  const firstNotif = body?.data?.[0];
  if (firstNotif?._id) {
    const delRes = http.del(
      `${BASE_URL}/notifications/${firstNotif._id}`,
      null,
      { ...headers, tags: { scenario: 'deleteNotification' } }
    );
    expectOk(delRes, 'DELETE /notifications/:id');
  }
  sleep(0.3);
}
