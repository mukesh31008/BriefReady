/**
 * BriefReady — Deterministic, Evidence-Based Rule Analyser
 * ---------------------------------------------------------
 * Transparent fallback engine used when no AI API key is configured.
 * Core principles:
 *  1. Every confirmed & unclear item MUST carry an exact verbatim quote
 *     extracted directly from the original request.
 *  2. Zero silent assumptions: unspecified details are explicitly listed
 *     as Missing and rendered as "To be confirmed" in the project brief.
 *  3. Detects vague wording, feature ambiguities, and conflicting statements.
 */

const VAGUE_LEXICON = [
  {
    phrase: 'modern',
    pattern: /\bmodern(?:\s+looking|\s+design|\s+style|\s+website|\s+ui|\s+app)?\b/i,
    reason: '"Modern" is subjective and can mean minimalist, bold editorial, dark-mode SaaS, glassmorphism, or motion-heavy layouts.',
    clarify: 'Ask for 2–3 reference websites, preferred layout tone, typography feel, and whether light or dark mode is expected.',
    priority: 'High',
    questionVariants: [
      'What specific visual style do you mean by "{quote}" — could you share 2–3 reference websites or brands you admire?',
      'When you describe the design as "{quote}", are there particular layouts, colours, or inspiration sites we should align with?',
    ],
  },
  {
    phrase: 'simple',
    pattern: /\bsimple\b/i,
    reason: '"Simple" does not define page count, workflow depth, visual minimalism, or technical complexity.',
    clarify: 'Clarify whether "simple" refers to clean visual design, limited pages/screens, or minimal features.',
    priority: 'Medium',
    questionVariants: [
      'When you say "{quote}", does that refer to a minimal visual style, fewer pages, or a stripped-back feature set?',
      'Could you clarify what "{quote}" means in practice for your scope (number of screens and must-have flows)?',
    ],
  },
  {
    phrase: 'user-friendly',
    pattern: /\buser[- ]friendly\b/i,
    reason: '"User-friendly" is an outcome, not a measurable UX requirement.',
    clarify: 'Define target audience, key user tasks, accessibility needs (e.g. WCAG AA), and usability acceptance tests.',
    priority: 'Medium',
    questionVariants: [
      'To deliver a genuinely "{quote}" experience, who are the primary users and what are the top 2–3 tasks they must complete effortlessly?',
      'Are there specific usability or accessibility standards (such as WCAG AA or large mobile tap targets) expected for "{quote}"?',
    ],
  },
  {
    phrase: 'professional',
    pattern: /\bprofessional\b/i,
    reason: '"Professional" varies widely across industries (e.g. corporate finance vs. creative studio vs. hospitality).',
    clarify: 'Request brand guidelines, tone of voice, or competitor sites that reflect the desired level of professionalism.',
    priority: 'Medium',
    questionVariants: [
      'What visual tone represents "{quote}" for your industry — corporate and structured, warm and approachable, or editorial?',
      'Do you have brand guidelines or competitor examples that reflect the "{quote}" look you want?',
    ],
  },
  {
    phrase: 'attractive',
    pattern: /\battractive\b/i,
    reason: '"Attractive" is subjective with no objective design criteria.',
    clarify: 'Ask for mood boards, colour palette preferences, photography style, and examples they like or dislike.',
    priority: 'Low',
    questionVariants: [
      'Could you share examples of designs you find "{quote}" (and any styles you want to avoid)?',
      'What visual elements — photography, colours, or typography — matter most to make the result "{quote}" to your audience?',
    ],
  },
  {
    phrase: 'fast',
    pattern: /\bfast(?:\s+loading|\s+website|\s+app|\s+turnaround|\s+delivery)?\b/i,
    reason: '"Fast" can mean page load performance (Core Web Vitals) OR a quick project delivery schedule.',
    clarify: 'Confirm whether this refers to delivery timeline, website/app speed targets (e.g. Lighthouse/LCP), or both.',
    priority: 'High',
    questionVariants: [
      'Does "{quote}" refer to a tight launch deadline, runtime/page-load performance targets, or both?',
      'Could you define measurable expectations for "{quote}" (either a target completion date or performance benchmarks like page load under 2 s)?',
    ],
  },
  {
    phrase: 'quickly',
    pattern: /\bquickly\b/i,
    reason: '"Quickly" communicates urgency without specifying an actual date, milestone, or launch window.',
    clarify: 'Establish an exact launch date, milestone review dates, and whether a phased MVP launch is acceptable.',
    priority: 'High',
    questionVariants: [
      'What is the exact target completion or launch date you mean by "{quote}"?',
      'Since you asked for this "{quote}", is there a fixed event or business deadline driving the schedule — and would a phased launch work if needed?',
    ],
  },
  {
    phrase: 'ASAP',
    pattern: /\b(?:asap|a\.s\.a\.p\.?)\b/i,
    reason: '"ASAP" creates mismatched expectations — it could mean 48 hours, 2 weeks, or next month.',
    clarify: 'Replace "ASAP" with a concrete calendar date and confirm review turnaround availability from the client.',
    priority: 'High',
    questionVariants: [
      'What exact calendar date do you need the project delivered by instead of "{quote}"?',
      'Given the "{quote}" timeline, how quickly can your team provide feedback, approvals, and required assets?',
    ],
  },
  {
    phrase: 'easy to use',
    pattern: /\beasy(?:\s+to\s+use|\s+to\s+manage|\s+to\s+navigate)\b/i,
    reason: '"Easy to use" does not specify who is using it (customers vs. non-technical admins) or what actions must be simplified.',
    clarify: 'Identify the main user roles, technical comfort level, and whether a CMS/admin interface needs training or docs.',
    priority: 'Medium',
    questionVariants: [
      'For "{quote}", which specific workflows matter most and how comfortable are your users or staff with digital tools?',
      'Will non-technical staff need to edit content or manage records themselves to meet your "{quote}" goal?',
    ],
  },
  {
    phrase: 'fully functional',
    pattern: /\bfully\s+functional\b/i,
    reason: '"Fully functional" implies complete production readiness without listing every required flow, edge case, or integration.',
    clarify: 'Break down the exact core user flows, integrations, error handling, and testing criteria required for launch.',
    priority: 'High',
    questionVariants: [
      'Which exact features, integrations, and edge cases must work on day one for you to consider the project "{quote}"?',
      'Can we define a checklist of launch-critical user flows so we both agree on what "{quote}" covers?',
    ],
  },
  {
    phrase: 'high quality',
    pattern: /\bhigh[- ]quality\b/i,
    reason: '"High quality" lacks objective standards for design polish, code quality, performance, testing, or imagery.',
    clarify: 'Specify QA expectations, browser/device support, performance benchmarks, and asset resolution standards.',
    priority: 'Medium',
    questionVariants: [
      'What concrete criteria define "{quote}" for this project — visual polish, automated testing, accessibility, or performance benchmarks?',
      'Will you be supplying "{quote}" photography and copy, or should asset production be scoped separately?',
    ],
  },
  {
    phrase: 'soon',
    pattern: /\b(?:very\s+soon|soon|shortly|right\s+away|immediately|urgent(?:ly)?)\b/i,
    reason: 'Urgency wording without a calendar date makes scheduling and resource planning unreliable.',
    clarify: 'Agree on a specific target launch date and intermediate review milestones.',
    priority: 'High',
    questionVariants: [
      'Could you share a specific target launch date for "{quote}"?',
      'What date or milestone matters most for the "{quote}" delivery?',
    ],
  },
  {
    phrase: 'clean',
    pattern: /\bclean(?:\s+design|\s+ui|\s+look|\s+layout)?\b/i,
    reason: '"Clean" is subjective design language and does not specify spacing, content density, or brand styling.',
    clarify: 'Ask for reference sites and confirm how much content needs to fit per screen.',
    priority: 'Low',
    questionVariants: [
      'Could you share an example of what a "{quote}" layout looks like to you?',
    ],
  },
  {
    phrase: 'sleek',
    pattern: /\b(?:sleek|stylish|trendy|nice|good[- ]looking|cool|beautiful|stunning)\b/i,
    reason: 'Aesthetic adjectives do not translate into actionable design specifications.',
    clarify: 'Collect visual references, colour preferences, and font direction before design begins.',
    priority: 'Low',
    questionVariants: [
      'Could you share 2–3 examples of websites or apps that feel "{quote}" to you?',
    ],
  },
  {
    phrase: 'seamless',
    pattern: /\b(?:seamless|smooth|intuitive)\b/i,
    reason: 'Describes desired UX quality without specifying the exact interaction flows or performance requirements.',
    clarify: 'Document step-by-step user flows and animation/transition expectations.',
    priority: 'Low',
    questionVariants: [
      'Which user journeys are most critical to feel "{quote}", and are there any friction points you want to avoid?',
    ],
  },
  {
    phrase: 'scalable',
    pattern: /\bscalable\b/i,
    reason: '"Scalable" means different architectures at 100 users/month vs. 1,000,000 users/month.',
    clarify: 'Confirm expected traffic, data volume, user concurrency, and growth horizon over 12–24 months.',
    priority: 'Medium',
    questionVariants: [
      'What expected traffic, user count, or data volume should we plan for when you mention "{quote}"?',
    ],
  },
  {
    phrase: 'secure',
    pattern: /\bsecure\b/i,
    reason: '"Secure" does not specify compliance requirements, authentication standards, encryption, or audit scope.',
    clarify: 'Ask whether GDPR, HIPAA, PCI-DSS, SOC 2, 2FA, role-based access, or penetration testing apply.',
    priority: 'High',
    questionVariants: [
      'Are there specific security or compliance requirements (e.g. GDPR, PCI-DSS, 2FA, role-based permissions) tied to "{quote}"?',
    ],
  },
  {
    phrase: 'affordable',
    pattern: /\b(?:affordable|cheap|low[- ]cost|budget[- ]friendly|inexpensive|reasonable\s+price)\b/i,
    reason: 'Price adjectives do not establish a numeric budget range or scope trade-offs.',
    clarify: 'Confirm an exact budget range or ceiling so scope can be prioritised realistically.',
    priority: 'High',
    questionVariants: [
      'What approximate budget range did you have in mind for "{quote}"?',
    ],
  },
  {
    phrase: 'etc.',
    pattern: /\betc\.?\b|\band\s+(?:more|similar|so\s+on|stuff|things)\b/i,
    reason: 'Open-ended wording leaves deliverable boundaries undefined and invites scope creep.',
    clarify: 'Replace open-ended lists with an explicit, complete list of required items.',
    priority: 'High',
    questionVariants: [
      'Could you list out the specific items covered by "{quote}" so nothing important is left out of scope?',
    ],
  },
  {
    phrase: 'similar to',
    pattern: /\b(?:similar\s+to|like\s+[A-Z][a-zA-Z0-9]+|clone\s+of|inspired\s+by)\b/i,
    reason: 'Referencing another product rarely clarifies which exact features to replicate versus omit.',
    clarify: 'Identify the specific screens, workflows, and visual traits to emulate — and what is out of scope.',
    priority: 'Medium',
    questionVariants: [
      'Specifically which features or design traits from "{quote}" do you want included — and which ones are out of scope?',
    ],
  },
  {
    phrase: 'minimalist',
    pattern: /\bminimal(?:ist|istic)?\b/i,
    reason: '"Minimal" could describe visual whitespace or a minimal MVP feature set.',
    clarify: 'Confirm whether minimal applies to aesthetics, content volume, or functional scope.',
    priority: 'Low',
    questionVariants: [
      'When you say "{quote}", should we keep visual styling sparse, reduce the number of features, or both?',
    ],
  },
];

