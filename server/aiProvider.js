/**
 * Optional Live LLM Provider (Gemini or OpenAI)
 * ----------------------------------------------
 * Runs strictly on the Node.js server — API keys are NEVER exposed to the client.
 * Enforces strict JSON output AND verifies every returned evidence quote
 * actually exists verbatim in the original request.
 */

export function getAIStatus() {
  if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()) {
    return {
      configured: true,
      provider: 'gemini',
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      label: `AI (${process.env.GEMINI_MODEL || 'gemini-2.5-flash'})`,
    };
  }
  if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) {
    return {
      configured: true,
      provider: 'openai',
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      label: `AI (${process.env.OPENAI_MODEL || 'gpt-4o-mini'})`,
    };
  }
  return {
    configured: false,
    provider: 'rule-based',
    model: null,
    label: 'Rule-Based Analyser',
  };
}

const SYSTEM_PROMPT = `You are BriefReady, a rigorous, responsible project brief analyst for freelancers and agencies.

CORE RULES (NON-NEGOTIABLE):
1. NEVER invent, assume, or hallucinate requirements, deadlines, budgets, page counts, technologies, or features.
2. Every item in "confirmed" and "unclear" MUST include an EXACT verbatim "quote" copied character-for-character from the user's request.
3. Clearly separate:
   - "confirmed": explicitly stated facts/deliverables/features/responsibilities/constraints/deadlines.
   - "unclear": ambiguous terms (e.g. modern, simple, user-friendly, professional, attractive, fast, quickly, ASAP, easy to use, fully functional, high quality) or underspecified features (e.g. online booking without payment/email details).
   - "missing": important project details NOT mentioned in the request (e.g. page count, target audience, content/copywriting, imagery/brand assets, mobile responsiveness, hosting, budget, deadline, technical constraints, acceptance criteria).
4. Generate "generated_brief" strictly from confirmed items. Unspecified sections MUST literally say "To be confirmed".
5. Detect any conflicting statements in "conflicts".
6. Prioritise "questions" as "High", "Medium", or "Low" based on impact on scope, cost, timeline, and delivery. Do NOT ask questions already answered in the request.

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
    { "title": "...", "description": "...", "quotes": ["exact verbatim substring"] }
  ],
  "deliverables": ["confirmed deliverable 1"],
  "pending_items": [
    { "text": "...", "reason": "...", "type": "unclear|missing" }
  ],
  "questions": [
    { "question": "...", "priority": "High|Medium|Low", "topic": "...", "reason": "...", "impact": "..." }
  ],
  "generated_brief": {
    "overview": "...",
    "objectives": "...",
    "confirmed_deliverables": "...",
    "confirmed_features": "...",
    "design_requirements": "...",
    "technical_requirements": "...",
    "client_responsibilities": "...",
    "developer_responsibilities": "...",
    "timeline": "...",
    "acceptance_criteria": "...",
    "items_to_be_confirmed": "..."
  }
}`;

