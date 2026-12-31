import React, { useState } from 'react';
import {
  ScanSearch,
  Trash2,
  Loader2,
  AlertCircle,
  ShieldCheck,
  FileText,
  ArrowRight,
} from 'lucide-react';
import { SAMPLE_REQUESTS } from '../utils/sampleRequests.js';

const MAX_CHARS = 20000;

export function InputWorkspace({ onAnalyse, isAnalysing, error, engineStatus, initialText = '' }) {
  const [text, setText] = useState(initialText);
  const [localError, setLocalError] = useState('');

  const charCount = text.length;
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const displayedError = localError || error;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setLocalError('');
    const trimmed = text.trim();
    if (!trimmed) {
      setLocalError('Please paste a project request before clicking Analyse Request.');
      return;
    }
    if (trimmed.length < 3) {
      setLocalError('Your request is too short. Add at least a short phrase describing what is needed.');
      return;
    }
    if (trimmed.length > MAX_CHARS) {
      setLocalError(`Please keep the request under ${MAX_CHARS.toLocaleString()} characters.`);
      return;
    }
    await onAnalyse(text);
  };

  const handleClear = () => {
    setText('');
    setLocalError('');
  };

  const handleSample = (sampleText) => {
    setText(sampleText);
    setLocalError('');
  };

  return (
    <div className="mx-auto max-w-4xl animate-fade-up">
      <div className="mb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          New Project Request Analysis
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Paste a raw email, chat message, or discovery note. BriefReady separates confirmed facts,
          unclear phrasing, and missing decisions — without inventing assumptions.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden"
      >
        {/* Toolbar header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <FileText className="h-3.5 w-3.5 text-brand-600" />
            Client Project Request
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums">
            <span>{wordCount} words</span>
            <span className="h-3 w-px bg-slate-300" />
            <span className={charCount > MAX_CHARS * 0.9 ? 'text-orange-600 font-semibold' : ''}>
              {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()} chars
            </span>
          </div>
        </div>

        {/* Textarea */}
        <div className="p-5">
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (localError) setLocalError('');
            }}
            rows={10}
            disabled={isAnalysing}
            placeholder="Example: Build a modern website for a restaurant quickly. Include online booking and a menu page. I will provide the logo."
            className="w-full resize-y rounded-xl border border-slate-200 bg-[#FAFBFD] px-4 py-3.5 text-sm sm:text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/15 transition disabled:opacity-60"
          />

          {displayedError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{displayedError}</span>
            </div>
          )}

          {/* Action Row */}
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                {engineStatus?.configured
                  ? `Will analyse via ${engineStatus.label} with verbatim quote verification.`
                  : 'Will analyse locally via transparent Rule-Based Analyser (no AI API key set).'}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleClear}
                disabled={isAnalysing || !text}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>
              <button
                type="submit"
                disabled={isAnalysing}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60 disabled:cursor-not-allowed transition"
              >
                {isAnalysing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analysing…
                  </>
                ) : (
                  <>
                    <ScanSearch className="h-4 w-4" />
                    Analyse Request
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* Optional User-Triggered Example Chips */}
      <div className="mt-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
          Or load an example request to test (click to insert — nothing runs until you click Analyse)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => handleSample(sample.text)}
              className="group text-left rounded-xl border border-slate-200 bg-white p-3.5 hover:border-brand-300 hover:bg-brand-50/30 transition shadow-soft"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-semibold text-slate-900 group-hover:text-brand-700">
                  {sample.label}
                </span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                  {sample.tag}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                {sample.text}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Honest Reminder Strip */}
      <div className="mt-6 rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
        <span>
          <strong className="text-slate-800">Tip:</strong> Short notes, long multi-paragraph briefs,
          and conflicting requirements are all supported. Avoid pasting passwords or sensitive credentials.
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-slate-500 shrink-0">
          Evidence-first <ArrowRight className="h-3 w-3" /> editable brief
        </span>
      </div>
    </div>
  );
}
