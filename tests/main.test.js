/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — k6 Performance Test Suite (MAIN ENTRY POINT)
 *  Run locally : k6 run tests/main.test.js
 *  Run on Cloud: k6 cloud tests/main.test.js
 * ═══════════════════════════════════════════════════════════════
 */

import { group, sleep } from 'k6';
import { authScenario }         from './scenarios/auth.scenario.js';
import { profileScenario }      from './scenarios/profile.scenario.js';
import { chatScenario }         from './scenarios/chat.scenario.js';
import { likeScenario }         from './scenarios/like.scenario.js';
import { notificationScenario } from './scenarios/notification.scenario.js';
import { subscriptionScenario } from './scenarios/subscription.scenario.js';
import { albumScenario }        from './scenarios/album.scenario.js';
import { geoScenario }          from './scenarios/geo.scenario.js';
import { blockIgnoreScenario }  from './scenarios/blockIgnore.scenario.js';
import { reportScenario }       from './scenarios/report.scenario.js';
import { dreamPartnerScenario } from './scenarios/dreamPartner.scenario.js';
import { personalityScenario }  from './scenarios/personality.scenario.js';
import { loginAndGetToken }     from './helpers/auth.helper.js';
import { THRESHOLDS, STAGES }   from './config/options.js';

// ─── k6 Options ─────────────────────────────────────────────────────────────
export const options = {
  stages: STAGES.moderate,   // change to STAGES.smoke / .stress / .spike as needed
  thresholds: THRESHOLDS,
  cloud: {
    name: 'ShadiMate — Full API Test',
    projectID: __ENV.K6_PROJECT_ID ? parseInt(__ENV.K6_PROJECT_ID) : undefined,
  },
};

// ─── Default Export (Virtual User flow) ─────────────────────────────────────
export default function () {
  const token = loginAndGetToken();
  if (!token) return;

  group('01 — Auth', ()         => authScenario(token));
  sleep(1);

  group('02 — Profile',  ()     => profileScenario(token));
  sleep(1);

  group('03 — Chat', ()         => chatScenario(token));
  sleep(1);

  group('04 — Likes', ()        => likeScenario(token));
  sleep(1);

  group('05 — Notifications',() => notificationScenario(token));
  sleep(1);

  group('06 — Subscriptions',() => subscriptionScenario(token));
  sleep(1);

  group('07 — Album', ()        => albumScenario(token));
  sleep(1);

  group('08 — Geo (public)', () => geoScenario());
  sleep(1);

  group('09 — Block & Ignore',()=> blockIgnoreScenario(token));
  sleep(1);

  group('10 — Report', ()       => reportScenario(token));
  sleep(1);

  group('11 — Dream Partner', ()=> dreamPartnerScenario(token));
  sleep(1);

  group('12 — Personality', ()  => personalityScenario());
  sleep(2);
}
