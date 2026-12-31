import React from 'react';
import {
  FilePlus2,
  FolderOpen,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Trash2,
  ArrowRight,
  Download,
} from 'lucide-react';
import { formatRelativeDate } from '../utils/formatters.js';
import { StatusBadge } from './Badge.jsx';

export function DashboardView({
  analyses,
  activeAnalysisId,
  onNewAnalysis,
  onOpenAnalysis,
  onDeleteAnalysis,
  onExportPDF,
}) {
  const totalAnalyses = analyses.length;
  const totalConfirmed = analyses.reduce((sum, a) => sum + (a.confirmed?.length || 0), 0);
  const totalUnresolved = analyses.reduce(
    (sum, a) => sum + (a.unclear?.length || 0) + (a.missing?.length || 0),
    0
  );
  const mostRecent = analyses[0] || null;

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Overview of your saved project brief reviews stored locally in this browser.
          </p>
        </div>
        <button
          onClick={onNewAnalysis}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition self-start"
        >
          <FilePlus2 className="h-4 w-4" />
          New Analysis
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Analyses
            <FolderOpen className="h-4 w-4 text-brand-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {totalAnalyses}
          </p>
          <p className="mt-1 text-xs text-slate-500">Saved in browser storage</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-emerald-700">
            Confirmed Requirements
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {totalConfirmed}
          </p>
          <p className="mt-1 text-xs text-slate-500">Backed by verbatim quotes</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-amber-800">
            Unresolved Items
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {totalUnresolved}
          </p>
          <p className="mt-1 text-xs text-slate-500">Unclear &amp; missing across briefs</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
            Most Recent Analysis
            <Clock className="h-4 w-4 text-slate-400" />
          </div>
          {mostRecent ? (
            <>
              <p className="mt-2 font-display text-base font-bold text-slate-900 truncate">
                {mostRecent.project_title}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {formatRelativeDate(mostRecent.analysed_at)}
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 font-display text-base font-semibold text-slate-400">
                No analyses yet
              </p>
              <p className="mt-1 text-xs text-slate-400">Run your first review to begin</p>
            </>
          )}
        </div>
      </div>

      {/* Empty State OR Saved History */}
      {analyses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 border border-brand-100 mb-4">
            <FilePlus2 className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            Ready to review your first client request?
          </h2>
          <p className="mt-1.5 max-w-md mx-auto text-sm text-slate-500">
            BriefReady never displays fake analysis data. Paste a real email or message to extract
            confirmed requirements, spot ambiguity, and generate an editable brief.
          </p>
          <button
            onClick={onNewAnalysis}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition"
          >
            Create Your First Brief
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-3.5 flex items-center justify-between">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Recent Project Brief Reviews
            </h2>
            <span className="text-xs text-slate-500">{analyses.length} saved</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500 bg-white">
                  <th className="px-5 py-3">Project</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Readiness</th>
                  <th className="px-4 py-3">Engine</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analyses.map((a) => {
                  const isCurrent = a.id === activeAnalysisId;
                  const cCount = a.confirmed?.length || 0;
                  const uCount = a.unclear?.length || 0;
                  const mCount = a.missing?.length || 0;
                  return (
                    <tr
                      key={a.id}
                      className={`hover:bg-slate-50/80 transition ${isCurrent ? 'bg-brand-50/25' : ''}`}
                    >
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => onOpenAnalysis(a.id)}
                          className="text-left group focus:outline-none"
                        >
                          <p className="font-semibold text-slate-900 group-hover:text-brand-700 flex items-center gap-2">
                            {a.project_title}
                            {isCurrent && (
                              <span className="rounded bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700">
                                Active
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500 line-clamp-1 max-w-sm mt-0.5">
                            {a.original_request}
                          </p>
                        </button>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge variant="confirmed">{cCount} confirmed</StatusBadge>
                          {uCount > 0 && <StatusBadge variant="unclear">{uCount} unclear</StatusBadge>}
                          {mCount > 0 && <StatusBadge variant="missing">{mCount} missing</StatusBadge>}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {a.readiness ? (
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                              a.readiness.color === 'emerald'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : a.readiness.color === 'brand'
                                ? 'bg-brand-50 text-brand-700 border-brand-200'
                                : a.readiness.color === 'amber'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-orange-50 text-orange-700 border-orange-200'
                            }`}
                          >
                            {a.readiness.score}/100
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="text-xs text-slate-600 font-medium">
                          {a.engine_label || 'Rule-Based Analyser'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500 tabular-nums">
                        {formatRelativeDate(a.analysed_at)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => onOpenAnalysis(a.id)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                          >
                            Open
                          </button>
                          <button
                            onClick={() => onExportPDF(a)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
                            title="Export PDF"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteAnalysis(a.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                            title="Delete analysis"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