// Ambiguous feature statements — exist in the request, so we confirm the feature
// AND flag its unspecified implementation details under Unclear.
const FEATURE_AMBIGUITIES = [
  {
    id: 'booking',
    pattern: /\b(?:online\s+booking|booking(?:\s+(?:system|feature|functionality|form|flow))?|table\s+reservations?|reservations?|appointment\s+booking|book\s+online|scheduling)\b/i,
    statement: 'Online booking scope is not defined',
    reason: 'Does not specify whether this needs simple enquiry submission, real-time availability, deposits/payments, confirmation emails/SMS, cancellations, or calendar sync.',
    skipIf: /\b(?:stripe|paypal|no\s+payment|without\s+payment|just\s+a\s+form|enquiry\s+only|confirmation\s+email|calendly|opentable|resy)\b/i,
    priority: 'Medium',
    questionVariants: [
      'Should "{quote}" include online payments/deposits, real-time availability, and confirmation emails, or just simple booking request submissions?',
      'Which capabilities are required for "{quote}" (e.g. instant time-slot rules, automated confirmations, cancellations, or third-party integration like OpenTable/Calendly)?',
    ],
  },
  {
    id: 'payment',
    pattern: /\b(?:payments?|online\s+payments?|checkout|billing|subscriptions?|e-?commerce\s+checkout|accept\s+cards?)\b/i,
    statement: 'Payment processing details are unspecified',
    reason: 'Does not identify the payment gateway, currencies, tax/invoicing rules, refund handling, or one-time vs. recurring billing.',
    skipIf: /\b(?:stripe|paypal|razorpay|square|shopify\s+payments)\b.*\b(?:usd|eur|inr|gbp|\$|€|₹|£|one[- ]time|recurring|subscription)\b/i,
    priority: 'High',
    questionVariants: [
      'Which payment gateway (e.g. Stripe, Razorpay, PayPal), currencies, and billing types (one-time vs. recurring) should "{quote}" support?',
      'Do you need invoices, tax calculation, coupon codes, or refund workflows included in "{quote}"?',
    ],
  },
  {
    id: 'auth',
    pattern: /\b(?:login|log\s+in|sign\s+up|signup|user\s+accounts?|authentication|auth|member\s+portal|user\s+profiles?)\b/i,
    statement: 'Authentication & user roles are unspecified',
    reason: 'Does not clarify email/password vs. social/SSO login, password reset, MFA, or distinct user roles and permissions.',
    skipIf: /\b(?:google\s+login|sso|oauth|2fa|mfa|role[- ]based|rbac)\b/i,
    priority: 'Medium',
    questionVariants: [
      'For "{quote}", what sign-in methods (email/password, Google/SSO, magic link) and user roles/permissions are needed?',
      'Will "{quote}" require features such as email verification, password reset, or multi-factor authentication?',
    ],
  },
  {
    id: 'dashboard',
    pattern: /\b(?:admin\s+panel|admin\s+dashboard|dashboard|analytics|reporting|cms)\b/i,
    statement: 'Dashboard / admin scope is unspecified',
    reason: 'Does not list which metrics, charts, editable content types, filters, exports, or role restrictions are required.',
    skipIf: /\b(?:read[- ]only|export\s+csv|kpi|metrics\s+include|manage\s+orders\s+and\s+users)\b/i,
    priority: 'Medium',
    questionVariants: [
      'What specific data, actions, metrics, or reports must be available inside "{quote}"?',
      'Who will use "{quote}", and will different staff roles need different permissions?',
    ],
  },
  {
    id: 'search',
    pattern: /\b(?:search(?:\s+and\s+filter)?|filtering|filters)\b/i,
    statement: 'Search & filtering criteria are not defined',
    reason: 'Does not specify which fields should be searchable, filter facets, sorting options, or expected dataset size.',
    skipIf: /\b(?:filter\s+by\s+\w+\s+and\s+\w+|algolia|elasticsearch)\b/i,
    priority: 'Low',
    questionVariants: [
      'Which fields, categories, or filter options should "{quote}" support, and roughly how many items will users search across?',
    ],
  },
  {
    id: 'notifications',
    pattern: /\b(?:notifications?|alerts?|email\s+alerts?|sms\s+alerts?|push\s+notifications?)\b/i,
    statement: 'Notification channels & triggers are unclear',
    reason: 'Does not define which events trigger notifications, delivery channels (email/SMS/in-app/push), or template ownership.',
    skipIf: /\b(?:sendgrid|twilio|firebase\s+cloud\s+messaging|fcm)\b/i,
    priority: 'Medium',
    questionVariants: [
      'For "{quote}", which events should trigger messages, which channels (email, SMS, push, in-app) are needed, and who provides the messaging account/templates?',
    ],
  },
  {
    id: 'seo',
    pattern: /\bseo\b/i,
    statement: 'SEO scope is undefined',
    reason: 'Can mean basic meta tags/sitemap or full technical SEO, schema markup, keyword research, and content optimisation.',
    skipIf: /\b(?:meta\s+tags|sitemap|schema\.org|technical\s+seo|keyword\s+research)\b/i,
    priority: 'Low',
    questionVariants: [
      'What level of "{quote}" is expected — basic meta tags and sitemap, structured schema markup, or ongoing keyword/content optimisation?',
    ],
  },
  {
    id: 'multilang',
    pattern: /\b(?:multi[- ]?language|multilingual|multiple\s+languages|i18n|locali[sz]ation)\b/i,
    statement: 'Languages & translation ownership are unspecified',
    reason: 'Does not specify which languages are required, RTL support, or who supplies translated copy.',
    skipIf: /\b(?:english\s+and\s+(?:spanish|french|german|hindi|arabic|tamil|chinese|japanese)|rtl)\b/i,
    priority: 'Medium',
    questionVariants: [
      'Which languages should "{quote}" support, and will your team supply the translated copy?',
    ],
  },
  {
    id: 'integration',
    pattern: /\b(?:integrat(?:e|ion|ions)|third[- ]party\s+api|sync\s+with|connect\s+(?:to|with))\b/i,
    statement: 'Integration endpoints & credentials are unspecified',
    reason: 'Does not confirm API availability, data sync direction (one-way vs. two-way), or who holds vendor accounts.',
    skipIf: /\b(?:webhook|rest\s+api|graphql|zapier)\b/i,
    priority: 'High',
    questionVariants: [
      'For "{quote}", which exact third-party services/APIs are involved, is syncing one-way or two-way, and do you have API credentials ready?',
    ],
  },
];

