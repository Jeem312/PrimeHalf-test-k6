# ShadiMate — k6 Performance Test Suite

Complete A-to-Z performance testing guide for the ShadiMate API.

---

## 📁 Folder Structure

```
shadimate-k6/
├── tests/
│   ├── main.test.js          ← Full suite (all APIs)
│   ├── smoke.test.js         ← Quick sanity check (2 VU, 2 min)
│   ├── stress.test.js        ← Breaking point finder (up to 200 VU)
│   ├── spike.test.js         ← Sudden burst simulation
│   ├── ratelimit.test.js     ← Rate limiter verification
│   │
│   ├── config/
│   │   ├── env.js            ← BASE_URL, test users, geo IDs
│   │   └── options.js        ← Stages + thresholds for each test type
│   │
│   ├── helpers/
│   │   ├── auth.helper.js    ← Login + token helper
│   │   └── checks.helper.js  ← Reusable assertion helpers
│   │
│   └── scenarios/            ← One file per API module
│       ├── auth.scenario.js
│       ├── profile.scenario.js
│       ├── chat.scenario.js
│       ├── like.scenario.js
│       ├── notification.scenario.js
│       ├── subscription.scenario.js
│       ├── album.scenario.js
│       ├── geo.scenario.js
│       ├── blockIgnore.scenario.js
│       ├── report.scenario.js
│       ├── dreamPartner.scenario.js
│       ├── personality.scenario.js
│       └── profileVisit.scenario.js
│
└── scripts/
    └── seedTestData.js       ← Creates test users in MongoDB
```

---

## 🚀 Step-by-Step Setup

### Step 1 — Install k6

```bash
# macOS
brew install k6

# Windows
winget install k6 --source winget

# Ubuntu/Debian
sudo gpg --no-default-keyring \
  --keyring /usr/share/keyrings/k6-archive-keyring.gpg \
  --keyserver hkp://keyserver.ubuntu.com:80 \
  --recv-keys C5AD17C747E3415A3642D57D77C6C491D6AC1D69

echo "deb [signed-by=/usr/share/keyrings/k6-archive-keyring.gpg] \
  https://dl.k6.io/deb stable main" \
  | sudo tee /etc/apt/sources.list.d/k6.list

sudo apt-get update && sudo apt-get install k6

# Verify
k6 version
```

---

### Step 2 — Seed Test Data

The seed script creates 10 test users in your MongoDB.

```bash
# 1. Install seeder dependencies
npm install

# 2. Create .env in this folder (same values as your server .env)
echo "DB_URL=mongodb+srv://..." > .env

# 3. Run seeder (server must have been started at least once to seed geo data)
npm run seed
```

The script will print a block like this — **copy these values into `tests/config/env.js`**:

```
═══════════════════════════════════════════════
  Copy these IDs into tests/config/env.js
═══════════════════════════════════════════════

export const TARGET_USER_IDS = [
  '665f1a2b3c4d5e6f7a8b9c01',
  '665f1a2b3c4d5e6f7a8b9c02',
  '665f1a2b3c4d5e6f7a8b9c03',
];

Division ID : 665f...
District ID : 665f...
```

---

### Step 3 — Configure `tests/config/env.js`

Open `tests/config/env.js` and update:

```js
// Your deployed server URL
export const BASE_URL = 'https://your-server.onrender.com/api/v1';

// Paste IDs from seed script output
export const TARGET_USER_IDS = ['real-id-1', 'real-id-2', 'real-id-3'];
export const GEO = {
  divisionId: 'real-division-id',
  districtId: 'real-district-id',
};
```

---

### Step 4 — Run Smoke Test First (Always)

Always run smoke before anything else to confirm the server is alive:

```bash
npm run smoke
# or with env override:
k6 run tests/smoke.test.js -e BASE_URL=https://your-server.onrender.com/api/v1
```

You should see output like:
```
✓ [smoke] server alive
✓ [smoke] geo 200
✓ [smoke] login status 200
✓ [smoke] /me 200

http_req_duration..........: avg=234ms  p(95)=312ms
http_req_failed............: 0.00%
```

---

### Step 5 — Run Full Load Test (Locally)

```bash
npm run load
# or
k6 run tests/main.test.js -e BASE_URL=https://your-server.onrender.com/api/v1
```

To change the load profile (smoke/moderate/stress/spike), edit `main.test.js`:
```js
stages: STAGES.moderate,  // ← change this
```

