import express from 'express';
import cors from 'cors';
import { analyseWithRules, generateClarificationQuestions } from './analyser.js';
import {
  analyseWithAI,
  getAIStatus,
  redactSecrets,
  regenerateQuestionsWithAI,
} from './aiProvider.js';
import { detectScopeConflicts } from './conflictDetector.js';
import { computeReadinessScore } from '../shared/readiness.js';

export const SCHEMA_VERSION = '2.0';
export const MAX_REQUEST_LENGTH = 20000;

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:3001',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3001',
  'https://brief-ready-pi-six.vercel.app',
];

function getAllowedOrigins(extra = []) {
  const fromEnv = String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return new Set([
    ...DEFAULT_ALLOWED_ORIGINS,
    ...fromEnv,
    ...extra.map((s) => String(s).trim().replace(/\/+$/, '')),
  ]);
}

function sendSuccess(res, statusCode, data, engine = null) {
  return res.status(statusCode).json({
    ok: true,
    data,
    meta: {
      schema_version: SCHEMA_VERSION,
      timestamp: new Date().toISOString(),
      ...(engine ? { engine } : {}),
    },
  });
}

function sendError(res, statusCode, code, message) {
  return res.status(statusCode).json({
    ok: false,
    error: {
      code,
      message,
    },
    meta: {
      schema_version: SCHEMA_VERSION,
      timestamp: new Date().toISOString(),
    },
  });
}

/**
 * Lightweight zero-dependency sliding-window rate limiter per client IP.
 * Note: On serverless platforms (Vercel), state is per warm instance.
 */
function createRateLimiter({ max, windowMs }) {
  const hits = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const forwarded = req.headers['x-forwarded-for'];
    const ip =
      (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    const record = hits.get(ip);
    const active = record ? record.filter((ts) => now - ts < windowMs) : [];

    if (active.length >= max) {
      const oldest = active[0];
      const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
      res.setHeader('X-RateLimit-Limit', String(max));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.setHeader('Retry-After', String(retryAfterSec));
      return sendError(
        res,
        429,
        'RATE_LIMIT_EXCEEDED',
        `Too many requests. Please wait ${retryAfterSec} second(s) and try again.`
      );
    }

    active.push(now);
    hits.set(ip, active);

    // Opportunistic cleanup so the map stays small
    if (hits.size > 500) {
      for (const [k, list] of hits.entries()) {
        const fresh = list.filter((ts) => now - ts < windowMs);
        if (fresh.length === 0) hits.delete(k);
        else hits.set(k, fresh);
      }
    }

    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - active.length)));
    return next();
  };
}

function isValidObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function createApp(options = {}) {
  const app = express();
  const allowedOrigins = getAllowedOrigins(options.allowedOrigins || []);
  const rateLimitMax = Number(options.rateLimitMax ?? process.env.RATE_LIMIT_MAX) || 20;
  const rateLimitWindowMs =
    Number(options.rateLimitWindowMs ?? process.env.RATE_LIMIT_WINDOW_MS) || 60000;
  const aiAnalyser = options.analyseWithAI || analyseWithAI;
  const aiQuestionRegen = options.regenerateQuestionsWithAI || regenerateQuestionsWithAI;
  const statusProvider = options.getAIStatus || getAIStatus;

  // Baseline security headers
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // Strict CORS allowlist (allows same-origin / server-to-server requests with no Origin header)
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (allowedOrigins.has(normalized)) return callback(null, true);
        return callback(new Error('CORS_ORIGIN_DENIED'));
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    })
  );

  // Convert CORS rejections into clean consistent 403 JSON responses
  app.use((err, _req, res, next) => {
    if (err && err.message === 'CORS_ORIGIN_DENIED') {
      return sendError(
        res,
        403,
        'CORS_ORIGIN_DENIED',
        'Cross-origin request blocked: origin is not on the approved allowlist.'
      );
    }
    return next(err);
  });

  app.use(express.json({ limit: '100kb' }));

  // Handle malformed JSON or oversized body cleanly
  app.use((err, _req, res, next) => {
    if (err?.type === 'entity.too.large') {
      return sendError(
        res,
        413,
        'PAYLOAD_TOO_LARGE',
        'Request body exceeds the allowed size limit (100 KB).'
      );
    }
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return sendError(res, 400, 'INVALID_JSON', 'Request body must be valid JSON.');
    }
    return next(err);
  });

  const healthLimiter = createRateLimiter({ max: Math.max(60, rateLimitMax * 3), windowMs: rateLimitWindowMs });
  const analyseLimiter = createRateLimiter({ max: rateLimitMax, windowMs: rateLimitWindowMs });

  // Health & engine transparency endpoint (never exposes secrets)
  app.get('/api/health', healthLimiter, (_req, res) => {
    const status = statusProvider();
    return sendSuccess(
      res,
      200,
      {
        service: 'BriefReady API',
        status: 'healthy',
        engine: status,
      },
      status.label
    );
  });

  // Primary project brief analysis endpoint
  app.post('/api/analyse', analyseLimiter, async (req, res) => {
    if (!isValidObject(req.body)) {
      return sendError(res, 400, 'INVALID_BODY', 'Request body must be a JSON object.');
    }
    if (typeof req.body.text !== 'string') {
      return sendError(res, 400, 'INVALID_TEXT', 'Field "text" is required and must be a string.');
    }

    const rawText = req.body.text;
    const trimmed = rawText.trim();

    if (!trimmed) {
      return sendError(
        res,
        400,
        'EMPTY_INPUT',
        'Please paste a project request before clicking Analyse Request.'
      );
    }
    if (trimmed.length < 3) {
      return sendError(
        res,
        400,
        'INPUT_TOO_SHORT',
        'The request is too short to analyse. Please include at least a brief phrase.'
      );
    }
    if (trimmed.length > MAX_REQUEST_LENGTH) {
      return sendError(
        res,
        400,
        'INPUT_TOO_LONG',
        `Request exceeds maximum length of ${MAX_REQUEST_LENGTH.toLocaleString()} characters.`
      );
    }

    const aiStatus = statusProvider();

    if (aiStatus.configured) {
      try {
        const result = await aiAnalyser(rawText, options.aiOptions);
        return sendSuccess(res, 200, result, result.engine_label);
      } catch (err) {
        // Log sanitized reason server-side only; never expose internal details or API keys
        console.error('AI analysis failed; using rule-based fallback:', redactSecrets(err?.message));
        const fallback = analyseWithRules(rawText);
        fallback.ai_fallback = true;
        fallback.engine_detail =
          'The configured AI provider could not complete this request, so BriefReady transparently fell back to its deterministic rule-based analyser with EvidenceGuard quote verification.';
        return sendSuccess(res, 200, fallback, fallback.engine_label);
      }
    }

    const result = analyseWithRules(rawText);
    return sendSuccess(res, 200, result, result.engine_label);
  });

  // Regenerate prioritized client clarification questions
  app.post('/api/questions/regenerate', analyseLimiter, async (req, res) => {
    if (!isValidObject(req.body)) {
      return sendError(res, 400, 'INVALID_BODY', 'Request body must be a JSON object.');
    }

    const {
      original_request = '',
      confirmed = [],
      unclear = [],
      missing = [],
      conflicts = [],
      needs_review = [],
      variant = 1,
    } = req.body;

    if (typeof original_request !== 'string') {
      return sendError(res, 400, 'INVALID_TEXT', 'Field "original_request" must be a string.');
    }
    if (original_request.length > MAX_REQUEST_LENGTH) {
      return sendError(
        res,
        400,
        'INPUT_TOO_LONG',
        `original_request exceeds maximum length of ${MAX_REQUEST_LENGTH.toLocaleString()} characters.`
      );
    }
    if (
      !Array.isArray(confirmed) ||
      !Array.isArray(unclear) ||
      !Array.isArray(missing) ||
      !Array.isArray(conflicts)
    ) {
      return sendError(
        res,
        400,
        'INVALID_ARRAY',
        'Fields confirmed, unclear, missing, and conflicts must be arrays.'
      );
    }
    if (!original_request.trim() && unclear.length === 0 && missing.length === 0) {
      return sendError(
        res,
        400,
        'MISSING_CONTEXT',
        'Missing analysis context to regenerate questions.'
      );
    }

    const aiStatus = statusProvider();
    if (aiStatus.configured) {
      try {
        const questions = await aiQuestionRegen(
          { originalRequest: original_request, confirmed, unclear, missing, conflicts },
          options.aiOptions
        );
        const readiness = computeReadinessScore({
          confirmed,
          unclear,
          missing,
          conflicts,
          needs_review: Array.isArray(needs_review) ? needs_review : [],
          questions,
        });
        return sendSuccess(
          res,
          200,
          { questions, readiness, engine: aiStatus.label },
          aiStatus.label
        );
      } catch (err) {
        console.error('AI question regeneration failed; using rule-based fallback:', redactSecrets(err?.message));
      }
    }

    const safeConflicts = conflicts.length > 0 ? conflicts : detectScopeConflicts(original_request);
    const refreshed = analyseWithRules(original_request || 'project');
    const questions = generateClarificationQuestions({
      unclear: unclear.length > 0 ? unclear : refreshed.unclear,
      missing: missing.length > 0 ? missing : refreshed.missing,
      conflicts: safeConflicts,
      variant: Number(variant) || 1,
    });
    const readiness = computeReadinessScore({
      confirmed,
      unclear,
      missing,
      conflicts: safeConflicts,
      needs_review: Array.isArray(needs_review) ? needs_review : [],
      questions,
    });

    return sendSuccess(
      res,
      200,
      { questions, readiness, engine: 'Rule-Based Analyser' },
      'Rule-Based Analyser'
    );
  });

  // Consistent 404 for unknown API routes
  app.use('/api', (_req, res) => {
    return sendError(res, 404, 'NOT_FOUND', 'API endpoint not found.');
  });

  // Catch-all internal error handler (never leaks stack traces or secrets)
  app.use((err, _req, res, _next) => {
    console.error('Unhandled API error:', redactSecrets(err?.message));
    return sendError(
      res,
      500,
      'INTERNAL_ERROR',
      'An unexpected server error occurred. Please try again.'
    );
  });

  return app;
}
