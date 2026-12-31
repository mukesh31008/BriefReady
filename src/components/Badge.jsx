import React from 'react';

export function StatusBadge({ variant = 'neutral', children, className = '', icon: Icon }) {
  const styles = {
    confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    unclear: 'bg-amber-50 text-amber-800 border-amber-200',
    missing: 'bg-orange-50 text-orange-700 border-orange-200',
    conflict: 'bg-red-50 text-red-700 border-red-200',
    brand: 'bg-brand-50 text-brand-700 border-brand-200',
    navy: 'bg-slate-900 text-white border-slate-900',
    neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        styles[variant] || styles.neutral
      } ${className}`}
    >
      {Icon && <Icon className="h-3 w-3 shrink-0" />}
      {children}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const map = {
    High: 'bg-red-50 text-red-700 border-red-200',
    Medium: 'bg-amber-50 text-amber-800 border-amber-200',
    Low: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
        map[priority] || map.Medium
      }`}
    >
      {priority} Priority
    </span>
  );
}

export function EngineBadge({ engineStatus, activeAnalysis }) {
  const isAI = activeAnalysis
    ? activeAnalysis.analysis_engine === 'ai'
    : engineStatus?.configured;
  const label = activeAnalysis
    ? activeAnalysis.engine_label || (isAI ? 'AI Analysis' : 'Rule-Based Analyser')
    : engineStatus?.label || 'Checking engine…';

  return (
    <span
      title={
        isAI
          ? 'Powered by configured server-side AI model with quote verification.'
          : 'Transparent deterministic rule-based fallback (no AI API key configured).'
      }
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
        isAI
          ? 'bg-brand-50 text-brand-700 border-brand-200'
          : 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isAI ? 'bg-brand-600' : 'bg-slate-500'}`}
      />
      {label}
    </span>
  );
}
