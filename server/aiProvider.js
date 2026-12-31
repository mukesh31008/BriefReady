/**
 * Optional Live LLM Provider (Gemini or OpenAI) with EvidenceGuard & Timeouts
 * ----------------------------------------------------------------------------
 * Runs strictly on the Node.js server — API keys are NEVER exposed to clients.
 * Security & trust guarantees:
 *   1. Enforces AbortController request timeout (`AI_TIMEOUT_MS`, default 15s).
 *   2. Never leaks API keys or raw upstream error payloads.
 *   3. Passes ALL AI outputs through `applyEvidenceGuard()` so hallucinated
 *      quotes & unsupported deliverables are moved to `needs_review`.
 *   4. Completely ignores raw AI `generated_brief` text and synthesizes the
 *      11-section brief on the backend from validated confirmed facts only.
 */

import { applyEvidenceGuard } from './evidenceGuard.js';
import { detectScopeConflicts } from './conflictDetector.js';
import { computeReadinessScore } from '../shared/readiness.js';

const DEFAULT_TIMEOUT_MS = 15000;

export function getAIStatus() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
    return {
      configured: true,
      provider: 'gemini',
      model,
      label: `AI (${model})`,
    };
  }
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) {
    const model = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
    return {
      configured: true,
      provider: 'openai',
      model,
      label: `AI (${model})`,
    };
  }
  return {
    configured: false,
    provider: 'rule-based',
    model: null,
    label: 'Rule-Based Analyser',
  };
}

export function redactSecrets(input) {
  return String(input || '')
    .replace(/AIza[0-9A-Za-z\-_]{10,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/sk-[0-9A-Za-z\-_]{10,}/g, '[REDACTED_API_KEY]')
    .replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED]');
}

function getTimeoutMs() {
  const parsed = Number(process.env.AI_TIMEOUT_MS);
  if (Number.isFinite(parsed) && parsed >= 1000 && parsed <= 60000) {
    return parsed;
  }
  return DEFAULT_TIMEOUT_MS;
}

const SYSTEM_PROMPT = `You are BriefReady, a rigorous, responsible project brief analyst for freelancers and agencies.

CORE RULES (NON-NEGOTIABLE):
1. NEVER invent, assume, or hallucinate requirements, deadlines, budgets, page counts, technologies, or features.
2. Every item in "confirmed", "unclear", and "vague_phrases" MUST include an EXACT verbatim "quote" copied character-for-character from the user's request.
3. For "conflicts", include BOTH conflicting exact verbatim quotes in "quotes": [quote1, quote2], explain why they conflict in "description", and include a targeted "question".
4. Do NOT flag ordinary compatible requirements as conflicts (e.g., responsive website with menu page and online booking is NOT a conflict).
5. Clearly separate:
   - "confirmed": explicitly stated facts/deliverables/features/responsibilities/constraints/deadlines.
   - "unclear": ambiguous terms (modern, simple, user-friendly, professional, attractive, fast, quickly, ASAP, easy to use, fully functional, high quality) or underspecified features.
   - "missing": important project details NOT mentioned in the request.
6. Put ONLY confirmed Deliverable items in "deliverables" (never features or assumptions).
7. Prioritise "questions" as "High", "Medium", or "Low". Do NOT ask questions already answered in the request.

Return ONLY valid JSON matching this exact structure:
{
  "project_title": "short honest title",
  "confirmed": [
    { "requirement": "...", "quote": "exact verbatim substring", "category": "Deliverable|Feature|Responsibility|Constraint|Deadline", "owner": "Client|Developer|optional", "subtype": "Design|Tech|Hosting|PageCount|Budget|Audience|Acceptance|optional" }
  ],
  "unclear": [
    { "statement": "...", "phrase": "short vague term", "quote": "exact verbatim substring", "reason": "why clarification is needed", "clarify": "what to clarify", "priority": "High|Medium|Low", "type": "vague|scope" }
  ],
  "missing": [
    { "field": "...", "reason": "...", "priority": "High|Medium|Low", "impact": "..." }
  ],
  "vague_phrases": [
    { "phrase": "...", "quote": "exact verbatim substring", "reason": "...", "clarify": "...", "priority": "High|Medium|Low" }
  ],
  "conflicts": [
    { "title": "...", "description": "...", "quotes": ["quote 1", "quote 2"], "question": "..." }
  ],
  "deliverables": ["exact name of confirmed Deliverable requirement"],
  "questions": [
    { "question": "...", "priority": "High|Medium|Low", "topic": "...", "reason": "...", "impact": "..." }
  ]
}`;

