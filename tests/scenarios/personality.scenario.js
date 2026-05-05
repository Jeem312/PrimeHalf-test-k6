/**
 * ═══════════════════════════════════════════════════════════════
 *  ShadiMate — Personality Test Scenario (Public endpoints)
 *  Tests: GET /personality-test/questions, POST /personality-test/submit
 * ═══════════════════════════════════════════════════════════════
 */

import http  from 'k6/http';
import { sleep, check } from 'k6';
import { parseBody }    from '../helpers/checks.helper.js';
import { BASE_URL, TIMEOUT } from '../config/env.js';

const JSON_HEADERS = {
  headers: { 'Content-Type': 'application/json' },
  timeout: TIMEOUT,
};

// Simulate 15 answers (all "sometimes" for simplicity)
function buildAnswers(questions) {
  return questions.map((q) => ({
    questionId:     q._id,
    selectedOption: ['agree', 'sometimes', 'disagree'][__VU % 3],
  }));
}

export function personalityScenario() {

  // ── GET /personality-test/questions ───────────────────────────────────
  const questRes = http.get(
    `${BASE_URL}/personality-test/questions`,
    { ...JSON_HEADERS, tags: { scenario: 'getQuestions' } }
  );
  check(questRes, {
    '[personality] questions 200':   (r) => r.status === 200,
    '[personality] has questions':   (r) => {
      try { return JSON.parse(r.body).data?.length > 0; } catch { return false; }
    },
  });
  sleep(0.5);

  const questBody = parseBody(questRes);
  const questions = questBody?.data;
  if (!questions || questions.length === 0) return;

  // ── POST /personality-test/submit ─────────────────────────────────────
  const submitRes = http.post(
    `${BASE_URL}/personality-test/submit`,
    JSON.stringify({ answers: buildAnswers(questions) }),
    { ...JSON_HEADERS, tags: { scenario: 'submitPersonality' } }
  );
  check(submitRes, {
    '[personality] submit 200': (r) => r.status === 200,
    '[personality] has result': (r) => {
      try { return !!JSON.parse(r.body).data?.result?.type; } catch { return false; }
    },
  });
  sleep(0.5);
}