function extractJson(raw) {
  const cleaned = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Model response did not contain valid JSON.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

function verifyVerbatim(originalText, quote) {
  if (!quote || typeof quote !== 'string') return '';
  if (originalText.includes(quote)) return quote;
  const idx = originalText.toLowerCase().indexOf(quote.toLowerCase());
  if (idx !== -1) return originalText.slice(idx, idx + quote.length);
  return '';
}

function sanitizeAIResult(parsed, originalText, status) {
  const confirmed = (Array.isArray(parsed.confirmed) ? parsed.confirmed : [])
    .map((c, idx) => ({
      id: `c-${idx + 1}`,
      requirement: String(c.requirement || '').trim(),
      quote: verifyVerbatim(originalText, String(c.quote || '').trim()),
      category: ['Deliverable', 'Feature', 'Responsibility', 'Constraint', 'Deadline'].includes(c.category)
        ? c.category
        : 'Feature',
      owner: c.owner || undefined,
      subtype: c.subtype || undefined,
    }))
    .filter((c) => c.requirement && c.quote);

  const unclear = (Array.isArray(parsed.unclear) ? parsed.unclear : [])
    .map((u, idx) => ({
      id: `u-${idx + 1}`,
      statement: String(u.statement || '').trim(),
      phrase: String(u.phrase || u.quote || '').trim(),
      quote: verifyVerbatim(originalText, String(u.quote || '').trim()),
      reason: String(u.reason || '').trim(),
      clarify: String(u.clarify || u.reason || '').trim(),
      priority: ['High', 'Medium', 'Low'].includes(u.priority) ? u.priority : 'Medium',
      type: u.type === 'scope' ? 'scope' : 'vague',
    }))
    .filter((u) => u.statement && u.quote);

  const vaguePhrases = (Array.isArray(parsed.vague_phrases) ? parsed.vague_phrases : [])
    .map((v, idx) => ({
      id: `v-${idx + 1}`,
      phrase: String(v.phrase || v.quote || '').trim(),
      quote: verifyVerbatim(originalText, String(v.quote || '').trim()),
      reason: String(v.reason || '').trim(),
      clarify: String(v.clarify || '').trim(),
      priority: ['High', 'Medium', 'Low'].includes(v.priority) ? v.priority : 'Medium',
    }))
    .filter((v) => v.quote);

  const missing = (Array.isArray(parsed.missing) ? parsed.missing : [])
    .map((m, idx) => ({
      id: `m-${idx + 1}`,
      field: String(m.field || '').trim(),
      reason: String(m.reason || '').trim(),
      priority: ['High', 'Medium', 'Low'].includes(m.priority) ? m.priority : 'Medium',
      impact: String(m.impact || 'Scope').trim(),
    }))
    .filter((m) => m.field);

  const conflicts = (Array.isArray(parsed.conflicts) ? parsed.conflicts : [])
    .map((cf, idx) => ({
      id: `cf-${idx + 1}`,
      title: String(cf.title || '').trim(),
      description: String(cf.description || '').trim(),
      quotes: (Array.isArray(cf.quotes) ? cf.quotes : [])
        .map((q) => verifyVerbatim(originalText, String(q || '').trim()))
        .filter(Boolean),
    }))
    .filter((cf) => cf.title);

  const deliverableItems = (Array.isArray(parsed.deliverables) ? parsed.deliverables : [])
    .map((d, idx) => ({
      id: `del-${idx + 1}`,
      text: typeof d === 'string' ? d.trim() : String(d?.text || '').trim(),
      checked: false,
      source: 'confirmed',
    }))
    .filter((d) => d.text);

  const pendingItems = (Array.isArray(parsed.pending_items) ? parsed.pending_items : [])
    .map((p, idx) => ({
      id: `pend-${idx + 1}`,
      text: String(p.text || '').trim(),
      reason: String(p.reason || '').trim(),
      type: p.type === 'unclear' ? 'unclear' : 'missing',
    }))
    .filter((p) => p.text);

  const order = { High: 0, Medium: 1, Low: 2 };
  const questions = (Array.isArray(parsed.questions) ? parsed.questions : [])
    .map((q, idx) => ({
      id: `q-${idx + 1}`,
      question: String(q.question || '').trim(),
      priority: ['High', 'Medium', 'Low'].includes(q.priority) ? q.priority : 'Medium',
      topic: String(q.topic || `topic-${idx + 1}`),
      reason: String(q.reason || '').trim(),
      impact: String(q.impact || 'Scope').trim(),
      answered: false,
    }))
    .filter((q) => q.question)
    .sort((a, b) => (order[a.priority] ?? 2) - (order[b.priority] ?? 2))
    .map((q, idx) => ({ ...q, order: idx + 1 }));

  const gb = parsed.generated_brief || {};
  const generatedBrief = {
    overview: String(gb.overview || 'To be confirmed'),
    objectives: String(gb.objectives || 'To be confirmed'),
    confirmed_deliverables: String(gb.confirmed_deliverables || 'To be confirmed'),
    confirmed_features: String(gb.confirmed_features || 'To be confirmed'),
    design_requirements: String(gb.design_requirements || 'To be confirmed'),
    technical_requirements: String(gb.technical_requirements || 'To be confirmed'),
    client_responsibilities: String(gb.client_responsibilities || 'To be confirmed'),
    developer_responsibilities: String(gb.developer_responsibilities || 'To be confirmed'),
    timeline: String(gb.timeline || 'To be confirmed'),
    acceptance_criteria: String(gb.acceptance_criteria || 'To be confirmed'),
    items_to_be_confirmed: String(gb.items_to_be_confirmed || 'To be confirmed'),
    requirements: `${gb.confirmed_deliverables || 'To be confirmed'}\n\n${gb.confirmed_features || 'To be confirmed'}`,
    responsibilities: `Client:\n${gb.client_responsibilities || 'To be confirmed'}\n\nDeveloper:\n${gb.developer_responsibilities || 'To be confirmed'}`,
  };

  return {
    project_title: String(parsed.project_title || 'Project Brief').trim(),
    original_request: originalText,
    confirmed,
    unclear,
    missing,
    vague_phrases: vaguePhrases,
    conflicts,
    deliverables: deliverableItems.map((d) => d.text),
    deliverable_items: deliverableItems,
    pending_items: pendingItems,
    questions,
    generated_brief: generatedBrief,
    _question_context: { unclear, missing, conflicts },
    analysis_engine: 'ai',
    engine_label: status.label,
    engine_detail: `Analysed via ${status.provider.toUpperCase()} (${status.model}) with server-side verbatim evidence quote verification. Please review before sharing with your client.`,
    disclaimer:
      'AI-generated analysis should always be reviewed by you before sending to a client. Never treat unconfirmed items as commitments.',
    analysed_at: new Date().toISOString(),
  };
}

async function callLLM(userPrompt, status) {
  if (status.provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      status.model
    )}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY.trim())}`;

    const res = await fetch(url, {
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
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  }

  if (status.provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY.trim()}`,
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
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`OpenAI API error (${res.status}): ${errText.slice(0, 200)}`);
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || '';
  }

  throw new Error('No AI provider configured.');
}