export function extractJson(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new Error('Model returned an empty response.');
  }
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  // If the entire payload parses directly as JSON, enforce object shape (reject arrays/primitives)
  if (cleaned.startsWith('[') || cleaned.startsWith('{')) {
    const direct = JSON.parse(cleaned);
    if (!direct || typeof direct !== 'object' || Array.isArray(direct)) {
      throw new Error('Model response JSON must be an object.');
    }
    return direct;
  }

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Model response did not contain valid JSON.');
  }
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Model response JSON must be an object.');
  }
  return parsed;
}

/**
 * Sanitizes, EvidenceGuards, conflict-checks, brief-builds, and readiness-scores
 * ANY raw AI JSON payload. Raw AI `generated_brief` text is intentionally ignored.
 */
export function sanitizeAIResult(parsed, originalText, status = getAIStatus()) {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid AI payload structure.');
  }

  const projectTitle =
    typeof parsed.project_title === 'string' && parsed.project_title.trim()
      ? parsed.project_title.trim().slice(0, 120)
      : 'Project Brief';

  // Combine AI-reported conflicts with deterministic detector (deduplicated & quote-verified in EvidenceGuard)
  const aiConflicts = Array.isArray(parsed.conflicts) ? parsed.conflicts : [];
  const deterministicConflicts = detectScopeConflicts(originalText);
  const mergedConflicts = [...aiConflicts, ...deterministicConflicts];

  const guarded = applyEvidenceGuard({
    originalText,
    projectTitle,
    confirmed: Array.isArray(parsed.confirmed) ? parsed.confirmed : [],
    unclear: Array.isArray(parsed.unclear) ? parsed.unclear : [],
    missing: Array.isArray(parsed.missing) ? parsed.missing : [],
    vaguePhrases: Array.isArray(parsed.vague_phrases) ? parsed.vague_phrases : [],
    conflicts: mergedConflicts,
    candidateDeliverables: Array.isArray(parsed.deliverables) ? parsed.deliverables : [],
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
  });

  const readiness = computeReadinessScore({
    confirmed: guarded.confirmed,
    unclear: guarded.unclear,
    missing: guarded.missing,
    conflicts: guarded.conflicts,
    needs_review: guarded.needs_review,
    questions: guarded.questions,
  });

  return {
    schema_version: '2.0',
    project_title: projectTitle,
    original_request: originalText,
    confirmed: guarded.confirmed,
    unclear: guarded.unclear,
    missing: guarded.missing,
    vague_phrases: guarded.vague_phrases,
    conflicts: guarded.conflicts,
    needs_review: guarded.needs_review,
    deliverables: guarded.deliverables,
    deliverable_items: guarded.deliverable_items,
    pending_items: guarded.pending_items,
    questions: guarded.questions,
    generated_brief: guarded.generated_brief,
    evidence_guard: guarded.evidence_guard,
    readiness,
    analysis_engine: 'ai',
    engine_label: status.label,
    engine_detail: `Analysed via ${String(status.provider || 'AI').toUpperCase()} (${
      status.model || 'configured model'
    }). Verified by EvidenceGuard — ${guarded.evidence_guard.moved_to_review} unsupported item(s) moved to Needs Review, and the project brief was built on the backend from validated confirmed facts only.`,
    disclaimer:
      'AI-generated analysis should always be reviewed by you before sending to a client. Never treat unconfirmed items as commitments.',
    analysed_at: new Date().toISOString(),
  };
}

