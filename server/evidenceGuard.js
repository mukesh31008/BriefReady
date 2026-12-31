/**
 * BriefReady — EvidenceGuard, Deliverable Validation & Validated Brief Builder
 * -----------------------------------------------------------------------------
 * Core trust layer executed on the backend for BOTH AI and rule-based outputs.
 *
 * Guarantees:
 *   1. Every confirmed & unclear quotation is verified verbatim against `original_request`.
 *   2. Unsupported / hallucinated quotations are NEVER accepted — they are moved
 *      transparently into `needs_review`.
 *   3. `deliverable_items` are generated EXCLUSIVELY from validated confirmed
 *      requirements categorised as `Deliverable`. Unsupported AI-generated
 *      deliverables are moved to `needs_review`.
 *   4. The 11-section `generated_brief` is ALWAYS synthesized on the backend
 *      strictly from validated confirmed requirements — NEVER trusting raw
 *      LLM prose, so AI cannot sneak in unconfirmed deadlines, budgets, features,
 *      or responsibilities.
 */

const VALID_CATEGORIES = new Set([
  'Deliverable',
  'Feature',
  'Responsibility',
  'Constraint',
  'Deadline',
]);

const VALID_PRIORITIES = new Set(['High', 'Medium', 'Low']);

/**
 * Verifies a quote against originalText.
 * Returns the exact verbatim substring (with original casing) or '' if unsupported.
 */
export function verifyVerbatimQuote(originalText, candidateQuote) {
  if (typeof originalText !== 'string' || typeof candidateQuote !== 'string') {
    return '';
  }
  const q = candidateQuote.trim();
  if (!q || q.length < 2) return '';

  // Exact match first
  if (originalText.includes(q)) {
    return q;
  }

  // Case-insensitive match, returning the exact original-case span
  const idx = originalText.toLowerCase().indexOf(q.toLowerCase());
  if (idx !== -1) {
    return originalText.slice(idx, idx + q.length);
  }

  // Normalized whitespace fallback (strictly recovers exact substring in originalText)
  const escaped = q
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\s+/g, '\\s+');
  try {
    const match = originalText.match(new RegExp(escaped, 'i'));
    if (match && originalText.includes(match[0])) {
      return match[0];
    }
  } catch {
    return '';
  }

  return '';
}

