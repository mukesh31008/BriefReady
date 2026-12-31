import React from 'react';
import { ShieldCheck, Lock, Eye, X } from 'lucide-react';

export function PrivacyModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-elevated p-6 animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700 border border-brand-100">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="privacy-modal-title" className="text-lg font-bold text-slate-900">
                Privacy &amp; Responsible AI
              </h2>
              <p className="text-xs text-slate-500">How BriefReady handles your client requests</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 text-sm text-slate-600 leading-relaxed">
          <div className="flex gap-3 rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <Lock className="h-4 w-4 text-slate-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 text-xs uppercase tracking-wide mb-0.5">
                Local-first MVP storage
              </p>
              <p>
                Your saved briefs, edited sections, checklists, and history are stored solely in your
                browser’s <code className="font-mono text-xs bg-slate-200/70 px-1 rounded">localStorage</code>.
                No account, database, or third-party tracking is required.
              </p>
            </div>
          </div>

          <div className="flex gap-3 rounded-xl bg-slate-50 border border-slate-200/70 p-3.5">
            <Eye className="h-4 w-4 text-slate-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-900 text-xs uppercase tracking-wide mb-0.5">
                Transparent Analysis Engine
              </p>
              <p>
                BriefReady never pretends a rule-based result came from an AI model. When no AI API key
                is configured on the server, requests are analysed locally by the built-in deterministic
                rule engine and never leave your machine.
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 pt-1">
            Do not paste passwords, payment credentials, or confidential secrets into any analysis tool.
            Always review automated findings before sharing them with a client.
          </p>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
