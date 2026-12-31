import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Copy,
  FileText,
  Quote,
  AlertOctagon,
  Eye,
  ArrowRight,
  Info,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { PriorityBadge, StatusBadge } from './Badge.jsx';
import { ReadinessCard } from './ReadinessCard.jsx';

/**
 * Safely splits `originalText` into non-overlapping highlighted spans so every
 * confirmed, unclear, or vague phrase is visually linked without breaking text.
 */
function buildHighlightedSegments(text, ranges, activeQuote) {
  if (!text) return [];
  const valid = [];

  for (const r of ranges) {
    if (!r.quote) continue;
    const lowerText = text.toLowerCase();
    const lowerQuote = r.quote.toLowerCase();
    let idx = lowerText.indexOf(lowerQuote);
    if (idx === -1) continue;
    valid.push({
      start: idx,
      end: idx + r.quote.length,
      type: r.type,
      quote: text.slice(idx, idx + r.quote.length),
      label: r.label,
      priority: r.priority || 1,
    });
  }

  // Sort: active quote wins first, then shorter/specific vague/unclear over broad confirmed
  valid.sort((a, b) => {
    const aActive = activeQuote && a.quote.toLowerCase() === activeQuote.toLowerCase() ? 1 : 0;
    const bActive = activeQuote && b.quote.toLowerCase() === activeQuote.toLowerCase() ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    if (a.start !== b.start) return a.start - b.start;
    return b.priority - a.priority;
  });

  // Resolve overlaps greedily (keeping highest priority or active span)
  const chosen = [];
  for (const seg of valid) {
    const overlaps = chosen.some((c) => seg.start < c.end && seg.end > c.start);
    if (!overlaps) {
      chosen.push(seg);
    }
  }
  chosen.sort((a, b) => a.start - b.start);

  const output = [];
  let cursor = 0;
  for (const seg of chosen) {
    if (seg.start > cursor) {
      output.push({ text: text.slice(cursor, seg.start), type: 'plain' });
    }
    output.push({
      text: text.slice(seg.start, seg.end),
      type: seg.type,
      quote: seg.quote,
      label: seg.label,
      isActive: activeQuote && seg.quote.toLowerCase() === activeQuote.toLowerCase(),
    });
    cursor = seg.end;
  }
  if (cursor < text.length) {
    output.push({ text: text.slice(cursor), type: 'plain' });
  }
  return output;
}

