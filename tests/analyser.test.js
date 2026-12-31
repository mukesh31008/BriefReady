import test from 'node:test';
import assert from 'node:assert/strict';
import { analyseWithRules } from '../server/analyser.js';
import { detectScopeConflicts } from '../server/conflictDetector.js';
import { analyseWithAI, extractJson, redactSecrets } from '../server/aiProvider.js';
import { computeReadinessScore } from '../shared/readiness.js';

test('vague language detection catches all core vague expressions with exact verbatim quotes', () => {
  const text =
    'Build a modern, simple, user-friendly, professional, attractive, fast, easy to use, fully functional, high quality web app quickly ASAP.';
  const result = analyseWithRules(text);
  const expected = [
    'modern',
    'simple',
    'user-friendly',
    'professional',
    'attractive',
    'fast',
    'quickly',
    'ASAP',
    'easy to use',
    'fully functional',
    'high quality',
  ];

  for (const term of expected) {
    assert.ok(
      result.unclear.some((u) => u.quote.toLowerCase().includes(term.toLowerCase())),
      `Expected vague term "${term}" to be flagged in unclear`
    );
  }
  for (const item of result.unclear) {
    assert.ok(text.includes(item.quote), `Quote must exist verbatim: "${item.quote}"`);
  }
});

test('missing information flags absent details and reports 0 missing on a complete brief', () => {
  const sparse = analyseWithRules('Build a website for my bakery.');
  assert.ok(sparse.missing.some((m) => /deadline/i.test(m.field)));
  assert.ok(sparse.missing.some((m) => /budget/i.test(m.field)));
  assert.ok(sparse.missing.some((m) => /pages/i.test(m.field)));

  const complete = analyseWithRules(
    'Build a 5-page marketing website and landing page for our B2B analytics tool targeting startups. Stack: Next.js and Tailwind CSS, hosted on Vercel by our team. Budget: $8,500. Target launch date: March 15, 2027. Mobile responsive across phone, tablet, and desktop. Colour palette: #0F172A navy and #4F46E5 indigo with Inter font. We will provide all written content, photography, brand guidelines, and logo. Include a contact form and pricing page. Acceptance criteria: approved when Lighthouse score is above 90 and all 5 pages pass QA. No maintenance needed after handover.'
  );
  assert.equal(complete.missing.length, 0);
  assert.ok(complete.confirmed.some((c) => c.category === 'Deadline'));
  assert.notEqual(complete.generated_brief.timeline, 'To be confirmed');
  assert.notEqual(complete.generated_brief.acceptance_criteria, 'To be confirmed');
});

test('scope conflict detector captures both verbatim quotes & question without false positives', () => {
  const conflicting =
    'We need a simple static website with no backend ASAP. Include online payments, user accounts, an admin dashboard, and product search. Low-cost budget please. We will provide everything, but can you also write the copy and design a logo?';
  const conflicts = detectScopeConflicts(conflicting);
  assert.ok(conflicts.length >= 4);

  for (const cf of conflicts) {
    assert.ok(cf.quotes.length >= 2, `Conflict "${cf.title}" must have at least 2 verbatim quotes`);
    for (const q of cf.quotes) {
      assert.ok(conflicting.includes(q), `Conflict quote not verbatim: "${q}"`);
    }
    assert.ok(cf.description.length > 20);
    assert.ok(cf.question.length > 15);
  }

  // Budget & deadline contradictions
  const numericConflicts = detectScopeConflicts(
    'Build a website with budget $2,000 and approved budget $8,500. Deadline March 10, 2027 and launch by April 22, 2027.'
  );
  assert.ok(numericConflicts.some((c) => /budget/i.test(c.title)));
  assert.ok(numericConflicts.some((c) => /deadline/i.test(c.title)));

  // Compatible ordinary requests MUST NOT trigger false conflicts!
  const compatible1 = detectScopeConflicts(
    'Build a simple website with a contact form and an about page. Budget is $1,500 - $2,500.'
  );
  assert.equal(compatible1.length, 0, `Unexpected conflict: ${JSON.stringify(compatible1)}`);

  const compatible2 = detectScopeConflicts(
    'Build a modern responsive restaurant website with a menu page and online booking. I will provide the logo.'
  );
  assert.equal(compatible2.length, 0, `Unexpected conflict: ${JSON.stringify(compatible2)}`);

  const compatible3 = detectScopeConflicts(
    'Build a React and Node.js SaaS web application with user accounts, dashboard, and Stripe payments. Budget $15,000. Target launch date: June 30, 2027.'
  );
  assert.equal(compatible3.length, 0, `Unexpected conflict: ${JSON.stringify(compatible3)}`);
});