// Deliverable extraction patterns
const DELIVERABLE_PATTERNS = [
  { regex: /\b(?:restaurant\s+)?web\s*site\b/i, label: 'Website' },
  { regex: /\bweb\s+(?:app|application)\b/i, label: 'Web application' },
  { regex: /\b(?:online\s+store|e-?commerce(?:\s+(?:site|store|website|platform))?)\b/i, label: 'E-commerce store' },
  { regex: /\blanding\s+page\b/i, label: 'Landing page' },
  { regex: /\bportfolio(?:\s+(?:site|website))?\b/i, label: 'Portfolio website' },
  { regex: /\b(?:mobile|ios|android|cross[- ]platform)\s+app(?:lication)?\b/i, label: 'Mobile application' },
  { regex: /\bmenu\s+page\b/i, label: 'Menu page' },
  { regex: /\b(?:about(?:\s+us)?\s+page)\b/i, label: 'About page' },
  { regex: /\b(?:contact(?:\s+us)?\s+page)\b/i, label: 'Contact page' },
  { regex: /\b(?:home\s*page)\b/i, label: 'Homepage' },
  { regex: /\b(?:pricing\s+page)\b/i, label: 'Pricing page' },
  { regex: /\b(?:faq\s+page)\b/i, label: 'FAQ page' },
  { regex: /\b(?:gallery\s+page|photo\s+gallery)\b/i, label: 'Gallery page' },
  { regex: /\b(?:services\s+page)\b/i, label: 'Services page' },
  { regex: /\bblog(?:\s+(?:page|section))?\b/i, label: 'Blog section' },
  { regex: /\b(?:admin\s+(?:panel|dashboard)|dashboard)\b/i, label: 'Dashboard / Admin panel' },
  { regex: /\b(?:rest\s+api|graphql\s+api|backend\s+api|api)\b/i, label: 'Backend API' },
  { regex: /\bdatabase(?:\s+(?:schema|setup))?\b/i, label: 'Database setup' },
  { regex: /\b(?:wireframes?|mockups?|prototypes?|figma\s+designs?|ui\s+designs?)\b/i, label: 'UI designs / prototypes' },
  { regex: /\b(?:brand\s+identity|branding|style\s+guide)\b/i, label: 'Brand identity / style guide' },
  { regex: /\bdocumentation\b/i, label: 'Project documentation' },
  { regex: /\bemail\s+templates?\b/i, label: 'Email templates' },
];

// Feature extraction patterns
const FEATURE_PATTERNS = [
  { regex: /\b(?:online\s+booking|booking(?:\s+(?:system|feature|functionality|form))?|table\s+reservations?|reservations?|appointment\s+booking|scheduling)\b/i, label: 'Online booking functionality' },
  { regex: /\b(?:contact\s+form|enquiry\s+form|inquiry\s+form)\b/i, label: 'Contact / enquiry form' },
  { regex: /\b(?:payments?|online\s+payments?|stripe|paypal|razorpay|checkout|billing|subscriptions?)\b/i, label: 'Payment / checkout functionality' },
  { regex: /\b(?:shopping\s+cart|cart)\b/i, label: 'Shopping cart' },
  { regex: /\b(?:login|log\s+in|sign\s+up|signup|user\s+accounts?|authentication|sso|oauth|2fa|mfa)\b/i, label: 'User authentication / accounts' },
  { regex: /\b(?:search(?:\s+and\s+filter)?|filtering|filters)\b/i, label: 'Search and filtering' },
  { regex: /\b(?:notifications?|email\s+alerts?|sms\s+alerts?|push\s+notifications?|confirmation\s+emails?)\b/i, label: 'Notifications / automated messages' },
  { regex: /\b(?:chat|live\s+chat|messaging|whatsapp\s+(?:button|integration))\b/i, label: 'Chat / messaging integration' },
  { regex: /\b(?:analytics|reporting|google\s+analytics|ga4)\b/i, label: 'Analytics / reporting' },
  { regex: /\b(?:cms|content\s+management|self[- ]editable)\b/i, label: 'Content management (CMS)' },
  { regex: /\b(?:multi[- ]?language|multilingual|multiple\s+languages|i18n|locali[sz]ation)\b/i, label: 'Multi-language support' },
  { regex: /\b(?:google\s+maps?|map(?:\s+embed|\s+integration)?|directions|location\s+map)\b/i, label: 'Map / location integration' },
  { regex: /\b(?:reviews?|testimonials?|ratings?)\b/i, label: 'Reviews / testimonials' },
  { regex: /\b(?:social\s+media(?:\s+(?:links?|integration|feed))?|instagram\s+feed)\b/i, label: 'Social media integration' },
  { regex: /\b(?:newsletter|email\s+list|mailing\s+list)\b/i, label: 'Newsletter signup' },
  { regex: /\b(?:dark\s+mode|light\s+and\s+dark)\b/i, label: 'Dark mode support' },
  { regex: /\b(?:mobile\s+responsiv(?:e|eness)|responsive(?:\s+design)?|works?\s+on\s+(?:mobile|phones?|tablets?))\b/i, label: 'Mobile-responsive layout' },
  { regex: /\bseo\b/i, label: 'SEO setup' },
  { regex: /\b(?:file\s+upload|image\s+upload|document\s+upload)\b/i, label: 'File upload functionality' },
  { regex: /\b(?:export(?:\s+to)?\s+(?:pdf|csv|excel)|pdf\s+export)\b/i, label: 'Export functionality' },
  { regex: /\b(?:inventory(?:\s+management)?|stock\s+tracking)\b/i, label: 'Inventory tracking' },
  { regex: /\b(?:order\s+tracking|delivery\s+tracking)\b/i, label: 'Order tracking' },
  { regex: /\b(?:accessibility|wcag|a11y)\b/i, label: 'Accessibility compliance' },
  { regex: /\b(?:offline\s+support|offline\s+mode|pwa)\b/i, label: 'Offline / PWA support' },
];

// Technical stack terms (only recorded if explicitly mentioned)
const TECH_TERMS = /\b(react(?:\.js)?|next\.?js|vue(?:\.js)?|angular|svelte|tailwind(?:\s+css)?|bootstrap|wordpress|webflow|shopify|wix|squarespace|flutter|react\s+native|swift|kotlin|node\.?js|express|django|flask|fastapi|laravel|php|ruby\s+on\s+rails|python|java|typescript|postgresql|postgres|mysql|mongodb|firebase|supabase|redis|graphql|rest\s+api|docker|kubernetes|aws|azure|gcp|vercel|netlify|heroku|cloudflare|figma|stripe|razorpay|paypal|twilio|sendgrid)\b/gi;

// Helper: split text into sentences preserving exact substrings
function splitSentences(text) {
  const sentences = [];
  const regex = /[^.!?\n]+(?:[.!?]+|$)/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (trimmed.length > 0) {
      const start = match.index + raw.indexOf(trimmed);
      sentences.push({
        text: trimmed,
        start,
        end: start + trimmed.length,
      });
    }
  }
  return sentences;
}

