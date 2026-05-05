/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Geo Scenario (Public endpoints, no auth needed)
 *  Tests: GET /geo/divisions, GET /geo/divisions/:id/districts,
 *         GET /geo/districts/:id/thanas, GET /geo/universities
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep, check } from 'k6';
import { parseBody }   from '../helpers/checks.helper.js';
import { BASE_URL, GEO, TIMEOUT } from '../config/env.js';

const JSON_HEADERS = {
  headers: { 'Content-Type': 'application/json' },
  timeout: TIMEOUT,
};

export function geoScenario() {

  // ── GET /geo/divisions ────────────────────────────────────────────────
  const divRes = http.get(
    `${BASE_URL}/geo/divisions`,
    { ...JSON_HEADERS, tags: { scenario: 'getDivisions' } }
  );
  check(divRes, {
    '[geo] divisions 200':  (r) => r.status === 200,
    '[geo] divisions array': (r) => {
      try { return Array.isArray(JSON.parse(r.body).data); } catch { return false; }
    },
  });

  // Pick first division id from response (or fallback to config)
  const divBody     = parseBody(divRes);
  const divisionId  = divBody?.data?.[0]?._id || GEO.divisionId;
  sleep(0.2);

  // ── GET /geo/divisions/:id/districts ─────────────────────────────────
  const distRes = http.get(
    `${BASE_URL}/geo/divisions/${divisionId}/districts`,
    { ...JSON_HEADERS, tags: { scenario: 'getDistricts' } }
  );
  check(distRes, {
    '[geo] districts 200': (r) => r.status === 200,
  });

  const distBody   = parseBody(distRes);
  const districtId = distBody?.data?.[0]?._id || GEO.districtId;
  sleep(0.2);

  // ── GET /geo/districts/:id/thanas ────────────────────────────────────
  const thanaRes = http.get(
    `${BASE_URL}/geo/districts/${districtId}/thanas`,
    { ...JSON_HEADERS, tags: { scenario: 'getThanas' } }
  );
  check(thanaRes, {
    '[geo] thanas 200': (r) => r.status === 200,
  });
  sleep(0.2);

  // ── GET /geo/universities (with search) ───────────────────────────────
  const uniRes = http.get(
    `${BASE_URL}/geo/universities?type=govt`,
    { ...JSON_HEADERS, tags: { scenario: 'getUniversities' } }
  );
  check(uniRes, {
    '[geo] universities 200': (r) => r.status === 200,
  });
  sleep(0.2);

  // ── GET /geo/universities?search= ────────────────────────────────────
  const uniSearchRes = http.get(
    `${BASE_URL}/geo/universities?search=Dhaka`,
    { ...JSON_HEADERS, tags: { scenario: 'searchUniversities' } }
  );
  check(uniSearchRes, {
    '[geo] uni search 200': (r) => r.status === 200,
  });
  sleep(0.2);
}