test('deliverables checklist in rule-based analysis contains ONLY Deliverable category items', () => {
  const result = analyseWithRules(
    'Build a restaurant website with a menu page, online booking, and contact form. I will provide the logo.'
  );
  assert.ok(result.deliverable_items.length >= 1);
  assert.ok(result.deliverable_items.every((d) => d.category === 'Deliverable'));
  // Online booking is a Feature, not a Deliverable
  assert.ok(!result.deliverable_items.some((d) => /booking/i.test(d.text)));
  assert.ok(result.confirmed.some((c) => c.category === 'Feature' && /booking/i.test(c.requirement)));
});

test('extractJson rejects incorrect or malformed AI responses', () => {
  assert.throws(() => extractJson(''));
  assert.throws(() => extractJson('Just plain text without JSON'));
  assert.throws(() => extractJson('[{"bad": true}]'));
  assert.throws(() => extractJson('{invalid json}'));
  const parsed = extractJson('```json\n{"project_title":"Test"}\n```');
  assert.equal(parsed.project_title, 'Test');
});

test('AI provider failure and timeout redact secrets cleanly', async () => {
  const status = { configured: true, provider: 'gemini', model: 'gemini-2.5-flash', label: 'AI (gemini-2.5-flash)' };
  process.env.GEMINI_API_KEY = 'AIzaFAKEKEY1234567890abcdef';

  try {
    // Non-200 HTTP failure
    await assert.rejects(
      () =>
        analyseWithAI('Build a website', {
          status,
          fetchImpl: async () => ({ ok: false, status: 503 }),
        }),
      /HTTP 503/
    );

    // Timeout via AbortController
    await assert.rejects(
      () =>
        analyseWithAI('Build a website', {
          status,
          timeoutMs: 30,
          fetchImpl: (_url, opts) =>
            new Promise((_resolve, reject) => {
              opts.signal.addEventListener('abort', () => {
                const err = new Error('aborted');
                err.name = 'AbortError';
                reject(err);
              });
            }),
        }),
      /timed out/i
    );

    const leaked = 'Error at https://example.com?key=AIzaFAKEKEY1234567890abcdef and sk-abcdef1234567890';
    const cleaned = redactSecrets(leaked);
    assert.ok(!cleaned.includes('AIzaFAKEKEY'));
    assert.ok(!cleaned.includes('sk-abcdef'));
  } finally {
    delete process.env.GEMINI_API_KEY;
  }
});

test('readiness score is transparent, bounded 0-100, and increases when questions are answered', () => {
  const analysis = analyseWithRules('Build a modern restaurant website quickly with online booking.');
  const initial = computeReadinessScore(analysis);
  assert.ok(initial.score >= 0 && initial.score <= 100);
  assert.match(initial.disclaimer, /NOT a prediction of project success/i);
  assert.equal(initial.breakdown.length, 4);

  // Answering all questions must raise the score strictly higher
  const resolved = computeReadinessScore({
    ...analysis,
    questions: analysis.questions.map((q) => ({ ...q, answered: true })),
  });
  assert.ok(
    resolved.score > initial.score,
    `Expected score to increase after resolving questions (${initial.score} -> ${resolved.score})`
  );
});
