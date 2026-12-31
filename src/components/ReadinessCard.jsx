import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Info, Gauge } from 'lucide-react';
import { computeReadinessScore } from '../../shared/readiness.js';

const COLOR_MAP = {
  emerald: {
    bar: 'bg-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ring: 'text-emerald-700',
  },
  brand: {
    bar: 'bg-brand-600',
    badge: 'bg-brand-50 text-brand-700 border-brand-200',
    ring: 'text-brand-700',
  },
  amber: {
    bar: 'bg-amber-500',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    ring: 'text-amber-800',
  },
  orange: {
    bar: 'bg-orange-500',
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
    ring: 'text-orange-700',
  },
};

export function ReadinessCard({ analysis, compact = false, defaultExpanded = false }) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const readiness = useMemo(() => computeReadinessScore(analysis), [analysis]);
  const palette = COLOR_MAP[readiness.color] || COLOR_MAP.brand;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
      <div className={compact ? 'px-4 py-3' : 'px-5 py-4'}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white shrink-0">
              <Gauge className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-sm font-bold text-slate-900">
                  Brief Readiness Score
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${palette.badge}`}
                >
                  {readiness.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                {readiness.summary}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <div className={`font-display text-2xl font-extrabold tabular-nums leading-none ${palette.ring}`}>
                {readiness.score}
                <span className="text-xs font-semibold text-slate-400"> / 100</span>
              </div>
              <div className="mt-1.5 w-28 h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${palette.bar}`}
                  style={{ width: `${readiness.score}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition"
              aria-expanded={expanded}
            >
              <span>{expanded ? 'Hide' : 'Breakdown'}</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {expanded && (
          <div className="mt-4 pt-4 border-t border-slate-100 space-y-3 animate-fade-up">
            <p className="text-[11px] font-mono text-slate-500 bg-slate-50 border border-slate-200/70 rounded-lg px-3 py-1.5">
              {readiness.formula}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {readiness.breakdown.map((factor) => {
                const isPenalty = factor.id === 'penalties';
                return (
                  <div
                    key={factor.id}
                    className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800">{factor.label}</span>
                      <span
                        className={`text-xs font-bold tabular-nums ${
                          isPenalty && factor.score < 0
                            ? 'text-red-600'
                            : 'text-slate-900'
                        }`}
                      >
                        {isPenalty ? factor.score : `${factor.score} / ${factor.max}`}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">
                      {factor.detail}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className="flex items-start gap-1.5 text-[11px] text-slate-500">
              <Info className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>{readiness.disclaimer} Updates live as you mark questions answered.</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