async function fetchWithTimeout(url, options, timeoutMs, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new Error(`AI provider request timed out after ${Math.round(timeoutMs / 1000)}s.`);
    }
    throw new Error(redactSecrets(err?.message || 'AI provider network failure.'));
  } finally {
    clearTimeout(timer);
  }
}

export async function callLLM(userPrompt, status, { fetchImpl = fetch, timeoutMs = getTimeoutMs() } = {}) {
  if (status.provider === 'gemini') {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) throw new Error('Gemini API key missing.');

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      status.model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      },
      timeoutMs,
      fetchImpl
    );

    if (!res.ok) {
      throw new Error(`Gemini API returned HTTP ${res.status}.`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('Gemini returned an unexpected response payload.');
    }
    return text;
  }

  if (status.provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey) throw new Error('OpenAI API key missing.');

    const res = await fetchWithTimeout(
      'https://api.openai.com/v1/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: status.model,
          temperature: 0.1,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPrompt },
          ],
        }),
      },
      timeoutMs,
      fetchImpl
    );

    if (!res.ok) {
      throw new Error(`OpenAI API returned HTTP ${res.status}.`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string' || !text.trim()) {
      throw new Error('OpenAI returned an unexpected response payload.');
    }
    return text;
  }

  throw new Error('No AI provider configured.');
}

export async function analyseWithAI(rawText, options = {}) {
  const status = options.status || getAIStatus();
  if (!status.configured) {
    throw new Error('AI API is not configured.');
  }
  const userPrompt = `Analyse the following client project request strictly according to your rules. Return JSON only.\n\nPROJECT REQUEST:\n"""\n${rawText}\n"""`;
  const outputText = await callLLM(userPrompt, status, options);
  const parsed = extractJson(outputText);
  return sanitizeAIResult(parsed, rawText, status);
}

export async function regenerateQuestionsWithAI(
  { originalRequest, confirmed = [], unclear = [], missing = [], conflicts = [] },
  options = {}
) {
  const status = options.status || getAIStatus();
  if (!status.configured) {
    throw new Error('AI API is not configured.');
  }
  const prompt = `Given this project request and analysis, write a fresh, concise, client-ready set of prioritised clarification questions. Do NOT ask anything already confirmed. Return JSON: {"questions": [{"question": "...", "priority": "High|Medium|Low", "topic": "...", "reason": "...", "impact": "..."}]}.

Original Request:
"""
${originalRequest}
"""
Confirmed (do NOT ask about these): ${JSON.stringify(confirmed.map((c) => c.requirement))}
Unclear: ${JSON.stringify(unclear.map((u) => ({ statement: u.statement, quote: u.quote })))}
Missing: ${JSON.stringify(missing.map((m) => ({ field: m.field, reason: m.reason })))}
Conflicts: ${JSON.stringify(conflicts.map((c) => ({ title: c.title, description: c.description })))}`;

  const outputText = await callLLM(prompt, status, options);
  const parsed = extractJson(outputText);
  const order = { High: 0, Medium: 1, Low: 2 };
  const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
    .filter((q) => q && typeof q === 'object' && String(q.question || '').trim())
    .map((q) => ({
      question: String(q.question).trim(),
      priority: ['High', 'Medium', 'Low'].includes(q.priority) ? q.priority : 'Medium',
      topic: String(q.topic || '').trim() || 'clarification',
      reason: String(q.reason || '').trim(),
      impact: String(q.impact || 'Scope').trim(),
      answered: false,
    }))
    .sort((a, b) => (order[a.priority] ?? 2) - (order[b.priority] ?? 2))
    .map((q, idx) => ({ ...q, id: `q-${idx + 1}`, order: idx + 1 }));

  if (questions.length === 0) {
    throw new Error('Model returned no valid clarification questions.');
  }
  return questions;
}
