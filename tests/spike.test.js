/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — SPIKE TEST
 *  Purpose : Simulate sudden traffic burst (e.g. email campaign)
 *  Run     : k6 run tests/spike.test.js -e BASE_URL=https://...
 *  Duration: ~5 minutes
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { check, sleep } from 'k6';
import { loginAndGetToken, authHeaders } from './helpers/auth.helper.js';
import { BASE_URL } from './config/env.js';

export const options = {
  stages: [
    { duration: '30s', target: 10  },   // normal baseline
    { duration: '10s', target: 200 },   // INSTANT SPIKE
    { duration: '2m',  target: 200 },   // sustain spike
    { duration: '10s', target: 10  },   // back to normal
    { duration: '1m',  target: 10  },   // hold normal
    { duration: '30s', target: 0   },
  ],
  thresholds: {
    http_req_duration: ['p(99)<6000'],
    http_req_failed:   ['rate<0.15'],
  },
  cloud: {
    name: 'ShadiMate — Spike Test',
  },
};

export default function () {
  const token = loginAndGetToken();
  if (!token) { sleep(1); return; }

  const headers = authHeaders(token);

  // Simulate users flooding in after an email campaign
  http.get(`${BASE_URL}/profile?page=1&limit=10`, { ...headers, tags: { endpoint: 'profile_browse' } });
  sleep(0.3);

  http.get(`${BASE_URL}/subscriptions/plans`, { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'plans' } });
  sleep(0.3);

  http.get(`${BASE_URL}/auth/me`, { ...headers, tags: { endpoint: 'me' } });
  sleep(1);
}
