/**
 * BriefReady — Precision Scope Conflict Detector
 * ----------------------------------------------
 * Identifies genuinely contradictory requirements inside a client request.
 * Every conflict:
 *   1. Returns BOTH exact verbatim conflicting quotations from the source text.
 *   2. Clearly explains WHY the two statements conflict.
 *   3. Provides a targeted High-priority clarification question.
 *   4. Avoids false positives on ordinary, compatible requirements
 *      (e.g. "simple website with contact form", "responsive website with booking and menu page").
 */

function findExactSpan(text, regex) {
  const flags = regex.flags.replace('g', '');
  const re = new RegExp(regex.source, flags);
  const match = re.exec(text);
  if (!match) return null;
  return match[0].trim();
}

function findAllExactSpans(text, regex) {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  const out = [];
  let m;
  while ((m = re.exec(text)) !== null) {
    const val = m[0].trim();
    if (val && !out.some((x) => x.toLowerCase() === val.toLowerCase())) {
      out.push(val);
    }
  }
  return out;
}

function detectDynamicFeatures(text) {
  const specs = [
    { label: 'online booking', regex: /\b(?:online\s+booking|table\s+reservations?|reservations?|appointment\s+booking|scheduling)\b/i },
    { label: 'online payments', regex: /\b(?:online\s+payments?|payments?|checkout|subscriptions?|stripe|paypal|razorpay)\b/i },
    { label: 'user accounts / login', regex: /\b(?:login|log\s+in|user\s+accounts?|authentication|sign\s+up|signup|member\s+portal)\b/i },
    { label: 'admin dashboard / CMS / database', regex: /\b(?:admin\s+panel|admin\s+dashboard|cms|database|backend\s+api)\b/i },
    { label: 'multi-language support', regex: /\b(?:multi[- ]?language|multilingual|multiple\s+languages|i18n)\b/i },
    { label: 'real-time features', regex: /\b(?:real[- ]?time|live\s+chat|websocket)\b/i },
    { label: 'product search', regex: /\b(?:product\s+search|advanced\s+search|faceted\s+search|search\s+and\s+filter)\b/i },
  ];
  const found = [];
  for (const s of specs) {
    const quote = findExactSpan(text, s.regex);
    if (quote) found.push({ label: s.label, quote });
  }
  return found;
}

function normalizeBudgetValue(raw) {
  const cleaned = raw.toLowerCase().replace(/,/g, '');
  const mult = /k\b/.test(cleaned) ? 1000 : /m\b/.test(cleaned) ? 1000000 : 1;
  const numMatch = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!numMatch) return null;
  return parseFloat(numMatch[1]) * mult;
}