export async function analyseWithAI(rawText) {
  const status = getAIStatus();
  if (!status.configured) {
    throw new Error('AI API is not configured.');
  }
  const userPrompt = `Analyse the following client project request strictly according to your rules. Return JSON only.\n\nPROJECT REQUEST:\n"""\n${rawText}\n"""`;
  const outputText = await callLLM(userPrompt, status);
  const parsed = extractJson(outputText);
  return sanitizeAIResult(parsed, rawText, status);
}

export async function regenerateQuestionsWithAI({ originalRequest, confirmed, unclear, missing, conflicts }) {
  const status = getAIStatus();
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

  const outputText = await callLLM(prompt, status);
  const parsed = extractJson(outputText);
  const order = { High: 0, Medium: 1, Low: 2 };
  return (Array.isArray(parsed.questions) ? parsed.questions : [])
    .map((q, idx) => ({
      id: `q-${idx + 1}`,
      question: String(q.question || '').trim(),
      priority: ['High', 'Medium', 'Low'].includes(q.priority) ? q.priority : 'Medium',
      topic: String(q.topic || `topic-${idx + 1}`),
      reason: String(q.reason || '').trim(),
      impact: String(q.impact || 'Scope').trim(),
      answered: false,
    }))
    .filter((q) => q.question)
    .sort((a, b) => (order[a.priority] ?? 2) - (order[b.priority] ?? 2))
    .map((q, idx) => ({ ...q, order: idx + 1 }));
}