export function AnalysisView({
  analysis,
  onCopyOriginal,
  onCopyComplete,
  onGoBrief,
  onGoQuestions,
}) {
  const [rightTab, setRightTab] = useState('all'); // 'all' | 'confirmed' | 'unclear' | 'missing' | 'vague'
  const [showHighlights, setShowHighlights] = useState(true);
  const [activeQuote, setActiveQuote] = useState(null);

  const confirmed = analysis.confirmed || [];
  const unclear = analysis.unclear || [];
  const missing = analysis.missing || [];
  const vaguePhrases = analysis.vague_phrases || [];
  const conflicts = analysis.conflicts || [];
  const needsReview = analysis.needs_review || [];

  const highlightRanges = useMemo(() => {
    const list = [];
    // If user clicked a specific quote, prioritize it
    if (activeQuote) {
      list.push({ quote: activeQuote, type: 'active', label: 'Selected evidence', priority: 100 });
    }
    vaguePhrases.forEach((v) =>
      list.push({ quote: v.quote, type: 'vague', label: `Vague: ${v.phrase}`, priority: 20 })
    );
    unclear.forEach((u) =>
      list.push({ quote: u.quote, type: 'unclear', label: u.statement, priority: 15 })
    );
    confirmed.forEach((c) =>
      list.push({ quote: c.quote, type: 'confirmed', label: c.requirement, priority: 10 })
    );
    return list;
  }, [confirmed, unclear, vaguePhrases, activeQuote]);

  const segments = useMemo(() => {
    if (!showHighlights) return [{ text: analysis.original_request, type: 'plain' }];
    return buildHighlightedSegments(analysis.original_request || '', highlightRanges, activeQuote);
  }, [analysis.original_request, highlightRanges, showHighlights, activeQuote]);

  const handleSelectQuote = (quote) => {
    if (!quote) return;
    setShowHighlights(true);
    setActiveQuote((prev) => (prev === quote ? null : quote));
  };

  const tabs = [
    { id: 'all', label: 'All', count: confirmed.length + unclear.length + missing.length + needsReview.length },
    { id: 'confirmed', label: 'Confirmed', count: confirmed.length, dot: 'bg-emerald-500' },
    { id: 'unclear', label: 'Unclear', count: unclear.length, dot: 'bg-amber-500' },
    { id: 'missing', label: 'Missing', count: missing.length, dot: 'bg-orange-500' },
    { id: 'vague', label: 'Ambiguity', count: vaguePhrases.length, dot: 'bg-orange-400' },
    ...(needsReview.length > 0
      ? [{ id: 'review', label: 'Needs Review', count: needsReview.length, dot: 'bg-rose-500' }]
      : []),
  ];

  const categoryColor = (cat) => {
    const map = {
      Deliverable: 'bg-emerald-100 text-emerald-800',
      Feature: 'bg-teal-100 text-teal-800',
      Responsibility: 'bg-indigo-100 text-indigo-800',
      Constraint: 'bg-slate-200 text-slate-800',
      Deadline: 'bg-sky-100 text-sky-800',
    };
    return map[cat] || 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              {analysis.project_title}
            </h1>
            <StatusBadge variant={analysis.analysis_engine === 'ai' ? 'brand' : 'neutral'}>
              {analysis.engine_label || 'Rule-Based Analyser'}
            </StatusBadge>
          </div>
          <p className="text-sm text-slate-500">
            Click any card below to highlight its exact supporting quotation in the original request.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onCopyComplete}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Complete Analysis
          </button>
          <button
            onClick={onGoBrief}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition"
          >
            <FileText className="h-3.5 w-3.5" />
            Edit Project Brief
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Engine Transparency Notice + EvidenceGuard Pill */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
        <div className="flex items-start gap-2 min-w-0 flex-1">
          <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
          <span>
            <strong className="text-slate-800">{analysis.engine_label}:</strong>{' '}
            {analysis.engine_detail || analysis.disclaimer}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 shrink-0">
          <ShieldCheck className="h-3.5 w-3.5" />
          EvidenceGuard{needsReview.length > 0 ? ` · ${needsReview.length} flagged` : ' Verified'}
        </span>
      </div>

      {/* Transparent Brief Readiness Score */}
      <ReadinessCard analysis={analysis} />

      {/* Conflict Alert Banner */}
      {conflicts.length > 0 && (
        <div className="rounded-xl border border-red-200 bg-red-50/80 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-red-900 mb-2">
            <AlertOctagon className="h-4 w-4 text-red-600" />
            {conflicts.length} Potential Requirement Conflict{conflicts.length > 1 ? 's' : ''} Detected
          </div>
          <div className="space-y-2">
            {conflicts.map((cf, idx) => (
              <div key={cf.id || idx} className="text-sm text-red-800/95 bg-white/70 border border-red-200/70 rounded-lg px-3.5 py-2.5">
                <p className="font-semibold text-red-900">{cf.title}</p>
                <p className="text-xs text-red-800/90 mt-0.5 leading-relaxed">{cf.description}</p>
                {cf.quotes?.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {cf.quotes.map((q, qi) => (
                      <React.Fragment key={qi}>
                        <button
                          onClick={() => handleSelectQuote(q)}
                          className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 font-mono text-[11px] text-red-900 hover:bg-red-200 transition"
                        >
                          <Quote className="h-2.5 w-2.5" />
                          &ldquo;{q}&rdquo;
                        </button>
                        {qi === 0 && cf.quotes.length > 1 && (
                          <span className="text-[10px] font-bold uppercase text-red-500">vs.</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
                {cf.question && (
                  <p className="mt-2 text-[11px] text-red-900/90 bg-red-50 border border-red-200/60 rounded-md px-2.5 py-1.5">
                    <strong>Suggested question:</strong> {cf.question}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Split View: Left = Original Request | Right = Classified Analysis */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN — Original Request with Evidence Highlighting */}
        <div className="xl:col-span-5 xl:sticky xl:top-20 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Original Request
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowHighlights((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium border transition ${
                    showHighlights
                      ? 'bg-brand-50 text-brand-700 border-brand-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  Highlights {showHighlights ? 'On' : 'Off'}
                </button>
                <button
                  onClick={onCopyOriginal}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 transition"
                >
                  <Copy className="h-3 w-3" />
                  Copy
                </button>
              </div>
            </div>

            <div className="p-5">
              <div className="whitespace-pre-wrap text-[14.5px] leading-7 text-slate-800 font-normal">
                {segments.map((seg, i) => {
                  if (seg.type === 'plain') return <span key={i}>{seg.text}</span>;
                  const cls = seg.isActive
                    ? 'quote-mark-active'
                    : seg.type === 'confirmed'
                    ? 'quote-mark-confirmed'
                    : seg.type === 'unclear'
                    ? 'quote-mark-unclear'
                    : 'quote-mark-vague';
                  return (
                    <mark
                      key={i}
                      title={seg.label}
                      onClick={() => handleSelectQuote(seg.quote)}
                      className={cls}
                    >
                      {seg.text}
                    </mark>
                  );
                })}
              </div>

              {activeQuote && (
                <div className="mt-4 flex items-center justify-between gap-2 rounded-lg bg-brand-50 border border-brand-200 px-3 py-2 text-xs text-brand-800">
                  <span className="truncate">
                    Highlighting: <strong className="font-mono">&ldquo;{activeQuote}&rdquo;</strong>
                  </span>
                  <button
                    onClick={() => setActiveQuote(null)}
                    className="font-semibold text-brand-700 hover:underline shrink-0"
                  >
                    Clear
                  </button>
                </div>
              )}

              {/* Legend */}
              <div className="mt-5 pt-3.5 border-t border-slate-100 flex flex-wrap gap-3 text-[11px] font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-emerald-200 border border-emerald-500" />
                  Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-200 border border-amber-500" />
                  Unclear
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-sm bg-orange-200 border border-dashed border-orange-500" />
                  Vague Term
                </span>
              </div>
            </div>
          </div>

          {/* Mini Summary Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <button
              onClick={() => setRightTab('confirmed')}
              className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-left hover:bg-emerald-50 transition"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                Confirmed
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-emerald-900 tabular-nums">
                {confirmed.length}
              </p>
            </button>
            <button
              onClick={() => setRightTab('unclear')}
              className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-left hover:bg-amber-50 transition"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-800">
                Unclear
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-amber-900 tabular-nums">
                {unclear.length}
              </p>
            </button>
            <button
              onClick={() => setRightTab('missing')}
              className="rounded-xl border border-orange-200 bg-orange-50/70 p-3 text-left hover:bg-orange-50 transition"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-700">
                Missing
              </p>
              <p className="mt-0.5 font-display text-2xl font-bold text-orange-900 tabular-nums">
                {missing.length}
              </p>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN — Structured Classification */}
        <div className="xl:col-span-7 space-y-4">
          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            {tabs.map((tab) => {
              const active = rightTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setRightTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap border transition ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {tab.dot && <span className={`h-1.5 w-1.5 rounded-full ${tab.dot}`} />}
                  {tab.label}
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 1. CONFIRMED */}
          {(rightTab === 'all' || rightTab === 'confirmed') && (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <h2 className="font-display text-sm font-bold text-emerald-950 uppercase tracking-wide">
                    1. Confirmed ({confirmed.length})
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-emerald-700">
                  Explicitly stated with evidence
                </span>
              </div>

              <div className="p-4 space-y-2.5">
                {confirmed.length === 0 ? (
                  <p className="text-sm text-slate-500 py-2">
                    No explicit requirements could be confirmed from this text.
                  </p>
                ) : (
                  confirmed.map((item, idx) => {
                    const isSelected = activeQuote === item.quote;
                    return (
                      <div
                        key={item.id || idx}
                        onClick={() => handleSelectQuote(item.quote)}
                        className={`cursor-pointer rounded-xl border p-3.5 transition ${
                          isSelected
                            ? 'border-brand-400 bg-brand-50/40 ring-2 ring-brand-200/70'
                            : 'border-slate-200/80 bg-[#FCFDFD] hover:border-emerald-300'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {item.requirement}
                          </p>
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${categoryColor(
                              item.category
                            )}`}
                          >
                            {item.category}
                          </span>
                        </div>
                        <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                          <Quote className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="font-mono bg-emerald-50 border border-emerald-200/70 rounded px-1.5 py-0.5 text-emerald-900">
                            &ldquo;{item.quote}&rdquo;
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* 2. UNCLEAR */}
          {(rightTab === 'all' || rightTab === 'unclear') && (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <h2 className="font-display text-sm font-bold text-amber-950 uppercase tracking-wide">
                    2. Unclear ({unclear.length})
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-amber-800">
                  Needs clarification before quoting
                </span>
              </div>

              <div className="p-4 space-y-2.5">
                {unclear.length === 0 ? (
                  <p className="text-sm text-emerald-700 py-2">
                    No obvious vague or ambiguous statements detected in this request.
                  </p>
                ) : (
                  unclear.map((item, idx) => {
                    const isSelected = activeQuote === item.quote;
                    return (
                      <div
                        key={item.id || idx}
                        onClick={() => handleSelectQuote(item.quote)}
                        className={`cursor-pointer rounded-xl border p-3.5 transition ${
                          isSelected
                            ? 'border-brand-400 bg-brand-50/40 ring-2 ring-brand-200/70'
                            : 'border-amber-200/70 bg-amber-50/20 hover:border-amber-400'
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">{item.statement}</p>
                          {item.priority && <PriorityBadge priority={item.priority} />}
                        </div>
                        <div className="mt-2 flex items-start gap-1.5 text-xs">
                          <Quote className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span className="font-mono bg-amber-100/80 border border-amber-200 rounded px-1.5 py-0.5 text-amber-950">
                            &ldquo;{item.quote}&rdquo;
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                          <strong className="text-slate-800">Why clarify:</strong> {item.reason}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}

          {/* SMART AMBIGUITY DETECTION PANEL */}
          {rightTab === 'vague' && (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/60 px-5 py-3">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-orange-600" />
                  <h2 className="font-display text-sm font-bold text-orange-950 uppercase tracking-wide">
                    Smart Ambiguity Detection ({vaguePhrases.length})
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-orange-700">
                  Never auto-converted to assumptions
                </span>
              </div>
              <div className="p-4 space-y-3">
                {vaguePhrases.length === 0 ? (
                  <p className="text-sm text-emerald-700 py-2">
                    No vague adjectives or urgency terms were detected in this request.
                  </p>
                ) : (
                  vaguePhrases.map((v, idx) => (
                    <div
                      key={v.id || idx}
                      onClick={() => handleSelectQuote(v.quote)}
                      className="cursor-pointer rounded-xl border border-orange-200 bg-orange-50/25 p-3.5 hover:border-orange-400 transition"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold bg-orange-100 text-orange-900 border border-orange-200 px-2 py-0.5 rounded">
                          &ldquo;{v.quote}&rdquo;
                        </span>
                        <PriorityBadge priority={v.priority || 'Medium'} />
                      </div>
                      <p className="mt-2 text-xs text-slate-700 leading-relaxed">
                        <strong>Why ambiguous:</strong> {v.reason}
                      </p>
                      <p className="mt-1 text-xs text-brand-700 leading-relaxed">
                        <strong>Clarify:</strong> {v.clarify}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* EVIDENCEGUARD: NEEDS REVIEW (unsupported quotes / deliverables rejected) */}
          {needsReview.length > 0 && (rightTab === 'all' || rightTab === 'review') && (
            <section className="rounded-2xl border border-rose-200 bg-white shadow-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-rose-100 bg-rose-50/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-rose-600" />
                  <h2 className="font-display text-sm font-bold text-rose-950 uppercase tracking-wide">
                    Needs Review — EvidenceGuard ({needsReview.length})
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-rose-700">
                  Excluded from confirmed brief &amp; checklist
                </span>
              </div>
              <div className="p-4 space-y-2.5">
                {needsReview.map((nr, idx) => (
                  <div
                    key={nr.id || idx}
                    className="rounded-xl border border-rose-200/80 bg-rose-50/25 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{nr.statement}</p>
                      <span className="rounded bg-rose-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-800">
                        {nr.source_type}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{nr.reason}</p>
                    {nr.attempted_quote && (
                      <p className="mt-1.5 font-mono text-[11px] text-rose-800 bg-rose-100/70 border border-rose-200 rounded px-2 py-1">
                        Unverified quote: &ldquo;{nr.attempted_quote}&rdquo;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. MISSING */}
          {(rightTab === 'all' || rightTab === 'missing') && (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-orange-100 bg-orange-50/70 px-5 py-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-orange-600" />
                  <h2 className="font-display text-sm font-bold text-orange-950 uppercase tracking-wide">
                    3. Missing ({missing.length})
                  </h2>
                </div>
                <span className="text-[11px] font-medium text-orange-800">
                  Explicitly not stated in request
                </span>
              </div>

              <div className="p-4">
                {missing.length === 0 ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm text-emerald-800">
                    No obvious missing project details detected. Still double-check edge cases and
                    specific deliverables with your client before sign-off.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {missing.map((m, idx) => (
                      <div
                        key={m.id || idx}
                        className="rounded-xl border border-orange-200/80 bg-orange-50/25 p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-slate-900">{m.field}</p>
                        </div>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">{m.reason}</p>
                        <div className="mt-2 flex items-center justify-between">
                          <PriorityBadge priority={m.priority || 'Medium'} />
                          {m.impact && (
                            <span className="text-[10px] font-medium text-slate-500">
                              Impact: {m.impact}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {unclear.length + missing.length > 0 && (
                  <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs text-slate-500">
                      Turn these unresolved items into a client-ready email.
                    </span>
                    <button
                      onClick={onGoQuestions}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                    >
                      View Clarification Questions
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
