import React, { useEffect, useState } from 'react';
import {
  Pencil,
  Save,
  RotateCcw,
  Copy,
  Download,
  X,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { BRIEF_SECTIONS } from '../utils/formatters.js';

export function BriefEditorView({ analysis, onSaveBrief, onCopyBrief, onExportPDF }) {
  const sourceBrief = analysis.edited_brief || analysis.generated_brief || {};
  const [editingAll, setEditingAll] = useState(false);
  const [editingKey, setEditingKey] = useState(null);
  const [draft, setDraft] = useState(sourceBrief);
  const [titleDraft, setTitleDraft] = useState(analysis.project_title || '');

  useEffect(() => {
    setDraft(analysis.edited_brief || analysis.generated_brief || {});
    setTitleDraft(analysis.project_title || '');
  }, [analysis.id, analysis.edited_brief, analysis.generated_brief, analysis.project_title]);

  const handleSaveAll = () => {
    onSaveBrief(draft, titleDraft.trim() || analysis.project_title);
    setEditingAll(false);
    setEditingKey(null);
  };

  const handleSaveSingle = (key) => {
    onSaveBrief({ ...sourceBrief, [key]: draft[key] }, titleDraft.trim() || analysis.project_title);
    setEditingKey(null);
  };

  const handleCancel = () => {
    setDraft(analysis.edited_brief || analysis.generated_brief || {});
    setTitleDraft(analysis.project_title || '');
    setEditingAll(false);
    setEditingKey(null);
  };

  const handleReset = () => {
    const generated = analysis.generated_brief || {};
    setDraft(generated);
    onSaveBrief(generated, analysis.project_title);
    setEditingAll(false);
    setEditingKey(null);
  };

  const isTBC = (val) => {
    const s = String(val || '').trim().toLowerCase();
    return s === '' || s === 'to be confirmed';
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Editable Project Brief
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Built strictly from confirmed information. Unspecified fields remain marked{' '}
            <span className="font-semibold text-amber-800">&ldquo;To be confirmed&rdquo;</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {editingAll ? (
            <>
              <button
                onClick={handleCancel}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
              <button
                onClick={handleSaveAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setEditingAll(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Brief
              </button>
              <button
                onClick={onCopyBrief}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Project Brief
              </button>
              <button
                onClick={onExportPDF}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 transition"
              >
                <Download className="h-3.5 w-3.5" />
                Export PDF
              </button>
            </>
          )}
        </div>
      </div>

      {/* Document Sheet */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
        {/* Document Header */}
        <div className="border-b border-slate-200 bg-slate-900 px-6 py-5 text-white">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-indigo-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Assumption-Free Project Brief
            </span>
            {analysis.edited_brief && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                <CheckCircle2 className="h-3 w-3" />
                Edited by you
              </span>
            )}
          </div>
          {editingAll ? (
            <input
              type="text"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              className="w-full rounded-lg bg-white/10 border border-white/25 px-3 py-1.5 font-display text-xl font-bold text-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          ) : (
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
              {analysis.project_title}
            </h2>
          )}
          <p className="mt-1 text-xs text-slate-300">
            Source engine: {analysis.engine_label || 'Rule-Based Analyser'} · Analysed{' '}
            {new Date(analysis.analysed_at || Date.now()).toLocaleDateString()}
          </p>
        </div>

        {/* 11 Editable Sections */}
        <div className="divide-y divide-slate-200/80">
          {BRIEF_SECTIONS.map((sec) => {
            const value = draft[sec.key] ?? 'To be confirmed';
            const isEditingThis = editingAll || editingKey === sec.key;
            const tbc = isTBC(value);

            return (
              <div key={sec.key} className="px-6 py-5 hover:bg-slate-50/40 transition">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      {sec.label}
                    </h3>
                    <p className="text-xs text-slate-500">{sec.description}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!isEditingThis && tbc && (
                      <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                        To be confirmed
                      </span>
                    )}
                    {!editingAll && !isEditingThis && (
                      <button
                        onClick={() => setEditingKey(sec.key)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 transition"
                        title={`Edit ${sec.label}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    {!editingAll && editingKey === sec.key && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={handleCancel}
                          className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleSaveSingle(sec.key)}
                          className="rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {isEditingThis ? (
                  <textarea
                    value={value}
                    onChange={(e) => setDraft((prev) => ({ ...prev, [sec.key]: e.target.value }))}
                    rows={Math.min(10, Math.max(3, String(value).split('\n').length + 1))}
                    className="w-full rounded-xl border border-brand-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
                  />
                ) : (
                  <div
                    className={`rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      tbc
                        ? 'border border-dashed border-amber-200 bg-amber-50/40 text-amber-900 italic'
                        : 'border border-slate-100 bg-slate-50/70 text-slate-800'
                    }`}
                  >
                    {value || 'To be confirmed'}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Reset Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5 text-xs text-slate-500">
          <span>Changes are saved automatically to your browser’s local storage.</span>
          {analysis.edited_brief && (
            <button
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Generated Brief
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
