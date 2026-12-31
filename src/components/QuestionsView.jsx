import React from 'react';
import {
  Copy,
  RefreshCw,
  CheckCircle2,
  Circle,
  Loader2,
  MessageSquareQuote,
} from 'lucide-react';
import { PriorityBadge } from './Badge.jsx';
import { ReadinessCard } from './ReadinessCard.jsx';

export function QuestionsView({
  analysis,
  onCopyQuestion,
  onCopyAllQuestions,
  onRegenerate,
  isRegenerating,
  onToggleAnswered,
}) {
  const questions = analysis.questions || [];
  const openCount = questions.filter((q) => !q.answered).length;
  const groups = ['High', 'Medium', 'Low'];

  const groupMeta = {
    High: {
      title: 'High Priority',
      subtitle: 'Directly impacts scope, budget, timeline, or go-live feasibility.',
      headerBg: 'bg-red-50/80 border-red-100',
      titleColor: 'text-red-900',
    },
    Medium: {
      title: 'Medium Priority',
      subtitle: 'Clarifies functionality, content ownership, and key user workflows.',
      headerBg: 'bg-amber-50/80 border-amber-100',
      titleColor: 'text-amber-900',
    },
    Low: {
      title: 'Low Priority',
      subtitle: 'Helps refine visual polish, references, and post-launch details.',
      headerBg: 'bg-slate-50 border-slate-200',
      titleColor: 'text-slate-800',
    },
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Client Clarification Questions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {openCount} open question{openCount !== 1 ? 's' : ''} prioritised by impact on scope,
            cost, timeline, and delivery. Already-answered points are excluded.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 transition"
          >
            {isRegenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Regenerate Questions
          </button>
          <button
            onClick={onCopyAllQuestions}
            disabled={openCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-40 transition"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy All Questions
          </button>
        </div>
      </div>

      {/* Live Readiness Indicator — updates immediately as questions are resolved */}
      <ReadinessCard analysis={analysis} compact />

      {questions.length === 0 ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center">
          <MessageSquareQuote className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
          <p className="font-display text-base font-bold text-emerald-950">
            No pressing clarification questions generated
          </p>
          <p className="mt-1 text-sm text-emerald-800">
            This request appears well-specified. Review the project brief manually before sending.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((priority) => {
            const list = questions.filter((q) => q.priority === priority);
            if (list.length === 0) return null;
            const meta = groupMeta[priority];

            return (
              <section
                key={priority}
                className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden"
              >
                <div className={`border-b px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 ${meta.headerBg}`}>
                  <div>
                    <h2 className={`font-display text-sm font-bold uppercase tracking-wide ${meta.titleColor}`}>
                      {meta.title} ({list.length})
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">{meta.subtitle}</p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {list.map((q) => (
                    <div
                      key={q.id}
                      className={`p-4 sm:px-5 flex items-start gap-3 transition ${
                        q.answered ? 'bg-slate-50/60 opacity-65' : 'hover:bg-slate-50/40'
                      }`}
                    >
                      <button
                        onClick={() => onToggleAnswered(q.id)}
                        title={q.answered ? 'Mark as unanswered' : 'Mark as answered / resolved'}
                        className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-600 transition"
                      >
                        {q.answered ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>

                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-medium leading-relaxed ${
                            q.answered ? 'line-through text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {q.question}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                          <PriorityBadge priority={q.priority} />
                          {q.impact && (
                            <span className="rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                              Impact: {q.impact}
                            </span>
                          )}
                          {q.reason && (
                            <span className="text-slate-500 truncate max-w-md" title={q.reason}>
                              · {q.reason}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => onCopyQuestion(q.question)}
                        className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 transition"
                        title="Copy this question"
                      >
                        <Copy className="h-3 w-3" />
                        <span className="hidden sm:inline">Copy</span>
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