// Helper: extract exact verbatim substring matching regex from text
function findExactQuote(text, regex) {
  const flags = regex.flags.replace('g', '');
  const re = new RegExp(regex.source, flags);
  const match = re.exec(text);
  if (!match) return null;
  return {
    quote: match[0],
    index: match.index,
  };
}

// Helper: extract the best short clause containing a match (guaranteed verbatim!)
function findSentenceForIndex(sentences, index, fallbackText, fallbackMatch) {
  const sent = sentences.find((s) => index >= s.start && index < s.end);
  if (sent && sent.text.length <= 160) return sent.text;
  if (sent) {
    const localIdx = index - sent.start;
    const start = Math.max(0, localIdx - 45);
    const end = Math.min(sent.text.length, localIdx + (fallbackMatch?.length || 20) + 55);
    return sent.text.slice(start, end).trim();
  }
  return fallbackMatch || fallbackText.slice(0, 120);
}

// Infer concise, honest project title ONLY from words in the request
function inferProjectTitle(text) {
  const patterns = [
    { re: /\brestaurant\s+web\s*site\b|\bweb\s*site\s+for\s+(?:a|our|the|my)\s+restaurant\b/i, title: 'Restaurant Website' },
    { re: /\bcaf[eé]\s+web\s*site\b|\bweb\s*site\s+for\s+(?:a|our|the|my)\s+caf[eé]\b/i, title: 'Café Website' },
    { re: /\bhotel\s+web\s*site\b|\bweb\s*site\s+for\s+(?:a|our|the|my)\s+hotel\b/i, title: 'Hotel Website' },
    { re: /\b(?:bakery|salon|gym|clinic|dental|hospital|school|agency|law\s+firm|real\s+estate)\b.{0,30}\b(?:web\s*site|app)\b|\b(?:web\s*site|app)\b.{0,30}\b(?:bakery|salon|gym|clinic|dental|hospital|school|agency|law\s+firm|real\s+estate)\b/i, title: null },
    { re: /\be-?commerce\s+(?:site|store|website|platform)\b|\bonline\s+store\b/i, title: 'E-Commerce Store' },
    { re: /\bportfolio\s+(?:site|website)\b/i, title: 'Portfolio Website' },
    { re: /\blanding\s+page\b/i, title: 'Landing Page' },
    { re: /\b(?:mobile|ios|android)\s+app\b/i, title: 'Mobile Application' },
    { re: /\bsaas\s+(?:platform|dashboard|app|web\s*app)\b/i, title: 'SaaS Application' },
    { re: /\b(?:admin\s+)?dashboard\b/i, title: 'Dashboard Project' },
    { re: /\bweb\s+(?:app|application)\b/i, title: 'Web Application' },
    { re: /\bweb\s*site\b/i, title: 'Website Project' },
    { re: /\b(?:brand\s+identity|logo\s+design|logo)\b/i, title: 'Branding / Logo Project' },
    { re: /\b(?:rest\s+api|backend\s+api|api)\b/i, title: 'API Development Project' },
  ];

  for (const p of patterns) {
    const m = text.match(p.re);
    if (m) {
      if (p.title) return p.title;
      const domainWord = m[0].match(/\b(bakery|salon|gym|clinic|dental|hospital|school|agency|law\s+firm|real\s+estate)\b/i)?.[0];
      const kindWord = /\bapp\b/i.test(m[0]) ? 'App' : 'Website';
      if (domainWord) {
        return `${domainWord.replace(/\b\w/g, (c) => c.toUpperCase())} ${kindWord}`;
      }
    }
  }

  // Fallback: first short subject words (no invented nouns)
  const words = text.replace(/[^\w\s-]/g, ' ').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Untitled Project Brief';
  const snippet = words.slice(0, 5).join(' ');
  return snippet.length > 42 ? `${snippet.slice(0, 42).trim()}…` : snippet;
}

