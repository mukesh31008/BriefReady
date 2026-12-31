import React, { useCallback, useEffect, useState } from 'react';
import { Menu, Download, FilePlus2 } from 'lucide-react';
import { LandingPage } from './components/LandingPage.jsx';
import { Sidebar } from './components/Sidebar.jsx';
import { DashboardView } from './components/DashboardView.jsx';
import { InputWorkspace } from './components/InputWorkspace.jsx';
import { AnalysisView } from './components/AnalysisView.jsx';
import { BriefEditorView } from './components/BriefEditorView.jsx';
import { DeliverablesView } from './components/DeliverablesView.jsx';
import { QuestionsView } from './components/QuestionsView.jsx';
import { AboutView } from './components/AboutView.jsx';
import { EngineBadge } from './components/Badge.jsx';
import { Toast } from './components/Toast.jsx';
import { PrivacyModal } from './components/PrivacyModal.jsx';
import {
  loadAnalyses,
  saveAnalyses,
  loadActiveAnalysisId,
  saveActiveAnalysisId,
  clearAllStoredData,
} from './utils/storage.js';
import {
  copyToClipboard,
  formatBriefText,
  formatDeliverablesText,
  formatQuestionsText,
  formatCompleteAnalysisText,
} from './utils/formatters.js';
import { exportBriefToPDF } from './utils/pdfExport.js';
import { computeReadinessScore } from '../shared/readiness.js';

function normalizeStoredAnalysis(item) {
  if (!item || typeof item !== 'object') return item;
  const needsReview = Array.isArray(item.needs_review) ? item.needs_review : [];
  return {
    ...item,
    needs_review: needsReview,
    conflicts: Array.isArray(item.conflicts) ? item.conflicts : [],
    readiness: computeReadinessScore({ ...item, needs_review: needsReview }),
  };
}

