import React from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  ScanSearch,
  FileText,
  CheckSquare,
  MessageSquareQuote,
  Info,
  X,
  Home,
} from 'lucide-react';
import { Logo } from './Logo.jsx';

export function Sidebar({
  activeView,
  onNavigate,
  hasActiveAnalysis,
  activeAnalysis,
  mobileOpen,
  onCloseMobile,
  onGoLanding,
}) {
  const confirmedCount = activeAnalysis?.confirmed?.length || 0;
  const unresolvedCount =
    (activeAnalysis?.unclear?.length || 0) + (activeAnalysis?.missing?.length || 0);
  const openQuestionsCount = (activeAnalysis?.questions || []).filter((q) => !q.answered).length;
  const delivCount = activeAnalysis?.deliverable_items?.length || 0;

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'new', label: 'New Analysis', icon: FilePlus2 },
    {
      id: 'analysis',
      label: 'Analysis',
      icon: ScanSearch,
      disabled: !hasActiveAnalysis,
      badge: hasActiveAnalysis ? `${confirmedCount}/${unresolvedCount}` : null,
    },
    {
      id: 'brief',
      label: 'Project Brief',
      icon: FileText,
      disabled: !hasActiveAnalysis,
    },
    {
      id: 'deliverables',
      label: 'Deliverables',
      icon: CheckSquare,
      disabled: !hasActiveAnalysis,
      badge: hasActiveAnalysis ? delivCount : null,
    },
    {
      id: 'questions',
      label: 'Client Questions',
      icon: MessageSquareQuote,
      disabled: !hasActiveAnalysis,
      badge: hasActiveAnalysis ? openQuestionsCount : null,
    },
    { id: 'about', label: 'About BriefReady', icon: Info },
  ];

  const handleSelect = (item) => {
    if (item.disabled) return;
    onNavigate(item.id);
    onCloseMobile?.();
  };

  const content = (
    <div className="flex h-full flex-col bg-slate-950 text-slate-300">
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-800/80">
        <button onClick={onGoLanding} className="focus:outline-none">
          <Logo light size="sm" />
        </button>
        <button
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Active Project Pill */}
      {hasActiveAnalysis && (
        <div className="mx-3 mt-4 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Active Project
          </p>
          <p className="mt-0.5 text-xs font-semibold text-white truncate">
            {activeAnalysis.project_title || 'Untitled Project'}
          </p>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => handleSelect(item)}
              disabled={item.disabled}
              className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : item.disabled
                  ? 'text-slate-600 cursor-not-allowed'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge !== null && item.badge !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-slate-800/80 p-3 space-y-1">
        <button
          onClick={() => {
            onGoLanding();
            onCloseMobile?.();
          }}
          className="w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:bg-slate-800/70 hover:text-white transition"
        >
          <Home className="h-3.5 w-3.5" />
          Back to Homepage
        </button>
        <p className="px-3 pt-1 pb-1 text-[10px] text-slate-600 leading-relaxed">
          Data stays in your browser (<span className="font-mono">localStorage</span>). No account required.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-20 lg:block lg:w-64">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