function normalizeKey(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Synthesizes the 11-section project brief strictly from validated server data.
 * Raw LLM brief text is NEVER copied here.
 */
export function buildValidatedBrief({
  projectTitle,
  confirmed = [],
  unclear = [],
  missing = [],
  conflicts = [],
  needsReview = [],
  originalText = '',
}) {
  const deliverables = confirmed.filter((c) => c.category === 'Deliverable');
  const features = confirmed.filter((c) => c.category === 'Feature');
  const clientResps = confirmed.filter(
    (c) => c.category === 'Responsibility' && c.owner !== 'Developer'
  );
  const devResps = confirmed.filter(
    (c) => c.category === 'Responsibility' && c.owner === 'Developer'
  );
  const constraints = confirmed.filter((c) => c.category === 'Constraint');
  const deadlines = confirmed.filter((c) => c.category === 'Deadline');

  const isDesign = (c) =>
    c.subtype === 'Design' ||
    c.subtype === 'Audience' ||
    /\b(colou?r|palette|font|brand|audience|style|theme|dark\s+mode|responsive)\b/i.test(c.requirement);
  const isAcceptance = (c) =>
    c.subtype === 'Acceptance' ||
    /\b(acceptance|sign[- ]?off|approval|definition\s+of\s+done|lighthouse|qa|uat)\b/i.test(c.requirement);
  const isTech = (c) =>
    c.subtype === 'Tech' ||
    c.subtype === 'Hosting' ||
    c.subtype === 'PageCount' ||
    c.subtype === 'Budget' ||
    (!isDesign(c) && !isAcceptance(c));

  const designItems = constraints.filter(isDesign);
  const acceptanceItems = constraints.filter(isAcceptance);
  const techItems = constraints.filter(isTech);

  const bulletList = (items, mapFn) =>
    items.length > 0 ? items.map((i) => `• ${mapFn(i)}`).join('\n') : 'To be confirmed';

  const overviewParts = [];
  if (deliverables.length > 0) {
    overviewParts.push(
      `Confirmed deliverables for ${projectTitle}: ${deliverables
        .map((d) => d.requirement.toLowerCase())
        .join(', ')}.`
    );
  } else {
    overviewParts.push(
      `Scope for ${projectTitle} based strictly on validated statements from the original request. Specific deliverables remain to be confirmed.`
    );
  }
  const audience = constraints.find((c) => c.subtype === 'Audience');
  if (audience) {
    overviewParts.push(`Target audience noted: ${audience.requirement}.`);
  }
  const openCount = unclear.length + missing.length + needsReview.length;
  if (openCount > 0) {
    overviewParts.push(
      `Unresolved items (${unclear.length} unclear, ${missing.length} missing${
        needsReview.length > 0 ? `, ${needsReview.length} needs review` : ''
      }) remain marked as "To be confirmed".`
    );
  }

  // Only include explicitly stated goals verified verbatim in originalText
  const goalMatch =
    typeof originalText === 'string'
      ? originalText.match(
          /\b(?:goal is to|aim(?:s|ing)? to|objective is to|so that|in order to|help(?:s)? (?:users|customers))\s+[^.!?\n]{8,120}/i
        )
      : null;
  const objectives =
    goalMatch && originalText.includes(goalMatch[0])
      ? `• ${goalMatch[0].trim()} (verbatim client statement)\n• Additional measurable objectives: To be confirmed`
      : 'To be confirmed';

  const confirmedDeliverablesText = bulletList(
    deliverables,
    (d) => `${d.requirement} (Evidence: "${d.quote}")`
  );
  const confirmedFeaturesText = bulletList(
    features,
    (f) => `${f.requirement} (Evidence: "${f.quote}")`
  );
  const designText = bulletList(
    designItems,
    (d) => `${d.requirement} (Evidence: "${d.quote}")`
  );
  const techText = bulletList(
    techItems,
    (t) => `${t.requirement} (Evidence: "${t.quote}")`
  );
  const clientRespText = bulletList(
    clientResps,
    (r) => `${r.requirement} (Evidence: "${r.quote}")`
  );

  const devRespLines = [];
  devResps.forEach((r) => devRespLines.push(`• ${r.requirement} (Evidence: "${r.quote}")`));
  if (deliverables.length > 0) {
    devRespLines.push(
      `• Deliver confirmed deliverable(s): ${deliverables.map((d) => d.requirement).join(', ')}`
    );
  }
  const devRespText = devRespLines.length > 0 ? devRespLines.join('\n') : 'To be confirmed';

  const timelineText = bulletList(
    deadlines,
    (d) => `${d.requirement} (Evidence: "${d.quote}")`
  );
  const acceptanceText = bulletList(
    acceptanceItems,
    (a) => `${a.requirement} (Evidence: "${a.quote}")`
  );

  const tbcLines = [];
  conflicts.forEach((c) => tbcLines.push(`• [Conflict] ${c.title}: ${c.description}`));
  needsReview.forEach((nr) =>
    tbcLines.push(`• [Needs Review] ${nr.statement} — ${nr.reason}`)
  );
  unclear.forEach((u) => tbcLines.push(`• [Unclear] ${u.statement} — "${u.quote}"`));
  missing.forEach((m) => tbcLines.push(`• [Missing] ${m.field} — ${m.reason}`));
  const tbcText =
    tbcLines.length > 0
      ? tbcLines.join('\n')
      : 'None identified — review with client before sign-off.';

  return {
    overview: overviewParts.join(' '),
    objectives,
    confirmed_deliverables: confirmedDeliverablesText,
    confirmed_features: confirmedFeaturesText,
    design_requirements: designText,
    technical_requirements: techText,
    client_responsibilities: clientRespText,
    developer_responsibilities: devRespText,
    timeline: timelineText,
    acceptance_criteria: acceptanceText,
    items_to_be_confirmed: tbcText,
    // Compatibility summary fields
    requirements: `Deliverables:\n${confirmedDeliverablesText}\n\nFeatures:\n${confirmedFeaturesText}\n\nDesign:\n${designText}\n\nTechnical:\n${techText}`,
    responsibilities: `Client Responsibilities:\n${clientRespText}\n\nDeveloper Responsibilities:\n${devRespText}`,
  };
}

/**
 * Validates all extracted items strictly against `originalText`.
 * Moves unsupported/hallucinated items into `needs_review`.
 * Builds validated `deliverable_items` exclusively from confirmed `Deliverable` items.
 * Synthesizes `generated_brief` strictly from validated confirmed facts.
 */
export function applyEvidenceGuard({
  originalText,
  projectTitle = 'Untitled Project Brief',
  confirmed = [],
  unclear = [],
  missing = [],
  vaguePhrases = [],
  conflicts = [],
  candidateDeliverables = null,
  questions = [],
}) {
  const safeOriginal = String(originalText || '');
  const verifiedConfirmed = [];
  const verifiedUnclear = [];
  const verifiedVague = [];
  const verifiedConflicts = [];
  const needsReview = [];
  let hallucinatedQuotesRejected = 0;

  const pushReview = ({ source_type, statement, attempted_quote, reason, category }) => {
    needsReview.push({
      id: `nr-${needsReview.length + 1}`,
      source_type,
      statement: String(statement || 'Unsupported item').trim(),
      attempted_quote: String(attempted_quote || '').trim(),
      category: category || undefined,
      reason,
    });
  };

  // 1. Verify Confirmed items
  const rawConfirmed = Array.isArray(confirmed) ? confirmed : [];
  const seenConfirmed = new Set();
  for (const item of rawConfirmed) {
    if (!item || typeof item !== 'object') continue;
    const requirement = String(item.requirement || '').trim();
    const rawQuote = String(item.quote || '').trim();
    const category = VALID_CATEGORIES.has(item.category) ? item.category : 'Feature';
    if (!requirement) continue;

    const verifiedQuote = verifyVerbatimQuote(safeOriginal, rawQuote);
    if (!verifiedQuote) {
      hallucinatedQuotesRejected += 1;
      pushReview({
        source_type: 'confirmed',
        statement: requirement,
        attempted_quote: rawQuote,
        category,
        reason: rawQuote
          ? 'Supporting quote could not be verified verbatim against the original request.'
          : 'No supporting quote was provided for this requirement.',
      });
      continue;
    }

    const dedupeKey = `${category}:${normalizeKey(requirement)}`;
    if (seenConfirmed.has(dedupeKey)) continue;
    seenConfirmed.add(dedupeKey);

    verifiedConfirmed.push({
      id: `c-${verifiedConfirmed.length + 1}`,
      requirement,
      quote: verifiedQuote,
      category,
      owner: item.owner || undefined,
      subtype: item.subtype || undefined,
      verified: true,
    });
  }

  // 2. Verify Unclear items
  const rawUnclear = Array.isArray(unclear) ? unclear : [];
  const seenUnclear = new Set();
  for (const item of rawUnclear) {
    if (!item || typeof item !== 'object') continue;
    const statement = String(item.statement || '').trim();
    const rawQuote = String(item.quote || '').trim();
    if (!statement) continue;

    const verifiedQuote = verifyVerbatimQuote(safeOriginal, rawQuote);
    if (!verifiedQuote) {
      hallucinatedQuotesRejected += 1;
      pushReview({
        source_type: 'unclear',
        statement,
        attempted_quote: rawQuote,
        reason: rawQuote
          ? 'Supporting quote for this unclear statement could not be verified verbatim against the original request.'
          : 'No supporting quote was provided for this unclear statement.',
      });
      continue;
    }

    const dedupeKey = `${normalizeKey(statement)}:${normalizeKey(verifiedQuote)}`;
    if (seenUnclear.has(dedupeKey)) continue;
    seenUnclear.add(dedupeKey);

    const priority = VALID_PRIORITIES.has(item.priority) ? item.priority : 'Medium';
    verifiedUnclear.push({
      id: `u-${verifiedUnclear.length + 1}`,
      statement,
      phrase: String(item.phrase || verifiedQuote).trim(),
      quote: verifiedQuote,
      reason: String(item.reason || 'Needs further clarification.').trim(),
      clarify: String(item.clarify || item.reason || '').trim(),
      priority,
      type: item.type === 'scope' ? 'scope' : 'vague',
      verified: true,
    });
  }

  // 3. Verify Vague Phrases
  const rawVague = Array.isArray(vaguePhrases) ? vaguePhrases : [];
  const seenVague = new Set();
  for (const item of rawVague) {
    if (!item || typeof item !== 'object') continue;
    const rawQuote = String(item.quote || '').trim();
    const verifiedQuote = verifyVerbatimQuote(safeOriginal, rawQuote);
    if (!verifiedQuote) {
      hallucinatedQuotesRejected += 1;
      continue;
    }
    const key = normalizeKey(verifiedQuote);
    if (seenVague.has(key)) continue;
    seenVague.add(key);

    verifiedVague.push({
      id: `v-${verifiedVague.length + 1}`,
      phrase: String(item.phrase || verifiedQuote).trim(),
      quote: verifiedQuote,
      context: item.context || undefined,
      reason: String(item.reason || '').trim(),
      clarify: String(item.clarify || '').trim(),
      priority: VALID_PRIORITIES.has(item.priority) ? item.priority : 'Medium',
    });
  }

  // 4. Verify Conflicts (must carry verified conflicting verbatim quotes!)
  const rawConflicts = Array.isArray(conflicts) ? conflicts : [];
  const seenConflicts = new Set();
  for (const cf of rawConflicts) {
    if (!cf || typeof cf !== 'object') continue;
    const title = String(cf.title || '').trim();
    if (!title) continue;
    const candidateQuotes = Array.isArray(cf.quotes) ? cf.quotes : [];
    const checkedQuotes = [
      ...new Set(
        candidateQuotes
          .map((q) => verifyVerbatimQuote(safeOriginal, String(q || '')))
          .filter(Boolean)
      ),
    ];

    if (checkedQuotes.length < 2) {
      if (candidateQuotes.length > 0 && checkedQuotes.length === 0) {
        hallucinatedQuotesRejected += candidateQuotes.length;
      }
      pushReview({
        source_type: 'conflict',
        statement: title,
        attempted_quote: candidateQuotes.join(' | '),
        reason:
          'Reported conflict did not include two verifiable contradictory quotations from the original request.',
      });
      continue;
    }

    const key = normalizeKey(title);
    if (seenConflicts.has(key)) continue;
    seenConflicts.add(key);

    verifiedConflicts.push({
      id: `cf-${verifiedConflicts.length + 1}`,
      title,
      quotes: checkedQuotes,
      description: String(cf.description || '').trim(),
      question:
        String(cf.question || '').trim() ||
        `We noticed a conflict between "${checkedQuotes[0]}" and "${checkedQuotes[1]}" (${title}). Which should take priority?`,
      severity: 'High',
      verified: true,
    });
  }

  // 5. Sanitize Missing items
  const verifiedMissing = (Array.isArray(missing) ? missing : [])
    .filter((m) => m && typeof m === 'object' && String(m.field || '').trim())
    .map((m, idx) => ({
      id: `m-${idx + 1}`,
      field: String(m.field).trim(),
      reason: String(m.reason || 'Not specified in the client request.').trim(),
      priority: VALID_PRIORITIES.has(m.priority) ? m.priority : 'Medium',
      impact: String(m.impact || 'Scope').trim(),
    }));

  // 6. DELIVERABLE VALIDATION:
  //    Deliverables are generated EXCLUSIVELY from validated confirmed requirements
  //    categorised as `Deliverable`. Any extra AI-proposed deliverable not backed
  //    by a verified confirmed Deliverable is moved to `needs_review`.
  const validatedDeliverableConfirmed = verifiedConfirmed.filter(
    (c) => c.category === 'Deliverable'
  );
  const deliverableItems = validatedDeliverableConfirmed.map((c, idx) => ({
    id: `del-${idx + 1}`,
    text: c.requirement,
    checked: false,
    source: 'confirmed',
    category: 'Deliverable',
    quote: c.quote,
    verified: true,
  }));

  if (Array.isArray(candidateDeliverables)) {
    const allowedNorms = validatedDeliverableConfirmed.map((c) => normalizeKey(c.requirement));
    const allowedQuotes = validatedDeliverableConfirmed.map((c) => normalizeKey(c.quote));

    for (const rawDel of candidateDeliverables) {
      const delText = typeof rawDel === 'string' ? rawDel.trim() : String(rawDel?.text || '').trim();
      if (!delText) continue;
      const dNorm = normalizeKey(delText);
      const matchesConfirmedDeliverable =
        allowedNorms.some((a) => a === dNorm || a.includes(dNorm) || dNorm.includes(a)) ||
        allowedQuotes.some((q) => q && (q === dNorm || dNorm.includes(q)));
      if (!matchesConfirmedDeliverable) {
        pushReview({
          source_type: 'deliverable',
          statement: delText,
          attempted_quote: '',
          category: 'Deliverable',
          reason:
            'Proposed checklist deliverable is not backed by a validated confirmed requirement categorised as Deliverable.',
        });
      }
    }
  }

  // 7. Pending confirmation items (kept strictly separate from deliverable_items!)
  const pendingItems = [];
  verifiedConflicts.forEach((cf, idx) => {
    pendingItems.push({
      id: `pend-cf-${idx + 1}`,
      text: `Resolve conflict: ${cf.title}`,
      reason: cf.description,
      type: 'conflict',
    });
  });
  needsReview.forEach((nr, idx) => {
    pendingItems.push({
      id: `pend-nr-${idx + 1}`,
      text: nr.statement,
      reason: nr.reason,
      type: 'needs_review',
    });
  });
  verifiedUnclear
    .filter((u) => u.type === 'scope')
    .forEach((u, idx) => {
      pendingItems.push({
        id: `pend-u-${idx + 1}`,
        text: u.statement,
        reason: u.reason,
        quote: u.quote,
        type: 'unclear',
      });
    });
  verifiedMissing.slice(0, 6).forEach((m, idx) => {
    pendingItems.push({
      id: `pend-m-${idx + 1}`,
      text: m.field,
      reason: m.reason,
      type: 'missing',
    });
  });

  // 8. Ensure every verified conflict produces a High-priority clarification question
  const order = { High: 0, Medium: 1, Low: 2 };
  const sanitizedQuestions = (Array.isArray(questions) ? questions : [])
    .filter((q) => q && typeof q === 'object' && String(q.question || '').trim())
    .map((q) => ({
      question: String(q.question).trim(),
      priority: VALID_PRIORITIES.has(q.priority) ? q.priority : 'Medium',
      topic: String(q.topic || '').trim() || normalizeKey(q.question).slice(0, 48),
      reason: String(q.reason || '').trim(),
      impact: String(q.impact || 'Scope').trim(),
      answered: Boolean(q.answered),
    }));

  for (const cf of verifiedConflicts) {
    const cfTopic = `conflict:${cf.title}`;
    const alreadyPresent = sanitizedQuestions.some(
      (q) => q.topic.toLowerCase() === cfTopic.toLowerCase()
    );
    if (!alreadyPresent) {
      sanitizedQuestions.unshift({
        question: cf.question,
        priority: 'High',
        topic: cfTopic,
        reason: cf.description,
        impact: 'Scope & Cost',
        answered: false,
      });
    }
  }

  const finalQuestions = sanitizedQuestions
    .sort((a, b) => (order[a.priority] ?? 2) - (order[b.priority] ?? 2))
    .map((q, idx) => ({ ...q, id: `q-${idx + 1}`, order: idx + 1 }));

  // 9. Backend Assumption-Free Brief (STRICTLY from validated confirmed requirements!)
  const generatedBrief = buildValidatedBrief({
    projectTitle,
    confirmed: verifiedConfirmed,
    unclear: verifiedUnclear,
    missing: verifiedMissing,
    conflicts: verifiedConflicts,
    needsReview,
    originalText: safeOriginal,
  });

  return {
    confirmed: verifiedConfirmed,
    unclear: verifiedUnclear,
    missing: verifiedMissing,
    vague_phrases: verifiedVague,
    conflicts: verifiedConflicts,
    needs_review: needsReview,
    deliverables: deliverableItems.map((d) => d.text),
    deliverable_items: deliverableItems,
    pending_items: pendingItems,
    questions: finalQuestions,
    generated_brief: generatedBrief,
    evidence_guard: {
      verified_confirmed: verifiedConfirmed.length,
      verified_unclear: verifiedUnclear.length,
      verified_conflicts: verifiedConflicts.length,
      moved_to_review: needsReview.length,
      hallucinated_quotes_rejected: hallucinatedQuotesRejected,
      deliverable_source: 'validated-confirmed-deliverables-only',
      brief_source: 'backend-validated-confirmed-only',
    },
  };
}
