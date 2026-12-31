import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../server/app.js';

async function startTestServer(options = {}) {
  const app = createApp(options);
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('API returns consistent { ok, data/error, meta } schema and validates inputs', async () => {
  const { server, baseUrl } = await startTestServer({
    rateLimitMax: 50,
    getAIStatus: () => ({ configured: false, provider: 'rule-based', model: null, label: 'Rule-Based Analyser' }),
  });

  try {
    // Health
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const health = await healthRes.json();
    assert.equal(healthRes.status, 200);
    assert.equal(health.ok, true);
    assert.equal(health.meta.schema_version, '2.0');
    assert.equal(health.data.engine.provider, 'rule-based');

    // Empty input
    const emptyRes = await fetch(`${baseUrl}/api/analyse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ' }),
    });
    const emptyJson = await emptyRes.json();
    assert.equal(emptyRes.status, 400);
    assert.equal(emptyJson.ok, false);
    assert.equal(emptyJson.error.code, 'EMPTY_INPUT');

    // Oversized input (> 20,000 chars)
    const bigRes = await fetch(`${baseUrl}/api/analyse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'x'.repeat(20005) }),
    });
    const bigJson = await bigRes.json();
    assert.equal(bigRes.status, 400);
    assert.equal(bigJson.ok, false);
    assert.equal(bigJson.error.code, 'INPUT_TOO_LONG');

    // Malformed JSON
    const badJsonRes = await fetch(`${baseUrl}/api/analyse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{bad json',
    });
    const badJson = await badJsonRes.json();
    assert.equal(badJsonRes.status, 400);
    assert.equal(badJson.ok, false);
    assert.equal(badJson.error.code, 'INVALID_JSON');

    // Unknown route -> 404 consistent schema
    const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist`);
    const notFound = await notFoundRes.json();
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFound.ok, false);
    assert.equal(notFound.error.code, 'NOT_FOUND');

    // Valid analysis
    const validRes = await fetch(`${baseUrl}/api/analyse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Build a modern restaurant website quickly with a menu page.' }),
    });
    const valid = await validRes.json();
    assert.equal(validRes.status, 200);
    assert.equal(valid.ok, true);
    assert.equal(valid.data.schema_version, '2.0');
    assert.ok(Array.isArray(valid.data.needs_review));
    assert.ok(typeof valid.data.readiness.score === 'number');
    assert.equal(valid.data.evidence_guard.brief_source, 'backend-validated-confirmed-only');

    // Security headers present
    assert.equal(validRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(validRes.headers.get('x-frame-options'), 'DENY');
  } finally {
    server.close();
  }
});

test('CORS allowlist allows approved origin and blocks unapproved origin', async () => {
  const { server, baseUrl } = await startTestServer({
    allowedOrigins: ['https://approved.example.com'],
    rateLimitMax: 50,
  });

  try {
    const okRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://approved.example.com' },
    });
    assert.equal(okRes.status, 200);
    assert.equal(okRes.headers.get('access-control-allow-origin'), 'https://approved.example.com');

    const badRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil-site.example.net' },
    });
    const badJson = await badRes.json();
    assert.equal(badRes.status, 403);
    assert.equal(badJson.ok, false);
    assert.equal(badJson.error.code, 'CORS_ORIGIN_DENIED');
    assert.equal(badRes.headers.get('access-control-allow-origin'), null);
  } finally {
    server.close();
  }
});

test('rate limiting returns 429 with Retry-After header when exceeded', async () => {
  const { server, baseUrl } = await startTestServer({
    rateLimitMax: 2,
    rateLimitWindowMs: 60000,
    getAIStatus: () => ({ configured: false, provider: 'rule-based', model: null, label: 'Rule-Based Analyser' }),
  });

  try {
    const payload = JSON.stringify({ text: 'Build a portfolio website.' });
    const headers = { 'Content-Type': 'application/json' };

    const r1 = await fetch(`${baseUrl}/api/analyse`, { method: 'POST', headers, body: payload });
    const r2 = await fetch(`${baseUrl}/api/analyse`, { method: 'POST', headers, body: payload });
    const r3 = await fetch(`${baseUrl}/api/analyse`, { method: 'POST', headers, body: payload });
    const r3Json = await r3.json();

    assert.equal(r1.status, 200);
    assert.equal(r2.status, 200);
    assert.equal(r3.status, 429);
    assert.equal(r3Json.ok, false);
    assert.equal(r3Json.error.code, 'RATE_LIMIT_EXCEEDED');
    assert.ok(Number(r3.headers.get('retry-after')) >= 1);
  } finally {
    server.close();
  }
});

test('AI provider failure falls back transparently to Rule-Based Analyser without leaking secrets', async () => {
  const { server, baseUrl } = await startTestServer({
    rateLimitMax: 50,
    getAIStatus: () => ({ configured: true, provider: 'gemini', model: 'gemini-2.5-flash', label: 'AI (gemini-2.5-flash)' }),
    analyseWithAI: async () => {
      throw new Error('Upstream failure with secret AIzaSECRET1234567890');
    },
  });

  try {
    const res = await fetch(`${baseUrl}/api/analyse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Build a website with a menu page.' }),
    });
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.ok, true);
    assert.equal(json.data.analysis_engine, 'rule-based');
    assert.equal(json.data.ai_fallback, true);
    assert.ok(!JSON.stringify(json).includes('AIzaSECRET'));
  } finally {
    server.close();
  }
});
