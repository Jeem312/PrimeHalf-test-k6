/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Subscription Scenario
 *  Tests: GET /subscriptions/plans, GET /subscriptions/currency,
 *         GET /subscriptions/my, GET /subscriptions/history
 *  NOTE: We do NOT test /subscriptions/initiate (real payment) here.
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep } from 'k6';
import { authHeaders } from '../helpers/auth.helper.js';
import { expectOk }    from '../helpers/checks.helper.js';
import { BASE_URL, TIMEOUT } from '../config/env.js';

export function subscriptionScenario(token) {
  const headers = authHeaders(token);

  // ── GET /subscriptions/plans (public) ────────────────────────────────
  const plansRes = http.get(
    `${BASE_URL}/subscriptions/plans`,
    { headers: { 'Content-Type': 'application/json' }, timeout: TIMEOUT, tags: { scenario: 'getPlans' } }
  );
  expectOk(plansRes, 'GET /subscriptions/plans');
  sleep(0.3);

  // ── GET /subscriptions/currency ──────────────────────────────────────
  const currRes = http.get(
    `${BASE_URL}/subscriptions/currency`,
    { headers: { 'Content-Type': 'application/json' }, timeout: TIMEOUT, tags: { scenario: 'getCurrency' } }
  );
  expectOk(currRes, 'GET /subscriptions/currency');
  sleep(0.3);

  // ── GET /subscriptions/my (active subscription) ──────────────────────
  const mySubRes = http.get(
    `${BASE_URL}/subscriptions/my`,
    { ...headers, tags: { scenario: 'getMySub' } }
  );
  expectOk(mySubRes, 'GET /subscriptions/my');
  sleep(0.3);

  // ── GET /subscriptions/history ────────────────────────────────────────
  const histRes = http.get(
    `${BASE_URL}/subscriptions/history?page=1&limit=10`,
    { ...headers, tags: { scenario: 'subHistory' } }
  );
  expectOk(histRes, 'GET /subscriptions/history');
  sleep(0.3);
}