---

### Step 6 — Grafana Cloud Setup (for Cloud Runs)

1. Go to [grafana.com](https://grafana.com) → Create free account
2. **My Account** → **Security** → **Access Policies** → Create token
   - Scope: `k6:read` and `k6:write`
3. Login to k6 Cloud:
```bash
k6 cloud login --token YOUR_GRAFANA_API_TOKEN
```
4. Get your **Project ID** from [app.k6.io](https://app.k6.io) → Projects
5. Set it in `main.test.js`:
```js
cloud: {
  projectID: 123456,   // ← your project ID
  name: 'ShadiMate — Full API Test',
}
```
6. Run on cloud:
```bash
npm run load:cloud
# or
k6 cloud tests/main.test.js -e BASE_URL=https://your-server.onrender.com/api/v1
```

---

### Step 7 — View Results in Grafana Cloud

After `k6 cloud ...` runs, the terminal shows a link:
```
Running test on cloud. Track it here: https://app.k6.io/runs/123456
```

In the dashboard you'll see:
- **HTTP Response Times** — p50, p90, p95, p99 per endpoint
- **Virtual Users** — how many concurrent users over time
- **Request Rate** — requests per second
- **Error Rate** — failed requests %
- **Threshold Results** — pass/fail for each rule
- **Checks Passed/Failed** — per named assertion

---

## 🧪 Test Types & When to Use

| Test | Command | When |
|------|---------|------|
| **Smoke** | `npm run smoke` | Every deploy — confirm server works |
| **Load** | `npm run load` | Weekly — realistic traffic simulation |
| **Stress** | `npm run stress` | Before major releases — find breaking point |
| **Spike** | `npm run spike` | Before email campaigns / featured posts |
| **Rate Limit** | `npm run ratelimit` | After changing rate limiter config |

---

## ⚙️ Thresholds Explained

Defined in `tests/config/options.js`:

| Threshold | Meaning |
|-----------|---------|
| `p(95)<2000` | 95% of requests must finish < 2 seconds |
| `http_req_failed rate<0.02` | Error rate must be < 2% |
| `errors{type:auth} count<5` | Fewer than 5 auth failures total |

**If a threshold is breached**, k6 exits with code 99 (useful for CI/CD).

---

## 🔴 Important: Rate Limiter Awareness

Your server has these limits (from `rateLimiter.ts`):

| Limiter | Limit |
|---------|-------|
| Global | 500 req / 15 min per IP |
| Profile search | 60 req / min per user |
| Login | 5 req / 15 min per IP+identifier |
| Likes | 30 req / min per user |
| Album | 20 req / 15 min per user |
| Report | 5 req / hour per user |
| Payment | 10 req / hour per user |

**The tests are designed to NOT hit rate limits** (except `ratelimit.test.js`).  
If you run with too many VUs sharing the same test users, you may hit 429s.  
10 test users × 30 VUs max = safe for most tests.

---

## 📈 Reading Results

A healthy run looks like:

```
✓ checks.........................: 99.23% ✓ 3847  ✗ 30
  http_req_duration.............: avg=234ms  p(90)=892ms  p(95)=1.24s  p(99)=2.3s
  http_req_failed...............: 0.78%   ✓ 4877  ✗ 38
  http_reqs.....................: 4915    8.19/s
  iterations....................: 245     0.41/s
  vus...........................: 50      min=1  max=50
```

Watch out for:
- `p(95)` climbing above 2000ms → MongoDB/Redis slow
- `http_req_failed` above 2% → server errors or rate limits
- Checks failing → response shape changed or auth broken

---

## 🩺 Troubleshooting

**Login fails for all VUs**
→ Seed script hasn't run, or BASE_URL is wrong.

**403 on /likes/who-liked-me or /profile-visits**
→ Expected — test users are free tier. Tests handle this gracefully.

**429 Too Many Requests**
→ Either rate limit is working (expected in `ratelimit.test.js`) or you have too many VUs. Reduce VU count or spread users across more test accounts.

**MongoDB connection timeout under stress**
→ Check Atlas connection pool limits. Consider upgrading cluster tier or adding `maxPoolSize` to `DB_URL`.

**Redis connection errors**
→ Check Redis URL in env. k6 tests don't connect to Redis directly, but the server needs it. Verify server logs.
# PrimeHalf-test-k6
