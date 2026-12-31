import React, { useState } from 'react';
import {
  CheckSquare,
  Square,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Copy,
  Clock,
  ArrowUpRight,
  Quote,
} from 'lucide-react';

export function DeliverablesView({
  analysis,
  onUpdateDeliverables,
  onPromotePending,
  onCopyDeliverables,
}) {
  const items = analysis.deliverable_items || [];
  const pending = analysis.pending_items || [];

  const [newTask, setNewTask] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');

  const completedCount = items.filter((i) => i.checked).length;
  const pct = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newTask.trim();
    if (!trimmed) return;
    const next = [
      ...items,
      {
        id: `del-${Date.now()}`,
        text: trimmed,
        checked: false,
        source: 'manual',
      },
    ];
    onUpdateDeliverables(next);
    setNewTask('');
  };

  const handleToggle = (id) => {
    onUpdateDeliverables(items.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));
  };

  const handleDelete = (id) => {
    onUpdateDeliverables(items.filter((i) => i.id !== id));
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditingText(item.text);
  };

  const commitEdit = () => {
    const trimmed = editingText.trim();
    if (trimmed) {
      onUpdateDeliverables(items.map((i) => (i.id === editingId ? { ...i, text: trimmed } : i)));
    }
    setEditingId(null);
    setEditingText('');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Deliverables Checklist
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Generated exclusively from validated confirmed <strong>Deliverable</strong> items.
            Features, unverified items, and pending decisions stay strictly separate.
          </p>
        </div>

        <button
          onClick={onCopyDeliverables}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition self-start"
        >
          <Copy className="h-3.5 w-3.5" />
          Copy Deliverables Checklist
        </button>
      </div>

      {/* Confirmed Checklist Card */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
        <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-wide text-slate-800">
                Confirmed Deliverables ({items.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {completedCount} of {items.length} checked off ({pct}%)
              </p>
            </div>
            <div className="w-40 h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="p-5 space-y-2.5">
          {items.length === 0 ? (
            <p className="text-sm text-slate-500 py-3 text-center">
              No confirmed deliverables yet. Add one below or promote an item after client confirmation.
            </p>
          ) : (
            items.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id}
                  className={`group flex items-start gap-3 rounded-xl border px-3.5 py-3 transition ${
                    item.checked
                      ? 'border-emerald-200/70 bg-emerald-50/40'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <button
                    onClick={() => handleToggle(item.id)}
                    aria-label={item.checked ? 'Mark incomplete' : 'Mark complete'}
                    className="mt-0.5 shrink-0 text-slate-400 hover:text-emerald-600 transition"
                  >
                    {item.checked ? (
                      <CheckSquare className="h-5 w-5 text-emerald-600" />
                    ) : (
                      <Square className="h-5 w-5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit();
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="flex-1 rounded-lg border border-brand-400 px-2.5 py-1 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                        />
                        <button
                          onClick={commitEdit}
                          className="rounded-md bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                          title="Save"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="rounded-md bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200"
                          title="Cancel"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <p
                          className={`text-sm font-medium ${
                            item.checked ? 'line-through text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {item.text}
                        </p>
                        {item.quote && (
                          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-mono text-emerald-700/90 bg-emerald-50 border border-emerald-200/60 rounded px-1.5 py-0.5">
                            <Quote className="h-2.5 w-2.5 shrink-0" />
                            &ldquo;{item.quote}&rdquo;
                          </p>
                        )}
                        {item.source === 'manual' && (
                          <span className="mt-1 inline-block text-[10px] font-medium text-brand-700 bg-brand-50 rounded px-1.5 py-0.5">
                            Added by you
                          </span>
                        )}
                        {item.source === 'promoted' && (
                          <span className="mt-1 inline-block text-[10px] font-medium text-emerald-700 bg-emerald-50 rounded px-1.5 py-0.5">
                            Confirmed by you
                          </span>
                        )}
                      </>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition shrink-0">
                      <button
                        onClick={() => startEdit(item)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition"
                        title="Edit task"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                        title="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Add new task form */}
          <form onSubmit={handleAdd} className="pt-3 mt-3 border-t border-slate-100 flex gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Add a confirmed deliverable task…"
              className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/15"
            />
            <button
              type="submit"
              disabled={!newTask.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Plus className="h-4 w-4" />
              Add Task
            </button>
          </form>
        </div>
      </section>

      {/* Pending Confirmation Section (STRICTLY SEPARATED) */}
      <section className="rounded-2xl border border-amber-200 bg-amber-50/40 overflow-hidden">
        <div className="flex items-center justify-between border-b border-amber-200/70 bg-amber-50 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-amber-700" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wide text-amber-950">
              Pending Confirmation ({pending.length})
            </h2>
          </div>
          <span className="text-[11px] font-medium text-amber-800">
            Not treated as committed requirements
          </span>
        </div>

        <div className="p-5 space-y-2.5">
          {pending.length === 0 ? (
            <p className="text-sm text-slate-600">
              No unresolved deliverable items waiting for confirmation.
            </p>
          ) : (
            pending.map((p) => (
              <div
                key={p.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                        p.type === 'conflict'
                          ? 'bg-red-100 text-red-800'
                          : p.type === 'needs_review'
                          ? 'bg-rose-100 text-rose-800'
                          : p.type === 'unclear'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-orange-100 text-orange-800'
                      }`}
                    >
                      {p.type === 'conflict'
                        ? 'Conflict'
                        : p.type === 'needs_review'
                        ? 'Needs Review'
                        : p.type === 'unclear'
                        ? 'Unclear'
                        : 'Missing'}
                    </span>
                    <p className="text-sm font-semibold text-slate-900">{p.text}</p>
                  </div>
                  {p.reason && (
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">{p.reason}</p>
                  )}
                </div>
                <button
                  onClick={() => onPromotePending(p)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 transition self-start sm:self-center"
                  title="Move to Confirmed Deliverables once your client agrees"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  Mark Confirmed
                </button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
