/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Environment & Test Data Config
 *
 *  Override BASE_URL at runtime:
 *    k6 run -e BASE_URL=https://your-server.onrender.com/api/v1 tests/main.test.js
 * ═══════════════════════════════════════════════════════════════
 */

// ─── Base URL ────────────────────────────────────────────────────────────────
// Priority: env var → localhost fallback

// এই line টা খোলো
export const BASE_URL = __ENV.BASE_URL || 'https://shadi-mate-server.onrender.com/api/v1';

// ─── Test Users ──────────────────────────────────────────────────────────────
// Pre-seeded users in your test DB
// VU index (__VU) cycles through these so each virtual user gets a unique account
export const TEST_USERS = [
  { identifier: 'testuser1@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser2@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser3@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser4@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser5@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser6@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser7@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser8@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser9@shadimate.com', password: 'Test123456' },
  { identifier: 'testuser10@shadimate.com', password: 'Test123456' },
];

// Admin user (for email campaign, report review, etc.)
export const ADMIN_USER = {
  identifier: 'admin@gmail.com',
  password: '123456',
};

// ─── Test Target User IDs ────────────────────────────────────────────────────
// Pre-seeded target user IDs for like/block/report/visit tests
// Replace these with actual _id values from your test DB
export const TARGET_USER_IDS = ['69f5bb6e4dde48e581206f05',
  '69f5bb6f4dde48e581206f0b',
  '69f5bb6f4dde48e581206f11'];

// ─── Pre-seeded Photo URLs (for album tests) ─────────────────────────────────
export const SAMPLE_PHOTO_URLS = [
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400',
  'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=400',
];

// ─── Geo IDs (from your seeded DB) ───────────────────────────────────────────
// Replace with real ObjectIds from your DB after seeding
export const GEO = {
  divisionId: '69bc381a2c391580062060f5',  // Dhaka
  districtId: '69bc381a2c391580062060f7',  // Dhaka District
  thanaId:    '69bc381a2c39158006206101',  // Dhanmondi
};

// ─── Timeouts ────────────────────────────────────────────────────────────────
export const TIMEOUT = '60s';  
