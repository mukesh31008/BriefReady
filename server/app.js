import express from 'express';
import cors from 'cors';
import { analyseWithRules, generateClarificationQuestions } from './analyser.js';
import { analyseWithAI, getAIStatus, regenerateQuestionsWithAI } from './aiProvider.js';

const MAX_REQUEST_LENGTH = 20000;

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  // Health & engine transparency endpoint (never exposes secrets)
  app.get('/api/health', (_req, res) => {
    const status = getAIStatus();
    res.json({
      ok: true,
      service: 'BriefReady API',
      engine: status,
    });
  });

  // Primary project brief analysis endpoint
  app.post('/api/analyse', async (req, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const trimmed = rawText.trim();

    if (!trimmed) {
      return res.status(400).json({
        error: 'Please paste a project request before clicking Analyse Request.',
      });
    }
    if (trimmed.length < 3) {
      return res.status(400).json({
        error: 'The request is too short to analyse. Please include at least a brief phrase.',
      });
    }
    if (trimmed.length > MAX_REQUEST_LENGTH) {
      return res.status(400).json({
        error: `Request exceeds maximum length of ${MAX_REQUEST_LENGTH.toLocaleString()} characters.`,
      });
    }

    const aiStatus = getAIStatus();

    if (aiStatus.configured) {
      try {
        const result = await analyseWithAI(rawText);
        return res.json(result);
      } catch (err) {
        console.error('AI analysis failed, falling back to rule-based analyser:', err.message);
        const fallback = analyseWithRules(rawText);
        fallback.engine_detail = `AI provider returned an error, so BriefReady transparently fell back to its deterministic rule-based analyser. (${err.message})`;
        fallback.ai_fallback_reason = err.message;
        return res.json(fallback);
      }
    }

    const result = analyseWithRules(rawText);
    return res.json(result);
  });

  // Regenerate prioritized client clarification questions
  app.post('/api/questions/regenerate', async (req, res) => {
    const {
      original_request = '',
      confirmed = [],
      unclear = [],
      missing = [],
      conflicts = [],
      variant = 1,
    } = req.body || {};

    if (!original_request.trim() && unclear.length === 0 && missing.length === 0) {
      return res.status(400).json({ error: 'Missing analysis context to regenerate questions.' });
    }

    const aiStatus = getAIStatus();
    if (aiStatus.configured) {
      try {
        const questions = await regenerateQuestionsWithAI({
          originalRequest: original_request,
          confirmed,
          unclear,
          missing,
          conflicts,
        });
        if (questions.length > 0) {
          return res.json({ questions, engine: aiStatus.label });
        }
      } catch (err) {
        console.error('AI question regeneration failed, falling back to rule-based:', err.message);
      }
    }

    // Re-run deterministic extraction for fresh variant wording
    const refreshed = analyseWithRules(original_request || 'project');
    const questions = generateClarificationQuestions({
      unclear: refreshed._question_context?.unclear || unclear,
      missing: missing.length > 0 ? missing : refreshed.missing,
      conflicts: conflicts.length > 0 ? conflicts : refreshed.conflicts,
      variant: Number(variant) || 1,
    });

    return res.json({ questions, engine: 'Rule-Based Analyser' });
  });

  return app;
}
