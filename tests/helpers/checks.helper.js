/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Response Check Helpers
 * ═══════════════════════════════════════════════════════════════
 */

import { check } from 'k6';
import { Counter } from 'k6/metrics';

const profileErrors = new Counter('errors', { type: 'profile' });
const chatErrors    = new Counter('errors', { type: 'chat' });
const generalErrors = new Counter('errors', { type: 'general' });

/**
 * Assert HTTP 200 + success:true
 */
export function expectOk(res, label, errorCounter = generalErrors) {
  const ok = check(res, {
    [`[${label}] status 200`]:    (r) => r.status === 200,
    [`[${label}] success true`]:  (r) => {
      try { return JSON.parse(r.body).success === true; } catch { return false; }
    },
  });
  if (!ok) {
    errorCounter.add(1);
    console.warn(`[${label}] FAILED ${res.status}: ${res.body?.slice(0, 150)}`);
  }
  return ok;
}

/**
 * Assert HTTP 201 Created
 */
export function expectCreated(res, label, errorCounter = generalErrors) {
  const ok = check(res, {
    [`[${label}] status 201`]: (r) => r.status === 201,
  });
  if (!ok) {
    errorCounter.add(1);
    console.warn(`[${label}] FAILED ${res.status}: ${res.body?.slice(0, 150)}`);
  }
  return ok;
}

/**
 * Assert that response contains pagination meta
 */
export function expectPaginated(res, label) {
  return check(res, {
    [`[${label}] has meta`]:  (r) => {
      try { return !!JSON.parse(r.body).meta; } catch { return false; }
    },
    [`[${label}] has data`]:  (r) => {
      try { return Array.isArray(JSON.parse(r.body).data); } catch { return false; }
    },
  });
}

/**
 * Safely parse JSON body, return null on failure
 */
export function parseBody(res) {
  try { return JSON.parse(res.body); } catch { return null; }
}

export { profileErrors, chatErrors, generalErrors };
