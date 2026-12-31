import React from 'react';
import {
  ShieldCheck,
  Cpu,
  Eye,
  Quote,
  Trash2,
  Lock,
  CheckCircle2,
} from 'lucide-react';

export function AboutView({ engineStatus, onClearAllData, savedCount }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          About BriefReady
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
          BriefReady helps freelancers, developers, designers, and small teams turn incomplete
          client requests into structured, evidence-based, assumption-free project briefs.
        </p>
      </div>

      {/* Live Engine Status Card */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-card p-5">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl shrink-0 border ${
              engineStatus?.configured
                ? 'bg-brand-50 text-brand-700 border-brand-200'
                : 'bg-slate-100 text-slate-700 border-slate-200'
            }`}
          >
            <Cpu className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-slate-900">
                Current Analysis Engine
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  engineStatus?.configured
                    ? 'bg-brand-50 text-brand-700 border border-brand-200'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                }`}
              >
                {engineStatus?.label || 'Rule-Based Analyser'}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
              {engineStatus?.configured
                ? `Connected to ${engineStatus.provider.toUpperCase()} (${engineStatus.model}) strictly through the Node.js backend. API keys are never exposed in browser code, and every returned quote is verified verbatim against your request.`
                : 'No AI API key is currently configured on the server, so BriefReady transparently runs its deterministic, local rule-based analyser. It never claims rule-based output was produced by an AI model.'}
            </p>
            {!engineStatus?.configured && (
              <div className="mt-3 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 font-mono">
                Optional: set GEMINI_API_KEY or OPENAI_API_KEY in .env and restart the server to enable live LLM analysis.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Responsible AI Principles */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-600" />
          <h2 className="font-display text-base font-bold text-slate-900">
            Responsible AI Principles
          </h2>
        </div>

        <ul className="space-y-3 text-sm text-slate-600">
          {[
            {
              icon: Quote,
              title: 'Evidence-Based Classification',
              desc: 'Every confirmed and unclear item displays an exact supporting quote from the original client text.',
            },
            {
              icon: Eye,
              title: 'Zero Silent Assumptions',
              desc: 'Unspecified budgets, deadlines, page counts, and technologies are explicitly flagged as Missing and written as "To be confirmed" in the brief.',
            },
            {
              icon: CheckCircle2,
              title: 'Human in the Loop',
              desc: 'You remain in full control — every brief section, checklist task, and question can be edited, promoted, or dismissed.',
            },
            {
              icon: Lock,
              title: 'Privacy by Default',
              desc: 'No accounts or external databases are required for the MVP. Saved projects stay in your browser’s localStorage.',
            },
          ].map((p) => (
            <li key={p.title} className="flex items-start gap-3">
              <p.icon className="h-4 w-4 text-brand-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-900">{p.title}</p>
                <p className="text-xs text-slate-600 leading-relaxed mt-0.5">{p.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Local Data Management */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-bold text-slate-900">
            Browser Local Storage
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Currently storing {savedCount} saved brief review{savedCount !== 1 ? 's' : ''} in this browser.
          </p>
        </div>
        <button
          onClick={onClearAllData}
          disabled={savedCount === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40 disabled:cursor-not-allowed transition self-start sm:self-center"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Saved Data
        </button>
      </section>
    </div>
  );
}