export function detectScopeConflicts(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return [];

  const conflicts = [];
  const dynamicFeatures = detectDynamicFeatures(text);

  const pushConflict = ({ title, quotes, description, question }) => {
    // Strictly verify every quote exists verbatim in text
    const verifiedQuotes = [...new Set(quotes.filter((q) => q && text.includes(q)))];
    if (verifiedQuotes.length < 2) return;
    const key = title.toLowerCase();
    if (conflicts.some((c) => c.title.toLowerCase() === key)) return;
    conflicts.push({
      id: `cf-${conflicts.length + 1}`,
      title,
      quotes: verifiedQuotes,
      description,
      question,
      severity: 'High',
      source: 'detector',
    });
  };

  // 1. Static / no-backend site vs dynamic backend-dependent feature(s)
  const staticQuote = findExactSpan(
    text,
    /\b(?:static\s+(?:site|website|html)|no\s+backend|without\s+(?:a\s+)?backend|pure\s+html(?:\s+and\s+css)?)\b/i
  );
  if (staticQuote && dynamicFeatures.length >= 1) {
    const secondQuote = dynamicFeatures[0].quote;
    const featureNames = dynamicFeatures.map((f) => f.label).join(', ');
    pushConflict({
      title: 'Static site vs. dynamic functionality',
      quotes: [staticQuote, secondQuote],
      description: `The request asks for "${staticQuote}" alongside dynamic features (${featureNames}), which require either a backend server, database, or third-party hosted service.`,
      question: `You requested "${staticQuote}" alongside "${secondQuote}". Should we build a dynamic backend/third-party integration, or limit launch scope to static pages only?`,
    });
  }

  // 2. "Simple / minimal / basic" vs 3+ complex dynamic capabilities (high threshold to avoid false positives!)
  //    Does NOT flag compatible phrases like "simple website with contact form" or "modern website with booking and menu".
  const simpleQuote = !staticQuote
    ? findExactSpan(text, /\b(?:simple|basic|minimal|bare[- ]?bones)\s+(?:website|web\s*site|site|app|mvp|build|project)\b|\b(?:keep\s+it\s+simple|very\s+simple)\b/i)
    : null;
  if (simpleQuote && dynamicFeatures.length >= 3) {
    const secondQuote = dynamicFeatures[0].quote;
    const featureNames = dynamicFeatures.map((f) => f.label).join(', ');
    pushConflict({
      title: 'Simple scope wording vs. multi-feature complexity',
      quotes: [simpleQuote, secondQuote],
      description: `The request frames scope as "${simpleQuote}" yet requires ${dynamicFeatures.length} dynamic systems (${featureNames}). This creates a mismatch in effort, timeline, and budget expectations.`,
      question: `You described the project as "${simpleQuote}" but listed ${featureNames} (e.g. "${secondQuote}"). Which features belong in phase 1 versus a later release?`,
    });
  }

  // 3. Explicit no-login vs personalised account-dependent features
  const noLoginQuote = findExactSpan(
    text,
    /\b(?:no\s+login|without\s+login|no\s+accounts?|no\s+user\s+accounts?|no\s+sign[- ]?up|no\s+authentication)\b/i
  );
  const accountDepQuote = findExactSpan(
    text,
    /\b(?:user\s+profiles?|saved\s+orders?|member\s+portal|account\s+settings|personal(?:ised|ized)\s+dashboard|order\s+history)\b/i
  );
  if (noLoginQuote && accountDepQuote) {
    pushConflict({
      title: 'No-login requirement vs. account-dependent features',
      quotes: [noLoginQuote, accountDepQuote],
      description: `"${noLoginQuote}" prevents identifying returning users reliably, which conflicts with "${accountDepQuote}" that typically requires authenticated user sessions.`,
      question: `How should "${accountDepQuote}" work if "${noLoginQuote}" is a hard requirement — should we support lightweight magic links/order codes, or enable accounts?`,
    });
  }

  // 4. Low/tight budget wording vs 2+ dynamic features
  const lowBudgetQuote = findExactSpan(
    text,
    /\b(?:low[- ]?cost(?:\s+budget)?|cheap|tiny\s+budget|very\s+low\s+budget|minimal\s+budget|tight\s+budget|limited\s+budget)\b/i
  );
  if (lowBudgetQuote && dynamicFeatures.length >= 2) {
    const secondQuote = dynamicFeatures[0].quote;
    pushConflict({
      title: 'Tight budget expectation vs. complex feature scope',
      quotes: [lowBudgetQuote, secondQuote],
      description: `"${lowBudgetQuote}" signals constrained funding, while ${dynamicFeatures
        .map((f) => f.label)
        .join(', ')} (including "${secondQuote}") significantly increase engineering, QA, and maintenance cost.`,
      question: `With "${lowBudgetQuote}" and complex features like "${secondQuote}", what is your approved budget ceiling and which features can be deferred to phase 2?`,
    });
  }

  // 5. Extreme urgency vs multi-feature dynamic build (does NOT flag "quickly" on tiny brochure/logo requests)
  const urgentQuote = findExactSpan(
    text,
    /\b(?:by\s+tomorrow|tomorrow|tonight|in\s+1\s+day|within\s+24\s+hours?|in\s+2\s+days?|over\s+the\s+weekend|this\s+weekend|asap|immediately)\b/i
  );
  if (urgentQuote && dynamicFeatures.length >= 2) {
    const secondQuote = dynamicFeatures[0].quote;
    pushConflict({
      title: 'Urgent timeline vs. complex deliverables',
      quotes: [urgentQuote, secondQuote],
      description: `An urgent deadline ("${urgentQuote}") conflicts with delivering ${dynamicFeatures
        .map((f) => f.label)
        .join(', ')} (including "${secondQuote}"), which normally require design, integration, security review, and QA.`,
      question: `Given the urgent timeline ("${urgentQuote}") and features like "${secondQuote}", would you accept a phased MVP launch or a realistic target date?`,
    });
  }

  // 6. Client provides everything vs asking developer to create content/assets
  const provideAllQuote = findExactSpan(
    text,
    /\b(?:(?:i|we)\s+will\s+provide\s+everything|all\s+content\s+(?:is\s+)?provided|we\s+(?:have|supply)\s+everything|everything\s+(?:will\s+be\s+)?provided\s+by\s+us)\b/i
  );
  const devCreateQuote = findExactSpan(
    text,
    /\b(?:write\s+(?:all\s+|the\s+)?copy|create\s+(?:the\s+)?content|source\s+(?:the\s+)?images|design\s+(?:a\s+|the\s+)?logo|produce\s+(?:the\s+)?photos?)\b/i
  );
  if (provideAllQuote && devCreateQuote) {
    pushConflict({
      title: 'Overlapping content & asset responsibility',
      quotes: [provideAllQuote, devCreateQuote],
      description: `"${provideAllQuote}" assigns all assets to the client, while "${devCreateQuote}" requests the developer/designer to produce content or brand assets.`,
      question: `You mentioned "${provideAllQuote}" and also asked to "${devCreateQuote}". Exactly which copy, images, and logo assets are client-supplied vs. in our scope?`,
    });
  }

  // 7. Platform contradiction (desktop-only / web-only vs native mobile / mobile-only)
  const webOnlyQuote = findExactSpan(text, /\b(?:web[- ]only|desktop[- ]only|no\s+mobile\s+(?:version|app|support))\b/i);
  const mobileQuote = findExactSpan(
    text,
    /\b(?:ios\s+and\s+android\s+app|native\s+mobile\s+app|mobile[- ]first|mobile\s+app)\b/i
  );
  if (webOnlyQuote && mobileQuote) {
    pushConflict({
      title: 'Platform target contradiction',
      quotes: [webOnlyQuote, mobileQuote],
      description: `"${webOnlyQuote}" restricts delivery away from mobile, directly contradicting "${mobileQuote}".`,
      question: `Should this project target "${webOnlyQuote}" or include "${mobileQuote}" at launch?`,
    });
  }

  // 8. Multiple distinct explicit budgets (avoiding single range like "$2,000 - $5,000")
  const standaloneBudgetRe =
    /(?:[$€£₹]|usd|eur|gbp|inr)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s*[kKmM])?(?!\s*(?:[-–]|to)\s*(?:[$€£₹]|usd|eur|gbp|inr)?\s?\d)/gi;
  const allBudgets = findAllExactSpans(text, standaloneBudgetRe).filter((b) => {
    // Exclude second half of a range like "$2,000 - $5,000"
    const idx = text.indexOf(b);
    const prefix = idx > 0 ? text.slice(Math.max(0, idx - 12), idx) : '';
    return !/\d[\d,]*\s*(?:[-–]|to)\s*$/i.test(prefix);
  });
  if (allBudgets.length >= 2) {
    const v1 = normalizeBudgetValue(allBudgets[0]);
    const v2 = normalizeBudgetValue(allBudgets[1]);
    if (v1 !== null && v2 !== null && v1 !== v2) {
      pushConflict({
        title: 'Conflicting budget figures mentioned',
        quotes: [allBudgets[0], allBudgets[1]],
        description: `Two different budget amounts appear in the request ("${allBudgets[0]}" and "${allBudgets[1]}"). Confirm which figure is the approved budget or whether they represent separate phases.`,
        question: `We saw two different budget figures ("${allBudgets[0]}" and "${allBudgets[1]}"). Which amount is the approved project budget?`,
      });
    }
  }

  // 9. Multiple distinct explicit deadlines
  const deadlineRe =
    /\b(?:by|before|due(?:\s+on)?|launch(?:\s+on|\s+by)?|deadline|target\s+launch\s+date)(?:\s+is|\s*[:\-])?\s+(?:\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*(?:,?\s+\d{4})?)/gi;
  const allDeadlines = findAllExactSpans(text, deadlineRe);
  if (allDeadlines.length >= 2) {
    const normDate = (s) =>
      s
        .replace(
          /^(?:by|before|due(?:\s+on)?|launch(?:\s+on|\s+by)?|deadline|target\s+launch\s+date)(?:\s+is|\s*[:\-])?\s+/i,
          ''
        )
        .toLowerCase();
    if (normDate(allDeadlines[0]) !== normDate(allDeadlines[1])) {
      pushConflict({
        title: 'Multiple competing deadlines found',
        quotes: [allDeadlines[0], allDeadlines[1]],
        description: `Two different deadline dates appear ("${allDeadlines[0]}" and "${allDeadlines[1]}"). Clarify whether one is an internal milestone or a contradiction.`,
        question: `Your request lists both "${allDeadlines[0]}" and "${allDeadlines[1]}". Which is the final launch deadline versus an intermediate milestone?`,
      });
    }
  }

  // 10. Explicit "no third-party / custom from scratch" vs naming a SaaS builder/platform
  const customOnlyQuote = findExactSpan(text, /\b(?:no\s+third[- ]party\s+tools?|100%\s+custom\s+code|no\s+cms\s+or\s+builders?|built\s+from\s+scratch)\b/i);
  const builderQuote = findExactSpan(text, /\b(?:wordpress|wix|squarespace|webflow|shopify)\b/i);
  if (customOnlyQuote && builderQuote) {
    pushConflict({
      title: 'Custom-built requirement vs. hosted platform',
      quotes: [customOnlyQuote, builderQuote],
      description: `"${customOnlyQuote}" conflicts with using "${builderQuote}", which is a hosted CMS/builder platform.`,
      question: `Should we build "${customOnlyQuote}" or use "${builderQuote}"?`,
    });
  }

  return conflicts;
}
