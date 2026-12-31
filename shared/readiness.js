/**
 * BriefReady — Transparent Brief Readiness Score (Shared Isomorphic Module)
 * -------------------------------------------------------------------------
 * Used identically on BOTH the backend API and the React frontend so the
 * readiness indicator recalculates live whenever a user resolves questions.
 *
 * IMPORTANT: This is a transparent documentation-completeness indicator,
 * NOT a prediction of project success.
 */

export const READINESS_WEIGHTS = {
  confirmedScopeMax: 35,
  missingDecisionsMax: 35,
  openQuestionsMax: 30,
  missingDeduction: { High: 8, Medium: 5, Low: 2 },
  questionDeduction: { High: 6, Medium: 2.5, Low: 1 },
  conflictPenalty: 5,
  needsReviewPenalty: 2,
  maxPenalty: 15,
};

function round1(n) {
  return Math.round(n * 10) / 10;
}

function getBand(score) {
  if (score >= 90) {
    return {
      level: 'ready',
      label: 'Ready to Scope',
      color: 'emerald',
      summary: 'Key scope decisions are documented and high-priority questions are resolved.',
    };
  }
  if (score >= 70) {
    return {
      level: 'nearly-ready',
      label: 'Nearly Ready',
      color: 'brand',
      summary: 'Most core facts are clear; resolve remaining questions before signing off.',
    };
  }
  if (score >= 40) {
    return {
      level: 'needs-clarification',
      label: 'Needs Clarification',
      color: 'amber',
      summary: 'Important scope, timeline, or responsibility gaps remain unresolved.',
    };
  }
  return {
    level: 'not-ready',
    label: 'Major Gaps',
    color: 'orange',
    summary: 'Too many critical requirements are unclear or missing to quote reliably.',
  };
}

/**
 * Matches a question to a missing field or conflict topic so resolving a question
 * transparently credits back its corresponding readiness deduction.
 */
function isMissingItemResolved(missingItem, questions) {
  const fieldLower = String(missingItem?.field || '').toLowerCase();
  if (!fieldLower) return false;
  return questions.some((q) => {
    if (!q.answered) return false;
    const topicLower = String(q.topic || '').toLowerCase();
    return topicLower === `missing:${fieldLower}` || topicLower.includes(fieldLower);
  });
}

function isConflictResolved(conflict, questions) {
  const titleLower = String(conflict?.title || '').toLowerCase();
  if (!titleLower) return false;
  return questions.some((q) => {
    if (!q.answered) return false;
    const topicLower = String(q.topic || '').toLowerCase();
    return topicLower === `conflict:${titleLower}` || topicLower.includes(titleLower);
  });
}

