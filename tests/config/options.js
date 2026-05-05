/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Test Options & Thresholds
 * ═══════════════════════════════════════════════════════════════
 */

// ─── Load Stages ────────────────────────────────────────────────────────────
export const STAGES = {

  // 1) Smoke Test — just check everything works (2 min, 2 VU)
  smoke: [
    { duration: '1m', target: 2 },
    { duration: '1m', target: 0 },
  ],

  // 2) Moderate Load — realistic daily traffic
  moderate: [
    { duration: '1m',  target: 10  },   // ramp up
    { duration: '3m',  target: 30  },   // hold
    { duration: '1m',  target: 50  },   // push a bit higher
    { duration: '3m',  target: 50  },   // hold peak
    { duration: '1m',  target: 0   },   // ramp down
  ],

  // 3) Stress Test — find the breaking point
  stress: [
    { duration: '2m',  target: 50  },
    { duration: '3m',  target: 100 },
    { duration: '3m',  target: 150 },
    { duration: '3m',  target: 200 },
    { duration: '3m',  target: 0   },
  ],

  // 4) Spike Test — sudden burst (e.g. email campaign goes out)
  spike: [
    { duration: '30s', target: 5   },   // normal baseline
    { duration: '30s', target: 200 },   // SPIKE — sudden jump
    { duration: '1m',  target: 200 },   // hold spike
    { duration: '30s', target: 5   },   // drop back
    { duration: '1m',  target: 0   },
  ],

  // 5) Soak / Endurance Test — run for a long time at medium load
  soak: [
    { duration: '5m',  target: 30  },
    { duration: '30m', target: 30  },   // hold 30 min
    { duration: '5m',  target: 0   },
  ],
};

// ─── Thresholds ──────────────────────────────────────────────────────────────
// These define PASS/FAIL criteria for each test run
export const THRESHOLDS = {

  // ── Global HTTP ───────────────────────────────────────────────────────────
  http_req_duration: [
    'p(50)<500',    // 50% of requests finish in < 500ms
    'p(90)<1500',   // 90% finish in < 1.5s
    'p(95)<2000',   // 95% finish in < 2s
    'p(99)<4000',   // 99% finish in < 4s  (FAIL if breached)
  ],
  http_req_failed:   ['rate<0.02'],  // Global error rate < 2%

  // ── Auth ──────────────────────────────────────────────────────────────────
  'http_req_duration{scenario:login}':    ['p(95)<1500'],
  'http_req_duration{scenario:register}': ['p(95)<1500'],

  // ── Profile ───────────────────────────────────────────────────────────────
  'http_req_duration{scenario:getProfiles}': ['p(95)<2000'],
  'http_req_duration{scenario:getMyProfile}':['p(95)<800'],

  // ── Chat ──────────────────────────────────────────────────────────────────
  'http_req_duration{scenario:conversations}': ['p(95)<1000'],
  'http_req_duration{scenario:chatHistory}':   ['p(95)<1500'],

  // ── Custom error counters ──────────────────────────────────────────────────
  'errors{type:auth}':    ['count<5'],
  'errors{type:profile}': ['count<10'],
  'errors{type:chat}':    ['count<10'],
};