export default function App() {
  const [analyses, setAnalyses] = useState(() => loadAnalyses().map(normalizeStoredAnalysis));
  const [activeId, setActiveId] = useState(() => loadActiveAnalysisId());
  const [view, setView] = useState('landing'); // 'landing' | 'dashboard' | 'new' | 'analysis' | 'brief' | 'deliverables' | 'questions' | 'about'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [analyseError, setAnalyseError] = useState('');
  const [toast, setToast] = useState(null);
  const [questionVariant, setQuestionVariant] = useState(1);
  const [engineStatus, setEngineStatus] = useState({
    configured: false,
    provider: 'rule-based',
    label: 'Rule-Based Analyser',
  });

  const activeAnalysis = analyses.find((a) => a.id === activeId) || null;

  // Persist analyses & activeId
  useEffect(() => {
    saveAnalyses(analyses);
  }, [analyses]);

  useEffect(() => {
    saveActiveAnalysisId(activeId);
  }, [activeId]);

  // Query backend health / engine status (never exposes secrets)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        const engine = payload?.data?.engine || payload?.engine;
        if (!cancelled && engine) {
          setEngineStatus(engine);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEngineStatus({
            configured: false,
            provider: 'rule-based',
            label: 'Rule-Based Analyser (offline)',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__brToastTimer);
    window.__brToastTimer = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const updateActiveAnalysis = useCallback(
    (updater) => {
      setAnalyses((prev) =>
        prev.map((a) => {
          if (a.id !== activeId) return a;
          const next = updater(a);
          return {
            ...next,
            readiness: computeReadinessScore(next),
          };
        })
      );
    },
    [activeId]
  );

  const handleAnalyse = async (rawText) => {
    setIsAnalysing(true);
    setAnalyseError('');
    try {
      const res = await fetch('/api/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: rawText }),
      });
      const payload = await res.json();
      if (!res.ok || payload?.ok === false) {
        const msg =
          payload?.error?.message ||
          (typeof payload?.error === 'string' ? payload.error : null) ||
          'Could not analyse the request. Please try again.';
        throw new Error(msg);
      }

      const data = payload?.data || payload;
      const newRecord = normalizeStoredAnalysis({
        ...data,
        id: `br-${Date.now()}`,
        edited_brief: null,
      });
      setAnalyses((prev) => [newRecord, ...prev]);
      setActiveId(newRecord.id);
      setQuestionVariant(1);
      setView('analysis');
      const reviewNote =
        newRecord.needs_review?.length > 0
          ? `, ${newRecord.needs_review.length} needs review`
          : '';
      showToast(
        `Analysis complete — ${newRecord.confirmed?.length || 0} confirmed, ${newRecord.missing?.length || 0} missing${reviewNote}.`
      );
    } catch (err) {
      setAnalyseError(
        err.message || 'Unable to reach the BriefReady backend server. Make sure it is running.'
      );
    } finally {
      setIsAnalysing(false);
    }
  };

  const handleOpenAnalysis = (id) => {
    setActiveId(id);
    setView('analysis');
  };

  const handleDeleteAnalysis = (id) => {
    setAnalyses((prev) => {
      const next = prev.filter((a) => a.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id || null);
        if (['analysis', 'brief', 'deliverables', 'questions'].includes(view)) {
          setView(next.length > 0 ? 'dashboard' : 'new');
        }
      }
      return next;
    });
    showToast('Analysis deleted from browser storage.');
  };

  const handleSaveBrief = (updatedBrief, updatedTitle) => {
    updateActiveAnalysis((a) => ({
      ...a,
      project_title: updatedTitle || a.project_title,
      edited_brief: updatedBrief,
    }));
    showToast('Project brief saved.');
  };

  const handleUpdateDeliverables = (nextItems) => {
    updateActiveAnalysis((a) => ({
      ...a,
      deliverable_items: nextItems,
      deliverables: nextItems.map((i) => i.text),
    }));
  };

  const handlePromotePending = (pendingItem) => {
    updateActiveAnalysis((a) => {
      const nextDeliverables = [
        ...(a.deliverable_items || []),
        {
          id: `del-${Date.now()}`,
          text: pendingItem.text,
          checked: false,
          source: 'promoted',
        },
      ];
      const nextPending = (a.pending_items || []).filter((p) => p.id !== pendingItem.id);
      return {
        ...a,
        deliverable_items: nextDeliverables,
        deliverables: nextDeliverables.map((d) => d.text),
        pending_items: nextPending,
      };
    });
    showToast('Moved to Confirmed Deliverables.');
  };

  const handleToggleQuestionAnswered = (qId) => {
    updateActiveAnalysis((a) => ({
      ...a,
      questions: (a.questions || []).map((q) =>
        q.id === qId ? { ...q, answered: !q.answered } : q
      ),
    }));
  };

  const handleRegenerateQuestions = async () => {
    if (!activeAnalysis) return;
    setIsRegenerating(true);
    try {
      const res = await fetch('/api/questions/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          original_request: activeAnalysis.original_request,
          confirmed: activeAnalysis.confirmed,
          unclear: activeAnalysis.unclear,
          missing: activeAnalysis.missing,
          conflicts: activeAnalysis.conflicts,
          needs_review: activeAnalysis.needs_review || [],
          variant: questionVariant,
        }),
      });
      const payload = await res.json();
      if (!res.ok || payload?.ok === false) {
        const msg =
          payload?.error?.message ||
          (typeof payload?.error === 'string' ? payload.error : null) ||
          'Could not regenerate questions.';
        throw new Error(msg);
      }
      const data = payload?.data || payload;
      updateActiveAnalysis((a) => ({
        ...a,
        questions: data.questions || a.questions,
      }));
      setQuestionVariant((v) => v + 1);
      showToast('Clarification questions refreshed.');
    } catch (err) {
      showToast(err.message || 'Failed to regenerate questions.', 'error');
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleCopy = async (text, label) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      showToast(`${label} copied to clipboard.`);
    } else {
      showToast('Could not copy automatically. Please copy manually.', 'error');
    }
  };

  const handleExportPDF = (target = activeAnalysis) => {
    if (!target) return;
    try {
      exportBriefToPDF(target);
      showToast('PDF project brief downloaded.');
    } catch (err) {
      console.error('PDF export error:', err);
      showToast('Could not generate PDF. Please try again.', 'error');
    }
  };

  const handleClearAllData = () => {
    clearAllStoredData();
    setAnalyses([]);
    setActiveId(null);
    setView('dashboard');
    showToast('All local BriefReady data cleared.');
  };

  // Landing Page View
  if (view === 'landing') {
    return (
      <>
        <LandingPage
          hasSavedAnalyses={analyses.length > 0}
          onGetStarted={() => setView('new')}
          onOpenDashboard={() => setView('dashboard')}
          onOpenPrivacy={() => setPrivacyOpen(true)}
        />
        <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  // Workspace Shell
  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900">
      <Sidebar
        activeView={view}
        onNavigate={setView}
        hasActiveAnalysis={Boolean(activeAnalysis)}
        activeAnalysis={activeAnalysis}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onGoLanding={() => setView('landing')}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-10 h-16 border-b border-slate-200/80 bg-white/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {activeAnalysis && ['analysis', 'brief', 'deliverables', 'questions'].includes(view)
                  ? activeAnalysis.project_title
                  : view === 'dashboard'
                  ? 'Workspace Dashboard'
                  : view === 'new'
                  ? 'New Analysis'
                  : 'About BriefReady'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <EngineBadge
                engineStatus={engineStatus}
                activeAnalysis={
                  ['analysis', 'brief', 'deliverables', 'questions'].includes(view)
                    ? activeAnalysis
                    : null
                }
              />
            </div>

            {activeAnalysis && ['analysis', 'brief', 'deliverables', 'questions'].includes(view) ? (
              <button
                onClick={() => handleExportPDF(activeAnalysis)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export PDF</span>
              </button>
            ) : (
              view !== 'new' && (
                <button
                  onClick={() => setView('new')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 transition"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  New Brief
                </button>
              )
            )}
          </div>
        </header>

        {/* Quick Sub-Tab Bar when viewing an active project */}
        {activeAnalysis && ['analysis', 'brief', 'deliverables', 'questions'].includes(view) && (
          <div className="border-b border-slate-200/80 bg-white px-4 sm:px-6 overflow-x-auto scrollbar-thin">
            <div className="flex items-center gap-5 min-w-max">
              {[
                { id: 'analysis', label: 'Analysis & Evidence' },
                { id: 'brief', label: 'Project Brief (11 Sections)' },
                { id: 'deliverables', label: `Deliverables (${activeAnalysis.deliverable_items?.length || 0})` },
                {
                  id: 'questions',
                  label: `Client Questions (${(activeAnalysis.questions || []).filter((q) => !q.answered).length})`,
                },
              ].map((t) => {
                const active = view === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setView(t.id)}
                    className={`border-b-2 py-2.5 text-xs font-semibold transition whitespace-nowrap ${
                      active
                        ? 'border-brand-600 text-brand-700'
                        : 'border-transparent text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {view === 'dashboard' && (
            <DashboardView
              analyses={analyses}
              activeAnalysisId={activeId}
              onNewAnalysis={() => setView('new')}
              onOpenAnalysis={handleOpenAnalysis}
              onDeleteAnalysis={handleDeleteAnalysis}
              onExportPDF={handleExportPDF}
            />
          )}

          {view === 'new' && (
            <InputWorkspace
              onAnalyse={handleAnalyse}
              isAnalysing={isAnalysing}
              error={analyseError}
              engineStatus={engineStatus}
            />
          )}

          {view === 'analysis' && activeAnalysis && (
            <AnalysisView
              analysis={activeAnalysis}
              onCopyOriginal={() => handleCopy(activeAnalysis.original_request, 'Original request')}
              onCopyComplete={() =>
                handleCopy(formatCompleteAnalysisText(activeAnalysis), 'Complete analysis')
              }
              onGoBrief={() => setView('brief')}
              onGoQuestions={() => setView('questions')}
            />
          )}

          {view === 'brief' && activeAnalysis && (
            <BriefEditorView
              analysis={activeAnalysis}
              onSaveBrief={handleSaveBrief}
              onCopyBrief={() => handleCopy(formatBriefText(activeAnalysis), 'Project brief')}
              onExportPDF={() => handleExportPDF(activeAnalysis)}
            />
          )}

          {view === 'deliverables' && activeAnalysis && (
            <DeliverablesView
              analysis={activeAnalysis}
              onUpdateDeliverables={handleUpdateDeliverables}
              onPromotePending={handlePromotePending}
              onCopyDeliverables={() =>
                handleCopy(formatDeliverablesText(activeAnalysis), 'Deliverables checklist')
              }
            />
          )}

          {view === 'questions' && activeAnalysis && (
            <QuestionsView
              analysis={activeAnalysis}
              onCopyQuestion={(q) => handleCopy(q, 'Question')}
              onCopyAllQuestions={() =>
                handleCopy(formatQuestionsText(activeAnalysis), 'All clarification questions')
              }
              onRegenerate={handleRegenerateQuestions}
              isRegenerating={isRegenerating}
              onToggleAnswered={handleToggleQuestionAnswered}
            />
          )}

          {view === 'about' && (
            <AboutView
              engineStatus={engineStatus}
              savedCount={analyses.length}
              onClearAllData={handleClearAllData}
            />
          )}
        </main>

        {/* Subtle Workspace Footer */}
        <footer className="border-t border-slate-200/70 bg-white px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            BriefReady — Automated analysis should always be reviewed before sending to a client.
          </span>
          <button
            onClick={() => setPrivacyOpen(true)}
            className="font-medium text-slate-600 hover:text-brand-700 transition"
          >
            Privacy &amp; Responsible AI
          </button>
        </footer>
      </div>

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