export function computeReadinessScore(analysis = {}) {
  const confirmed = Array.isArray(analysis.confirmed) ? analysis.confirmed : [];
  const missing = Array.isArray(analysis.missing) ? analysis.missing : [];
  const conflicts = Array.isArray(analysis.conflicts) ? analysis.conflicts : [];
  const needsReview = Array.isArray(analysis.needs_review) ? analysis.needs_review : [];
  const questions = Array.isArray(analysis.questions) ? analysis.questions : [];

  // 1. Confirmed Scope Coverage (0–35 pts)
  const hasDeliverable = confirmed.some((c) => c.category === 'Deliverable');
  const hasFeatureOrConstraint = confirmed.some(
    (c) => c.category === 'Feature' || c.category === 'Constraint'
  );
  const hasResponsibility = confirmed.some((c) => c.category === 'Responsibility');
  const hasDeadline = confirmed.some((c) => c.category === 'Deadline');
  const hasBudget = confirmed.some(
    (c) => c.category === 'Constraint' && /budget|cost|\$|€|£|₹|usd|eur|gbp|inr/i.test(`${c.subtype || ''} ${c.requirement || ''}`)
  );

  let confirmedScore = 0;
  if (hasDeliverable) confirmedScore += 10;
  if (hasFeatureOrConstraint) confirmedScore += 8;
  if (hasResponsibility) confirmedScore += 7;
  if (hasDeadline) confirmedScore += 5;
  if (hasBudget) confirmedScore += 5;
  confirmedScore = Math.min(READINESS_WEIGHTS.confirmedScopeMax, confirmedScore);

  // 2. Missing Decisions Score (0–35 pts)
  const unresolvedMissing = missing.filter((m) => !isMissingItemResolved(m, questions));
  const resolvedMissingCount = missing.length - unresolvedMissing.length;
  let missingDeductionTotal = 0;
  for (const m of unresolvedMissing) {
    const p = m.priority || 'Medium';
    missingDeductionTotal += READINESS_WEIGHTS.missingDeduction[p] ?? 5;
  }
  const missingScore = Math.max(
    0,
    READINESS_WEIGHTS.missingDecisionsMax - missingDeductionTotal
  );

  // 3. Open Questions Score (0–30 pts)
  const openQuestions = questions.filter((q) => !q.answered);
  const answeredQuestionsCount = questions.length - openQuestions.length;
  const openHighQuestions = openQuestions.filter((q) => q.priority === 'High').length;
  const openMediumQuestions = openQuestions.filter((q) => q.priority === 'Medium').length;
  const openLowQuestions = openQuestions.filter((q) => q.priority === 'Low').length;

  let questionDeductionTotal = 0;
  for (const q of openQuestions) {
    const p = q.priority || 'Medium';
    questionDeductionTotal += READINESS_WEIGHTS.questionDeduction[p] ?? 2.5;
  }
  const questionsScore = Math.max(
    0,
    READINESS_WEIGHTS.openQuestionsMax - questionDeductionTotal
  );

  // 4. Risk Penalty (unresolved conflicts + unverified Needs Review items, capped at -15)
  const unresolvedConflicts = conflicts.filter((cf) => !isConflictResolved(cf, questions));
  const rawPenalty =
    unresolvedConflicts.length * READINESS_WEIGHTS.conflictPenalty +
    needsReview.length * READINESS_WEIGHTS.needsReviewPenalty;
  const penalty = Math.min(READINESS_WEIGHTS.maxPenalty, rawPenalty);

  const totalScore = Math.max(
    0,
    Math.min(100, Math.round(confirmedScore + missingScore + questionsScore - penalty))
  );
  const band = getBand(totalScore);

  return {
    score: totalScore,
    max_score: 100,
    level: band.level,
    label: band.label,
    color: band.color,
    summary: band.summary,
    disclaimer:
      'Brief Readiness Score measures documentation completeness only. It is NOT a prediction of project success.',
    formula:
      'Confirmed Scope (35) + Missing Decisions (35) + Open Questions (30) − Conflict/Review Penalties (max 15)',
    breakdown: [
      {
        id: 'confirmed',
        label: 'Confirmed Scope Coverage',
        score: round1(confirmedScore),
        max: READINESS_WEIGHTS.confirmedScopeMax,
        detail: `${[
          hasDeliverable ? 'Deliverable' : null,
          hasFeatureOrConstraint ? 'Feature/Constraint' : null,
          hasResponsibility ? 'Responsibility' : null,
          hasDeadline ? 'Deadline' : null,
          hasBudget ? 'Budget' : null,
        ]
          .filter(Boolean)
          .join(', ') || 'None confirmed yet'} (${confirmed.length} confirmed item${confirmed.length === 1 ? '' : 's'}).`,
      },
      {
        id: 'missing',
        label: 'Missing Decisions Resolved',
        score: round1(missingScore),
        max: READINESS_WEIGHTS.missingDecisionsMax,
        detail:
          missing.length === 0
            ? 'No obvious missing decisions detected.'
            : `${unresolvedMissing.length} unresolved (${resolvedMissingCount} addressed via questions).`,
      },
      {
        id: 'questions',
        label: 'Clarification Questions Answered',
        score: round1(questionsScore),
        max: READINESS_WEIGHTS.openQuestionsMax,
        detail:
          questions.length === 0
            ? 'No open clarification questions.'
            : `${answeredQuestionsCount}/${questions.length} answered (${openHighQuestions} High, ${openMediumQuestions} Medium, ${openLowQuestions} Low open).`,
      },
      {
        id: 'penalties',
        label: 'Conflict & Review Penalty',
        score: -round1(penalty),
        max: 0,
        detail: `${unresolvedConflicts.length} open conflict${unresolvedConflicts.length === 1 ? '' : 's'} (−${READINESS_WEIGHTS.conflictPenalty} ea), ${needsReview.length} Needs Review item${needsReview.length === 1 ? '' : 's'} (−${READINESS_WEIGHTS.needsReviewPenalty} ea), capped at −${READINESS_WEIGHTS.maxPenalty}.`,
      },
    ],
    stats: {
      confirmed_count: confirmed.length,
      open_high_questions: openHighQuestions,
      unresolved_missing: unresolvedMissing.length,
      unresolved_conflicts: unresolvedConflicts.length,
      needs_review_count: needsReview.length,
      answered_questions: answeredQuestionsCount,
      total_questions: questions.length,
    },
  };
}
