import test from 'node:test';
import assert from 'node:assert/strict';
import { applyEvidenceGuard, verifyVerbatimQuote } from '../server/evidenceGuard.js';
import { sanitizeAIResult } from '../server/aiProvider.js';

const SAMPLE_TEXT =
  'Build a modern website for a restaurant quickly. Include online booking and a menu page. I will provide the logo.';

test('verifyVerbatimQuote accepts exact and case-recovered substrings and rejects fabrications', () => {
  assert.equal(verifyVerbatimQuote(SAMPLE_TEXT, 'menu page'), 'menu page');
  assert.equal(verifyVerbatimQuote(SAMPLE_TEXT, 'MENU PAGE'), 'menu page');
  assert.equal(verifyVerbatimQuote(SAMPLE_TEXT, 'build a   modern website'), 'Build a modern website');
  assert.equal(verifyVerbatimQuote(SAMPLE_TEXT, 'mobile app with dark mode'), '');
  assert.equal(verifyVerbatimQuote(SAMPLE_TEXT, ''), '');
  assert.equal(verifyVerbatimQuote(SAMPLE_TEXT, 'a'), '');
});

test('hallucinated quotations in confirmed & unclear are NEVER accepted and move to needs_review', () => {
  const guarded = applyEvidenceGuard({
    originalText: SAMPLE_TEXT,
    projectTitle: 'Restaurant Website',
    confirmed: [
      { requirement: 'Website', quote: 'website for a restaurant', category: 'Deliverable' },
      { requirement: 'Stripe payment gateway', quote: 'accept credit cards via Stripe', category: 'Feature' },
      { requirement: 'Deadline May 1', quote: '', category: 'Deadline' },
    ],
    unclear: [
      { statement: 'Modern aesthetic', quote: 'modern website', priority: 'High' },
      { statement: 'Invented vague phrase', quote: 'cutting-edge blockchain', priority: 'Low' },
    ],
    missing: [{ field: 'Budget', reason: 'Not specified.', priority: 'High' }],
    conflicts: [
      {
        title: 'Hallucinated conflict',
        quotes: ['free website', 'pay $10,000'],
        description: 'Should never be accepted.',
      },
    ],
  });

  assert.equal(guarded.confirmed.length, 1);
  assert.equal(guarded.confirmed[0].quote, 'website for a restaurant');
  assert.equal(guarded.unclear.length, 1);
  assert.equal(guarded.unclear[0].quote, 'modern website');
  assert.equal(guarded.conflicts.length, 0);

  // 2 hallucinated confirmed + 1 hallucinated unclear + 1 hallucinated conflict = 4 in needs_review
  assert.equal(guarded.needs_review.length, 4);
  assert.ok(guarded.evidence_guard.hallucinated_quotes_rejected >= 3);
  assert.ok(guarded.needs_review.some((n) => n.statement === 'Stripe payment gateway'));
  assert.ok(guarded.needs_review.some((n) => n.statement === 'Deadline May 1'));
  assert.ok(guarded.needs_review.some((n) => n.statement === 'Invented vague phrase'));
  assert.ok(guarded.needs_review.some((n) => n.statement === 'Hallucinated conflict'));
});

test('deliverable consistency: checklist generated EXCLUSIVELY from validated confirmed Deliverable items', () => {
  const guarded = applyEvidenceGuard({
    originalText: SAMPLE_TEXT,
    projectTitle: 'Restaurant Website',
    confirmed: [
      { requirement: 'Website', quote: 'website for a restaurant', category: 'Deliverable' },
      { requirement: 'Menu page', quote: 'menu page', category: 'Deliverable' },
      { requirement: 'Online booking', quote: 'online booking', category: 'Feature' },
      { requirement: 'Client provides logo', quote: 'I will provide the logo', category: 'Responsibility', owner: 'Client' },
    ],
    candidateDeliverables: [
      'Website',
      'Menu page',
      'Online booking', // Feature, NOT Deliverable — must be rejected from checklist!
      'Native iOS app', // Hallucinated — must be moved to needs_review!
    ],
  });

  assert.deepEqual(
    guarded.deliverable_items.map((d) => d.text),
    ['Website', 'Menu page']
  );
  assert.ok(guarded.deliverable_items.every((d) => d.category === 'Deliverable' && d.verified === true));
  assert.ok(guarded.needs_review.some((n) => n.source_type === 'deliverable' && n.statement === 'Native iOS app'));
  assert.ok(guarded.needs_review.some((n) => n.source_type === 'deliverable' && n.statement === 'Online booking'));
});

test('assumption-free brief generation ignores raw AI brief text and keeps unconfirmed fields To be confirmed', () => {
  const aiPayload = {
    project_title: 'Restaurant Website',
    confirmed: [
      { requirement: 'Website', quote: 'website for a restaurant', category: 'Deliverable' },
      { requirement: 'Menu page', quote: 'menu page', category: 'Deliverable' },
    ],
    unclear: [{ statement: 'Vague timeline', quote: 'quickly', reason: 'No date.' }],
    missing: [
      { field: 'Budget', reason: 'No budget stated.', priority: 'High' },
      { field: 'Project deadline', reason: 'No date stated.', priority: 'High' },
    ],
    deliverables: ['Website', 'Menu page'],
    // Malicious/hallucinated LLM brief text that must be COMPLETELY IGNORED:
    generated_brief: {
      overview: 'Budget is $99,000 and launch is May 1, 2027 with AI chatbot.',
      timeline: 'Launch May 1, 2027',
      technical_requirements: 'Built with Kubernetes and GraphQL',
      acceptance_criteria: '99.99% uptime SLA',
      client_responsibilities: 'Client pays $50,000 deposit',
    },
  };

  const result = sanitizeAIResult(aiPayload, SAMPLE_TEXT, {
    configured: true,
    provider: 'gemini',
    model: 'gemini-2.5-flash',
    label: 'AI (gemini-2.5-flash)',
  });

  assert.equal(result.evidence_guard.brief_source, 'backend-validated-confirmed-only');
  assert.equal(result.generated_brief.timeline, 'To be confirmed');
  assert.equal(result.generated_brief.technical_requirements, 'To be confirmed');
  assert.equal(result.generated_brief.acceptance_criteria, 'To be confirmed');
  assert.equal(result.generated_brief.client_responsibilities, 'To be confirmed');
  assert.ok(!result.generated_brief.overview.includes('$99,000'));
  assert.ok(!result.generated_brief.overview.includes('May 1'));
  assert.ok(!result.generated_brief.overview.includes('chatbot'));
});