function dedupeByKey(arr, keyFn) {
  const seen = new Set();
  return arr.filter((item) => {
    const k = keyFn(item).toLowerCase().trim();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function verifyQuoteInText(text, quote) {
  if (!quote || typeof quote !== 'string') return '';
  if (text.includes(quote)) return quote;
  const idx = text.toLowerCase().indexOf(quote.toLowerCase());
  if (idx !== -1) return text.slice(idx, idx + quote.length);
  return '';
}

function buildGeneratedBrief({ projectTitle, confirmed, unclear, missing, conflicts, text }) {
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

  const designItems = constraints.filter((c) => c.subtype === 'Design' || c.subtype === 'Audience');
  const techItems = constraints.filter((c) => c.subtype === 'Tech' || c.subtype === 'Hosting' || c.subtype === 'PageCount' || c.subtype === 'Budget');
  const acceptanceItems = constraints.filter((c) => c.subtype === 'Acceptance');

  const bulletList = (items, mapFn) =>
    items.length > 0 ? items.map((i) => `• ${mapFn(i)}`).join('\n') : 'To be confirmed';

  const overviewParts = [];
  if (deliverables.length > 0) {
    overviewParts.push(
      `This brief covers confirmed requirements for ${projectTitle}: ${deliverables
        .map((d) => d.requirement.toLowerCase())
        .join(', ')}.`
    );
  } else {
    overviewParts.push(
      `Project scope for ${projectTitle} based strictly on explicitly stated information in the client request. Specific deliverables remain to be confirmed.`
    );
  }
  const audience = constraints.find((c) => c.subtype === 'Audience');
  if (audience) {
    overviewParts.push(`Target audience noted: ${audience.requirement}.`);
  }
  if (unclear.length > 0 || missing.length > 0) {
    overviewParts.push(
      `All unstated or ambiguous details (${unclear.length} unclear, ${missing.length} missing) remain marked as "To be confirmed" and are not treated as commitments.`
    );
  }

  // Objectives strictly from stated goals / outcomes (do not invent KPIs!)
  const goalMatch = findExactQuote(
    text,
    /\b(?:goal is to|aim(?:s|ing)? to|objective is to|want(?:s)? to|so that|in order to|help(?:s)? (?:users|customers))\s+[^.!?\n]{8,120}/i
  );
  const objectives = goalMatch
    ? `• ${goalMatch.quote.trim()} (stated in client request)\n• Additional measurable business objectives: To be confirmed`
    : 'To be confirmed';

  const confirmedDeliverablesText = bulletList(deliverables, (d) => `${d.requirement} (Evidence: "${d.quote}")`);
  const confirmedFeaturesText = bulletList(features, (f) => `${f.requirement} (Evidence: "${f.quote}")`);

  const designText =
    designItems.length > 0
      ? bulletList(designItems, (d) => `${d.requirement} (Evidence: "${d.quote}")`)
      : 'To be confirmed';

  const techText =
    techItems.length > 0
      ? bulletList(techItems, (t) => `${t.requirement} (Evidence: "${t.quote}")`)
      : 'To be confirmed';

  const clientRespText =
    clientResps.length > 0
      ? bulletList(clientResps, (r) => `${r.requirement} (Evidence: "${r.quote}")`)
      : 'To be confirmed';

  const devRespLines = [];
  if (devResps.length > 0) {
    devResps.forEach((r) => devRespLines.push(`• ${r.requirement} (Evidence: "${r.quote}")`));
  }
  if (deliverables.length > 0) {
    devRespLines.push(`• Deliver confirmed deliverable(s): ${deliverables.map((d) => d.requirement).join(', ')}`);
  }
  if (features.length > 0) {
    devRespLines.push(`• Implement confirmed feature(s) once specifications are clarified: ${features.map((f) => f.requirement).join(', ')}`);
  }
  const devRespText = devRespLines.length > 0 ? devRespLines.join('\n') : 'To be confirmed';

  const timelineText =
    deadlines.length > 0
      ? bulletList(deadlines, (d) => `${d.requirement} (Evidence: "${d.quote}")`)
      : 'To be confirmed';

  const acceptanceText =
    acceptanceItems.length > 0
      ? bulletList(acceptanceItems, (a) => `${a.requirement} (Evidence: "${a.quote}")`)
      : 'To be confirmed';

  const tbcLines = [];
  unclear.forEach((u) => tbcLines.push(`• [Unclear] ${u.statement} — "${u.quote}"`));
  missing.forEach((m) => tbcLines.push(`• [Missing] ${m.field} — ${m.reason}`));
  conflicts.forEach((c) => tbcLines.push(`• [Conflict] ${c.title}: ${c.description}`));
  const tbcText = tbcLines.length > 0 ? tbcLines.join('\n') : 'None identified — review with client before sign-off.';

  // Combined legacy keys + full 11-section structure matching spec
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
    // Compatibility summary fields requested in sample schema
    requirements: `Deliverables:\n${confirmedDeliverablesText}\n\nFeatures:\n${confirmedFeaturesText}\n\nDesign:\n${designText}\n\nTechnical:\n${techText}`,
    responsibilities: `Client Responsibilities:\n${clientRespText}\n\nDeveloper Responsibilities:\n${devRespText}`,
  };
}

export function generateClarificationQuestions({ unclear = [], missing = [], conflicts = [], variant = 0 }) {
  const questions = [];
  const usedTopics = new Set();

  const addQuestion = (qText, priority, topic, reason, impact) => {
    const key = topic.toLowerCase();
    if (!qText || usedTopics.has(key)) return;
    usedTopics.add(key);
    questions.push({
      id: `q-${questions.length + 1}`,
      question: qText,
      priority,
      topic,
      reason,
      impact,
      answered: false,
    });
  };

  // Conflicts are always High priority
  for (const conflict of conflicts) {
    const qText =
      variant % 2 === 0
        ? `We noticed a potential conflict regarding ${conflict.title.toLowerCase()} (${conflict.description}). Which priority should take precedence?`
        : `Could you clarify how to resolve: ${conflict.title.toLowerCase()}? Understanding the trade-off will keep scope and timeline realistic.`;
    addQuestion(qText, 'High', `conflict:${conflict.title}`, conflict.description, 'Scope & Cost');
  }

  // Unclear / vague items (from actual phrases)
  for (const u of unclear) {
    const pick = (arr) => arr[variant % arr.length];
    let qText = '';
    if (Array.isArray(u.questionVariants) && u.questionVariants.length > 0) {
      qText = pick(u.questionVariants).replace(/\{quote\}/g, u.quote);
    } else {
      qText =
        variant % 2 === 0
          ? `Could you clarify what you mean by "${u.quote}"? ${u.clarify || u.reason}`
          : `Regarding "${u.quote}", what specific outcome or requirement should we plan for?`;
    }
    const impact =
      u.priority === 'High'
        ? 'Timeline & Scope'
        : u.priority === 'Medium'
        ? 'Scope & UX'
        : 'Visual Design';
    addQuestion(qText, u.priority || 'Medium', `unclear:${u.phrase || u.statement}`, u.reason, impact);
  }

  // Missing items
  const missingQuestionMap = {
    'Project deadline / launch date': [
      'What is the expected project completion or target launch date (and are there any milestone deadlines)?',
      'By which exact date do you need this live, and do you have intermediate review milestones in mind?',
    ],
    'Number of pages or screens': [
      'How many pages (or app screens) should the project contain, and could you list each one?',
      'What is the exact page/screen list required for launch?',
    ],
    'Budget / commercial scope': [
      'What is your target budget range for this project so we can propose the right scope and phasing?',
      'Do you have an approved budget ceiling or preferred engagement model (fixed fee vs. phased milestones)?',
    ],
    'Target audience': [
      'Who is the primary target audience, and what key action should they take on arrival?',
      'Which customer segments will use this most frequently (e.g. mobile diners, B2B buyers, returning members)?',
    ],
    'Required content & copywriting': [
      'Will you provide all website/app copy and text content, or should copywriting be included in our scope?',
      'Who is responsible for writing, editing, and approving the final text content?',
    ],
    'Brand assets & imagery': [
      'Will you provide all images, photography, icons, and brand guidelines (beyond anything already noted)?',
      'Do you already have licensed photos, brand fonts, and logos ready to hand over?',
    ],
    'Mobile responsiveness expectations': [
      'Do you require full mobile and tablet responsiveness, and are there specific devices or browsers we must support?',
      'Should the experience be designed mobile-first, desktop-first, or equally prioritised across mobile, tablet, and desktop?',
    ],
    'Hosting, domain & deployment': [
      'Who will handle domain registration, hosting setup, SSL, and ongoing server costs?',
      'Do you already have a hosting platform/domain provider, or should deployment infrastructure be included in scope?',
    ],
    'Technical constraints / platform': [
      'Are there any required platforms, CMS preferences, tech stacks, or existing systems we must integrate with?',
      'Do you have technical preferences (e.g. WordPress, Shopify, custom React/Node build) or existing infrastructure constraints?',
    ],
    'Final approval / acceptance criteria': [
      'What criteria will you use to review, approve, and sign off on the completed project (including revision rounds)?',
      'How should we define project completion — which tests, sign-offs, and handover items mark it done?',
    ],
    'Maintenance & post-launch support': [
      'Will you need ongoing maintenance, updates, backups, or support after launch?',
      'After handover, will your team manage updates internally or should we include a post-launch support plan?',
    ],
    'Design expectations / references': [
      'Do you have a preferred colour palette, font style, or 2–3 reference sites you would like us to follow?',
      'Are there any existing brand guidelines or visual references that should guide the design?',
    ],
    'Booking workflow & payments': [
      'Should online booking include payments/deposits, automated confirmations, or simple booking submissions?',
      'What rules should booking follow (table/slot capacity, lead time, cancellation policy, confirmation emails)?',
    ],
  };

  for (const m of missing) {
    const variants = missingQuestionMap[m.field];
    const qText = variants
      ? variants[variant % variants.length]
      : variant % 2 === 0
      ? `Could you specify details for "${m.field}"? (${m.reason})`
      : `We didn't see "${m.field}" in your request — what should we plan for here?`;
    addQuestion(qText, m.priority || 'Medium', `missing:${m.field}`, m.reason, m.impact || 'Scope');
  }

  // Sort High -> Medium -> Low
  const order = { High: 0, Medium: 1, Low: 2 };
  questions.sort((a, b) => (order[a.priority] ?? 2) - (order[b.priority] ?? 2));
  return questions.map((q, idx) => ({ ...q, id: `q-${idx + 1}`, order: idx + 1 }));
}

export function analyseWithRules(rawText) {
  const text = rawText.trim();
  const sentences = splitSentences(text);
  const confirmed = [];
  const unclear = [];
  const vaguePhrases = [];
  const conflicts = [];
  const missing = [];

  // 1. Deliverables (Confirmed)
  for (const dp of DELIVERABLE_PATTERNS) {
    const m = findExactQuote(text, dp.regex);
    if (m) {
      confirmed.push({
        id: `c-${confirmed.length + 1}`,
        requirement: dp.label,
        quote: verifyQuoteInText(text, m.quote) || m.quote,
        category: 'Deliverable',
      });
    }
  }

  // 2. Features (Confirmed)
  for (const fp of FEATURE_PATTERNS) {
    const m = findExactQuote(text, fp.regex);
    if (m) {
      confirmed.push({
        id: `c-${confirmed.length + 1}`,
        requirement: fp.label,
        quote: verifyQuoteInText(text, m.quote) || m.quote,
        category: 'Feature',
      });
    }
  }

  // 3. Responsibilities (Client vs Developer) — split carefully across sentences
  const clientRespPatterns = [
    /\b(?:i|we|our\s+team|the\s+client|client)\s+(?:will|can|shall|'ll)\s+(?:provide|supply|send|share|give|handle|write|deliver|upload|cover|manage|host|buy|register)[^,.;!?\n]{2,90}/gi,
    /\b(?:already\s+have)\s+(?:a\s+|the\s+|our\s+)?(?:logo|brand\s+guidelines?|copy|content|photos?|images?|domain|hosting|designs?|figma|wireframes?)[^,.;!?\n]{0,60}/gi,
    /\b(?:provided|supplied|handled|managed)\s+by\s+(?:us|me|the\s+client|client|our\s+team)[^,.;!?\n]{0,40}/gi,
  ];
  for (const re of clientRespPatterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const q = m[0].trim();
      confirmed.push({
        id: `c-${confirmed.length + 1}`,
        requirement: `Client responsibility: ${q.charAt(0).toUpperCase()}${q.slice(1)}`,
        quote: verifyQuoteInText(text, q) || q,
        category: 'Responsibility',
        owner: 'Client',
      });
    }
  }

  const devRespPatterns = [
    /\b(?:you|developer|agency|freelancer|designer|team)\s+(?:will|should|must|need\s+to|to)\s+(?:build|design|develop|create|deploy|host|maintain|write|handle|manage|set\s+up|configure|provide|integrate)[^,.;!?\n]{2,90}/gi,
  ];
  for (const re of devRespPatterns) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const q = m[0].trim();
      confirmed.push({
        id: `c-${confirmed.length + 1}`,
        requirement: `Developer responsibility: ${q.charAt(0).toUpperCase()}${q.slice(1)}`,
        quote: verifyQuoteInText(text, q) || q,
        category: 'Responsibility',
        owner: 'Developer',
      });
    }
  }

  // 4. Explicit Deadlines (exact dates / durations — NOT vague words like "quickly")
  const explicitDeadlineRegexes = [
    /\b(?:target\s+launch\s+date|launch\s+date|completion\s+date|delivery\s+date|due\s+date|go[- ]live(?:\s+date)?|deadline|no\s+later\s+than|by|before|due(?:\s+on)?|launch(?:\s+on|\s+by)?)(?:\s+is|\s*[:\-])?\s+(?:\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{1,2}(?:st|nd|rd|th)?\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*(?:,?\s+\d{4})?|q[1-4]\s+\d{4}|end\s+of\s+(?:this\s+|next\s+)?(?:week|month|quarter|year|q[1-4])|next\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month))/gi,
    /\b(?:within|in)\s+(?:\d+|one|two|three|four|five|six|eight|ten|twelve)\s+(?:days?|weeks?|months?)\b/gi,
    /\b\d{4}-\d{2}-\d{2}\b/g,
  ];
  const foundDeadlines = [];
  for (const re of explicitDeadlineRegexes) {
    let m;
    while ((m = re.exec(text)) !== null) {
      const q = m[0].trim();
      foundDeadlines.push(q);
      confirmed.push({
        id: `c-${confirmed.length + 1}`,
        requirement: `Timeline / deadline: ${q}`,
        quote: verifyQuoteInText(text, q) || q,
        category: 'Deadline',
      });
    }
  }

  // 5. Explicit Constraints: Page count, Budget, Tech stack, Hosting, Audience, Design specs, Acceptance
  const pageCountMatch = text.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)[- ]?(?:page|pages|screen|screens)\b/gi);
  if (pageCountMatch) {
    for (const pc of pageCountMatch) {
      confirmed.push({
        id: `c-${confirmed.length + 1}`,
        requirement: `Explicit page/screen count: ${pc}`,
        quote: verifyQuoteInText(text, pc) || pc,
        category: 'Constraint',
        subtype: 'PageCount',
      });
    }
  }

  const budgetRegex = /(?:budget(?:\s+(?:is|of|around|approx(?:imately)?|max(?:imum)?|up\s+to))?\s*[:\-]?\s*)?(?:[$€£₹]|usd|eur|gbp|inr)\s?\d[\d,]*(?:\.\d{1,2})?(?:\s*[kKmM])?(?:\s*(?:[-–]|to)\s*(?:[$€£₹]|usd|eur|gbp|inr)?\s?\d[\d,]*(?:\.\d{1,2})?(?:\s*[kKmM])?)?|\b\d[\d,]*(?:\.\d{1,2})?\s*(?:usd|eur|gbp|inr|dollars?|euros?|pounds?|rupees?)\b/gi;
  const foundBudgets = [];
  let bm;
  while ((bm = budgetRegex.exec(text)) !== null) {
    const q = bm[0].trim();
    foundBudgets.push(q);
    confirmed.push({
      id: `c-${confirmed.length + 1}`,
      requirement: `Budget constraint: ${q}`,
      quote: verifyQuoteInText(text, q) || q,
      category: 'Constraint',
      subtype: 'Budget',
    });
  }

  const foundTech = [];
  let tm;
  while ((tm = TECH_TERMS.exec(text)) !== null) {
    const q = tm[0].trim();
    if (!foundTech.some((x) => x.toLowerCase() === q.toLowerCase())) {
      foundTech.push(q);
      confirmed.push({
        id: `c-${confirmed.length + 1}`,
        requirement: `Technology / platform specified: ${q}`,
        quote: verifyQuoteInText(text, q) || q,
        category: 'Constraint',
        subtype: 'Tech',
      });
    }
  }

  const audienceMatch = findExactQuote(
    text,
    /\b(?:target\s+audience\s+(?:is|:)\s*[^.!?\n]{3,70}|for\s+(?:local\s+)?(?:families|students|diners|customers|small\s+businesses|startups|enterprise(?:s)?|freelancers|developers|designers|patients|parents|kids|children|seniors|b2b|b2c|gen\s*z|tourists|shoppers|members|teachers)[^,.;!?\n]{0,40}|aimed\s+at\s+[^,.;!?\n]{3,60}|targeting\s+[^,.;!?\n]{3,60})/i
  );
  if (audienceMatch) {
    confirmed.push({
      id: `c-${confirmed.length + 1}`,
      requirement: `Target audience: ${audienceMatch.quote.trim()}`,
      quote: verifyQuoteInText(text, audienceMatch.quote.trim()) || audienceMatch.quote.trim(),
      category: 'Constraint',
      subtype: 'Audience',
    });
  }

  const hostingMatch = findExactQuote(
    text,
    /\b(?:host(?:ed|ing)?\s+(?:on|by|with|in)\s+[^,.;!?\n]{2,50}|deploy(?:ed|ment)?\s+(?:to|on)\s+[^,.;!?\n]{2,50}|self[- ]hosted|our\s+own\s+server|we\s+(?:will|already)\s+(?:have|handle|manage)\s+(?:the\s+)?(?:domain|hosting)[^,.;!?\n]{0,40}|client\s+handles?\s+hosting)\b/i
  );
  if (hostingMatch) {
    confirmed.push({
      id: `c-${confirmed.length + 1}`,
      requirement: `Hosting / deployment: ${hostingMatch.quote.trim()}`,
      quote: verifyQuoteInText(text, hostingMatch.quote.trim()) || hostingMatch.quote.trim(),
      category: 'Constraint',
      subtype: 'Hosting',
    });
  }

  const designSpecMatch = findExactQuote(
    text,
    /\b(?:colou?r\s+palette[^,.;!?\n]{2,60}|brand\s+guidelines?[^,.;!?\n]{0,50}|primary\s+colou?r[^,.;!?\n]{2,40}|hex\s*#[0-9a-f]{3,6}|#[0-9a-f]{6}|font[s]?\s*[:\-]?\s*(?:inter|roboto|plus\s+jakarta\s+sans|poppins|montserrat|lora|playfair)[^,.;!?\n]{0,30}|reference\s+(?:site|sites|website|websites|url)[^,.;!?\n]{0,80})/i
  );
  if (designSpecMatch) {
    confirmed.push({
      id: `c-${confirmed.length + 1}`,
      requirement: `Design specification: ${designSpecMatch.quote.trim()}`,
      quote: verifyQuoteInText(text, designSpecMatch.quote.trim()) || designSpecMatch.quote.trim(),
      category: 'Constraint',
      subtype: 'Design',
    });
  }

  const acceptanceMatch = findExactQuote(
    text,
    /\b(?:acceptance\s+criteria[^.!?\n]{2,120}|definition\s+of\s+done[^.!?\n]{2,120}|approved\s+when[^.!?\n]{2,100}|sign[- ]off\s+(?:when|after|by|requires?)[^.!?\n]{2,100}|project\s+is\s+(?:complete|done)\s+when[^.!?\n]{2,100}|lighthouse\s+score[^,.;!?\n]{1,40}|passes?\s+(?:qa|uat|all\s+tests)[^,.;!?\n]{0,50})/i
  );
  if (acceptanceMatch) {
    confirmed.push({
      id: `c-${confirmed.length + 1}`,
      requirement: `Approval / acceptance criteria: ${acceptanceMatch.quote.trim()}`,
      quote: verifyQuoteInText(text, acceptanceMatch.quote.trim()) || acceptanceMatch.quote.trim(),
      category: 'Constraint',
      subtype: 'Acceptance',
    });
  }

  // Fallback: if nothing was extracted yet from a very short/unusual request, capture verbatim intent
  if (confirmed.length === 0 && text.length > 0) {
    const coreSentence = sentences[0]?.text || text.slice(0, 120);
    confirmed.push({
      id: 'c-1',
      requirement: 'Stated request subject (details require clarification)',
      quote: verifyQuoteInText(text, coreSentence) || text.slice(0, 120),
      category: 'Deliverable',
    });
  }

  const dedupedConfirmed = dedupeByKey(confirmed, (c) => `${c.category}:${c.requirement}`).map((c, idx) => ({
    ...c,
    id: `c-${idx + 1}`,
  }));

  // 6. Smart Ambiguity / Vague Phrase Detection
  for (const v of VAGUE_LEXICON) {
    const m = findExactQuote(text, v.pattern);
    if (m) {
      const exactQuote = verifyQuoteInText(text, m.quote) || m.quote;
      const context = findSentenceForIndex(sentences, m.index, text, exactQuote);
      vaguePhrases.push({
        id: `v-${vaguePhrases.length + 1}`,
        phrase: v.phrase,
        quote: exactQuote,
        context,
        reason: v.reason,
        clarify: v.clarify,
        priority: v.priority,
      });
      unclear.push({
        id: `u-${unclear.length + 1}`,
        statement: `Vague term: "${exactQuote}"`,
        phrase: v.phrase,
        quote: exactQuote,
        reason: `${v.reason} Suggested clarification: ${v.clarify}`,
        clarify: v.clarify,
        priority: v.priority,
        questionVariants: v.questionVariants,
        type: 'vague',
      });
    }
  }

  // 7. Ambiguous feature scope detection
  for (const fa of FEATURE_AMBIGUITIES) {
    const m = findExactQuote(text, fa.pattern);
    if (m && !(fa.skipIf && fa.skipIf.test(text))) {
      const exactQuote = verifyQuoteInText(text, m.quote) || m.quote;
      unclear.push({
        id: `u-${unclear.length + 1}`,
        statement: fa.statement,
        phrase: fa.id,
        quote: exactQuote,
        reason: fa.reason,
        clarify: fa.reason,
        priority: fa.priority,
        questionVariants: fa.questionVariants,
        type: 'scope',
      });
    }
  }

  const dedupedUnclear = dedupeByKey(unclear, (u) => `${u.statement}:${u.quote}`).map((u, idx) => ({
    ...u,
    id: `u-${idx + 1}`,
  }));

  // 8. Conflict Detection
  const hasSimpleOrStatic = /\b(?:simple|basic|minimal|static\s+(?:site|website|html)|brochure\s+(?:site|website)|no\s+backend)\b/i.test(text);
  const complexFeatureMatches = [
    /\b(?:online\s+booking|reservations?|scheduling)\b/i.test(text) ? 'online booking' : null,
    /\b(?:payments?|checkout|subscriptions?|stripe|paypal|razorpay)\b/i.test(text) ? 'payments' : null,
    /\b(?:login|user\s+accounts?|authentication|roles?)\b/i.test(text) ? 'user accounts' : null,
    /\b(?:admin\s+panel|dashboard|cms|database)\b/i.test(text) ? 'admin/backend data' : null,
    /\b(?:multi[- ]?language|multilingual)\b/i.test(text) ? 'multi-language support' : null,
    /\b(?:real[- ]?time|live\s+chat|websocket)\b/i.test(text) ? 'real-time features' : null,
  ].filter(Boolean);

  if (/\b(?:static\s+(?:site|website|html)|no\s+backend)\b/i.test(text) && complexFeatureMatches.length > 0) {
    conflicts.push({
      id: 'cf-1',
      title: 'Static site vs. dynamic functionality',
      description: `The request mentions a static/no-backend setup alongside dynamic features (${complexFeatureMatches.join(', ')}), which typically require a backend or third-party service.`,
      quotes: [
        findExactQuote(text, /\b(?:static\s+(?:site|website|html)|no\s+backend)\b/i)?.quote,
      ].filter(Boolean),
    });
  } else if (hasSimpleOrStatic && complexFeatureMatches.length >= 2) {
    conflicts.push({
      id: `cf-${conflicts.length + 1}`,
      title: '"Simple/minimal" wording vs. multi-feature scope',
      description: `The request describes the project as simple/basic/minimal yet asks for ${complexFeatureMatches.join(', ')}. Clarify MVP priorities versus phase-2 features.`,
      quotes: [
        findExactQuote(text, /\b(?:simple|basic|minimal)\b/i)?.quote,
      ].filter(Boolean),
    });
  }

  if (/\b(?:no\s+login|without\s+login|no\s+accounts?)\b/i.test(text) && /\b(?:user\s+profile|dashboard|saved\s+orders|member\s+portal|account\s+settings)\b/i.test(text)) {
    conflicts.push({
      id: `cf-${conflicts.length + 1}`,
      title: 'No-login requirement vs. personalised account features',
      description: 'The request rules out login/accounts while also asking for features that typically depend on user identification.',
      quotes: [
        findExactQuote(text, /\b(?:no\s+login|without\s+login|no\s+accounts?)\b/i)?.quote,
        findExactQuote(text, /\b(?:user\s+profile|dashboard|saved\s+orders|member\s+portal|account\s+settings)\b/i)?.quote,
      ].filter(Boolean),
    });
  }

  if (/\b(?:low[- ]?cost|cheap|tiny\s+budget|very\s+low\s+budget|minimal\s+budget|under\s+[$€£₹]\s?[1-5]00)\b/i.test(text) && complexFeatureMatches.length >= 2) {
    conflicts.push({
      id: `cf-${conflicts.length + 1}`,
      title: 'Tight budget expectation vs. complex feature scope',
      description: `Low-budget language conflicts with multiple dynamic requirements (${complexFeatureMatches.join(', ')}). Confirm phased MVP scope or realistic budget.`,
      quotes: [
        findExactQuote(text, /\b(?:low[- ]?cost|cheap|tiny\s+budget|very\s+low\s+budget|minimal\s+budget|under\s+[$€£₹]\s?[1-5]00)\b/i)?.quote,
      ].filter(Boolean),
    });
  }

  if (/\b(?:tomorrow|tonight|in\s+1\s+day|within\s+24\s+hours?|in\s+2\s+days?|asap|immediately)\b/i.test(text) && complexFeatureMatches.length >= 2) {
    conflicts.push({
      id: `cf-${conflicts.length + 1}`,
      title: 'Urgent timeline vs. complex deliverables',
      description: `Urgent turnaround language appears alongside ${complexFeatureMatches.join(', ')}, which typically needs scoping, design, QA, and deployment time.`,
      quotes: [
        findExactQuote(text, /\b(?:tomorrow|tonight|in\s+1\s+day|within\s+24\s+hours?|in\s+2\s+days?|asap|immediately)\b/i)?.quote,
      ].filter(Boolean),
    });
  }

  const uniqueDeadlines = [...new Set(foundDeadlines.map((d) => d.toLowerCase()))];
  if (uniqueDeadlines.length >= 2) {
    conflicts.push({
      id: `cf-${conflicts.length + 1}`,
      title: 'Multiple timeline statements found',
      description: `More than one deadline/timeline phrase appears (${foundDeadlines.slice(0, 3).join(' / ')}). Confirm whether they represent separate milestones or a contradiction.`,
      quotes: foundDeadlines.slice(0, 3),
    });
  }

  const uniqueBudgets = [...new Set(foundBudgets.map((b) => b.toLowerCase()))];
  if (uniqueBudgets.length >= 2) {
    conflicts.push({
      id: `cf-${conflicts.length + 1}`,
      title: 'Multiple budget figures mentioned',
      description: `More than one budget figure appears (${foundBudgets.slice(0, 3).join(' / ')}). Confirm the final approved budget.`,
      quotes: foundBudgets.slice(0, 3),
    });
  }

  if (/\b(?:provide\s+everything|all\s+content\s+provided|we\s+have\s+everything)\b/i.test(text) && /\b(?:write\s+(?:the\s+)?copy|create\s+(?:the\s+)?content|source\s+(?:the\s+)?images|design\s+(?:a\s+)?logo)\b/i.test(text)) {
    conflicts.push({
      id: `cf-${conflicts.length + 1}`,
      title: 'Overlapping content responsibility',
      description: 'The request says the client will provide everything while also asking the developer/designer to produce copy, images, or logo assets.',
      quotes: [
        findExactQuote(text, /\b(?:provide\s+everything|all\s+content\s+provided|we\s+have\s+everything)\b/i)?.quote,
        findExactQuote(text, /\b(?:write\s+(?:the\s+)?copy|create\s+(?:the\s+)?content|source\s+(?:the\s+)?images|design\s+(?:a\s+)?logo)\b/i)?.quote,
      ].filter(Boolean),
    });
  }

  // 9. Missing Information Checks (only flag items genuinely absent!)
  const checkMissing = (condition, field, reason, priority, impact) => {
    if (condition) {
      missing.push({
        id: `m-${missing.length + 1}`,
        field,
        reason,
        priority,
        impact,
      });
    }
  };

  const hasPagesCount = Boolean(pageCountMatch) || /\b(?:single[- ]page|one[- ]page|multi[- ]page)\b/i.test(text);
  const hasAudience = Boolean(audienceMatch) || /\b(?:customers|users|patients|diners|students|clients|b2b|b2c)\b.{0,20}\b(?:who|age|in\s+[A-Z])/i.test(text);
  const hasCopyInfo = /\b(?:copy|copywriting|written\s+content|all\s+text|text\s+content|menu\s+items?|content\s+(?:is\s+ready|provided|included|will\s+be\s+provided)|provide\s+all\s+content|provide\s+everything|write\s+the\s+copy)\b/i.test(text);
  const hasLogoOnly = /\blogo\b/i.test(text) && !/\b(?:images?|photos?|photography|brand\s+guidelines?|media|videos?|all\s+assets)\b/i.test(text);
  const hasAssetsInfo = /\b(?:images?|photos?|photography|brand\s+guidelines?|visual\s+assets|all\s+assets|illustrations?|icons?)\b/i.test(text);
  const hasResponsive = /\b(?:mobile\s+responsiv|responsive|mobile[- ]first|works?\s+on\s+mobile|desktop\s+and\s+mobile|tablet|ios\s+and\s+android|web\s+only|desktop\s+only)\b/i.test(text);
  const hasHosting = Boolean(hostingMatch) || /\b(?:domain|hosting|vercel|netlify|aws|cpanel|server|cloudflare|shopify|wix|squarespace|webflow)\b/i.test(text);
  const hasBudget = foundBudgets.length > 0 || /\b(?:fixed\s+price|hourly\s+rate|t&m|time\s+and\s+materials|retainer)\b/i.test(text);
  const hasDeadline = foundDeadlines.length > 0;
  const hasTech = foundTech.length > 0 || /\b(?:tech\s+stack|no\s+tech\s+preference|developer'?s?\s+choice|any\s+stack)\b/i.test(text);
  const hasApproval = Boolean(acceptanceMatch);
  const hasMaintenance = /\b(?:maintenance|post[- ]launch|ongoing\s+support|retainer|sla|updates?\s+after\s+launch|no\s+maintenance|handover\s+only)\b/i.test(text);
  const hasDesignDirection = Boolean(designSpecMatch) || /\b(?:figma|mockup|wireframe|brand\s+book|design\s+system)\b/i.test(text);
  const isWebsiteOrApp = /\b(?:web\s*site|web\s*app|app|store|portal|platform|dashboard|landing\s+page)\b/i.test(text);

  checkMissing(
    isWebsiteOrApp && !hasPagesCount,
    'Number of pages or screens',
    'No explicit page or screen count is stated, making effort estimation inaccurate.',
    'High',
    'Scope & Cost'
  );
  checkMissing(
    !hasDeadline,
    'Project deadline / launch date',
    'No calendar date, milestone, or delivery timeframe is specified.',
    'High',
    'Timeline'
  );
  checkMissing(
    !hasBudget,
    'Budget / commercial scope',
    'No budget range, ceiling, or billing model is stated in the request.',
    'High',
    'Cost & Scope'
  );
  checkMissing(
    !hasAudience,
    'Target audience',
    'Primary users, demographics, or customer needs are not explicitly defined.',
    'Medium',
    'UX & Conversion'
  );
  checkMissing(
    !hasCopyInfo,
    'Required content & copywriting',
    'It is unclear who writes, edits, and supplies final text/copy (e.g. menu items, headings, legal text).',
    'Medium',
    'Timeline & Scope'
  );
  checkMissing(
    !hasAssetsInfo,
    'Brand assets & imagery',
    hasLogoOnly
      ? 'The client mentioned a logo, but photography, brand guidelines, fonts, and other visual assets are not assigned.'
      : 'Ownership of logo, photography, icons, fonts, and brand guidelines is not specified.',
    'Medium',
    'Timeline & Design'
  );
  checkMissing(
    isWebsiteOrApp && !hasResponsive,
    'Mobile responsiveness expectations',
    'Support across mobile phones, tablets, desktops, and target browsers is not stated.',
    'Medium',
    'Scope & QA'
  );
  checkMissing(
    !hasDesignDirection,
    'Design expectations / references',
    'No colour palette, typography, brand guidelines, or reference sites are provided.',
    'Low',
    'Visual Design'
  );
  checkMissing(
    isWebsiteOrApp && !hasHosting,
    'Hosting, domain & deployment',
    'Responsibility for domain registration, hosting provider, SSL, and deployment costs is missing.',
    'Medium',
    'Launch & Ops'
  );
  checkMissing(
    isWebsiteOrApp && !hasTech,
    'Technical constraints / platform',
    'No preferred tech stack, CMS, platform, or integration constraints are specified.',
    'Low',
    'Architecture'
  );
  checkMissing(
    !hasApproval,
    'Final approval / acceptance criteria',
    'No definition of done, testing gate, or revision-round limit is specified for project sign-off.',
    'High',
    'Delivery & Sign-off'
  );
  checkMissing(
    !hasMaintenance,
    'Maintenance & post-launch support',
    'Post-launch updates, backups, bug-fix window, and support ownership are not addressed.',
    'Low',
    'Post-Launch'
  );

  // Build project title
  const projectTitle = inferProjectTitle(text);

  // Build structured deliverable items & pending confirmation items
  const deliverableItems = dedupedConfirmed
    .filter((c) => c.category === 'Deliverable' || c.category === 'Feature')
    .map((c, idx) => ({
      id: `del-${idx + 1}`,
      text: c.requirement,
      checked: false,
      source: 'confirmed',
      quote: c.quote,
    }));

  // Also include explicit client asset integration if client said they will provide logo/assets
  const logoResp = dedupedConfirmed.find(
    (c) => c.category === 'Responsibility' && c.owner === 'Client' && /\blogo\b/i.test(c.quote)
  );
  if (logoResp && !deliverableItems.some((d) => /\blogo\b/i.test(d.text))) {
    deliverableItems.push({
      id: `del-${deliverableItems.length + 1}`,
      text: 'Logo integration (client-supplied)',
      checked: false,
      source: 'confirmed',
      quote: logoResp.quote,
    });
  }

  const pendingItems = [];
  dedupedUnclear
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
  missing.slice(0, 6).forEach((m, idx) => {
    pendingItems.push({
      id: `pend-m-${idx + 1}`,
      text: m.field,
      reason: m.reason,
      type: 'missing',
    });
  });

  const questions = generateClarificationQuestions({
    unclear: dedupedUnclear,
    missing,
    conflicts,
    variant: 0,
  });

  const generatedBrief = buildGeneratedBrief({
    projectTitle,
    confirmed: dedupedConfirmed,
    unclear: dedupedUnclear,
    missing,
    conflicts,
    text,
  });

  return {
    project_title: projectTitle,
    original_request: rawText,
    confirmed: dedupedConfirmed,
    unclear: dedupedUnclear.map(({ questionVariants, ...rest }) => rest),
    missing,
    vague_phrases: vaguePhrases,
    conflicts,
    deliverables: deliverableItems.map((d) => d.text),
    deliverable_items: deliverableItems,
    pending_items: pendingItems,
    questions,
    generated_brief: generatedBrief,
    // Keep internal variants for deterministic question regeneration without re-running everything
    _question_context: {
      unclear: dedupedUnclear,
      missing,
      conflicts,
    },
    analysis_engine: 'rule-based',
    engine_label: 'Rule-Based Analyser',
    engine_detail:
      'Generated transparently by BriefReady’s deterministic rule-based engine because no AI API key is configured on the server. Review all items before sharing.',
    disclaimer:
      'Automated analysis should always be reviewed by you before sending to a client. Never treat unconfirmed items as commitments.',
    analysed_at: new Date().toISOString(),
  };
}
