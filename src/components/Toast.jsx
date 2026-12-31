import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div className="fixed bottom-5 right-5 z-50 animate-fade-up">
      <div
        className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-elevated ${
          isError
            ? 'bg-red-950 text-red-50 border-red-800'
            : 'bg-slate-900 text-white border-slate-700'
        }`}
      >
        {isError ? (
          <AlertCircle className="h-4 w-4 text-red-300 shrink-0" />
        ) : (
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
        )}
        <span>{toast.message}</span>
        <button
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 rounded-md p-0.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
