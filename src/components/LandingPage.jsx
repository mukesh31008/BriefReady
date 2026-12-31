import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Quote,
  FileCheck2,
  MessageSquareText,
  ShieldCheck,
  ClipboardList,
  Download,
  Eye,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Logo } from './Logo.jsx';

export function LandingPage({ onGetStarted, onOpenDashboard, onOpenPrivacy, hasSavedAnalyses }) {
  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] text-slate-900 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="focus:outline-none"
          >
            <Logo />
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <button onClick={() => scrollTo('how-it-works')} className="hover:text-slate-900 transition">
              How It Works
            </button>
            <button onClick={() => scrollTo('features')} className="hover:text-slate-900 transition">
              Features
            </button>
            <button onClick={() => scrollTo('benefits')} className="hover:text-slate-900 transition">
              Why BriefReady
            </button>
            <button onClick={() => scrollTo('about')} className="hover:text-slate-900 transition">
              About
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            {hasSavedAnalyses && (
              <button
                onClick={onOpenDashboard}
                className="hidden sm:inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                Open Dashboard
              </button>
            )}
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-slate-800 transition"
            >
              Start Reviewing
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="absolute inset-0 bg-grid-subtle opacity-60 pointer-events-none" />
        <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-brand-50/60 to-transparent pointer-events-none" />

        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-soft mb-6">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Evidence-based brief review · Zero silent assumptions
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight text-slate-900 leading-[1.08]">
              Turn Unclear Requests Into Clear Project Briefs.
            </h1>

            <p className="mt-6 text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Stop guessing what your clients mean. Transform incomplete project requests into
              structured, actionable briefs with BriefReady.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={onGetStarted}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 transition-colors"
              >
                Create Your First Brief
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                onClick={() => scrollTo('how-it-works')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition"
              >
                See How It Works
              </button>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              No sign-up required · Browser-local privacy · Export to PDF
            </p>
          </div>

          {/* Realistic Dashboard Preview Card */}
          <div className="mt-14 lg:mt-16 mx-auto max-w-5xl">
            <div className="rounded-2xl border border-slate-200 bg-white shadow-elevated overflow-hidden">
              {/* Mock Window Bar */}
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="ml-3 text-xs font-medium text-slate-500 font-mono">
                    briefready / review / restaurant-website
                  </span>
                </div>
                <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  Illustrative Preview
                </span>
              </div>

              {/* Split Preview Content */}
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                {/* Left: Original Quote Highlights */}
                <div className="lg:col-span-5 p-5 sm:p-6 bg-slate-50/50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      Original Client Request
                    </span>
                    <span className="text-[11px] text-slate-400">Evidence linked</span>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-700">
                    &ldquo;Build a{' '}
                    <span className="bg-amber-100 text-amber-900 border-b-2 border-amber-500 px-1 rounded-sm">
                      modern
                    </span>{' '}
                    <span className="bg-emerald-100 text-emerald-900 border-b-2 border-emerald-500 px-1 rounded-sm">
                      website for a restaurant
                    </span>{' '}
                    <span className="bg-amber-100 text-amber-900 border-b-2 border-amber-500 px-1 rounded-sm">
                      quickly
                    </span>
                    . Include{' '}
                    <span className="bg-emerald-100 text-emerald-900 border-b-2 border-emerald-500 px-1 rounded-sm">
                      online booking
                    </span>{' '}
                    and a{' '}
                    <span className="bg-emerald-100 text-emerald-900 border-b-2 border-emerald-500 px-1 rounded-sm">
                      menu page
                    </span>
                    .{' '}
                    <span className="bg-emerald-100 text-emerald-900 border-b-2 border-emerald-500 px-1 rounded-sm">
                      I will provide the logo
                    </span>
                    .&rdquo;
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium">
                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> 4 Confirmed
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-amber-700">
                      <span className="h-2 w-2 rounded-full bg-amber-500" /> 3 Unclear
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-orange-700">
                      <span className="h-2 w-2 rounded-full bg-orange-500" /> 9 Missing
                    </span>
                  </div>
                </div>

                {/* Right: Classified Cards */}
                <div className="lg:col-span-7 p-5 sm:p-6 space-y-3 bg-white">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        CONFIRMED · Deliverable
                      </span>
                      <span className="text-[11px] font-mono text-emerald-700/80">
                        &ldquo;menu page&rdquo;
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      Menu page explicitly requested in project scope
                    </p>
                  </div>

                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                        UNCLEAR · Vague Timeline
                      </span>
                      <span className="text-[11px] font-mono text-amber-800/80">
                        &ldquo;quickly&rdquo;
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      No exact deadline — clarify target launch date before quoting
                    </p>
                  </div>

                  <div className="rounded-xl border border-orange-200 bg-orange-50/70 p-3.5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-800">
                        <HelpCircle className="h-3.5 w-3.5 text-orange-600" />
                        MISSING · High Priority
                      </span>
                      <span className="text-[11px] font-medium text-orange-700">
                        To be confirmed
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      Number of pages, budget range, hosting owner &amp; approval criteria
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <FileCheck2 className="h-3.5 w-3.5 text-brand-600" />
                      11-section editable brief ready
                    </span>
                    <button
                      onClick={onGetStarted}
                      className="font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
                    >
                      Try with your own request <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three-Step Workflow */}
      <section id="how-it-works" className="py-20 bg-[#F8F9FB] border-b border-slate-200/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-2">
              Three-Step Workflow
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              From messy client email to sign-off-ready brief.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Paste the raw request',
                desc: 'Drop in an email, Slack message, WhatsApp note, or rough discovery call summary — messy wording and all.',
                icon: MessageSquareText,
              },
              {
                step: '02',
                title: 'Inspect evidence & gaps',
                desc: 'BriefReady separates Confirmed facts, Unclear phrases, Missing decisions, and potential conflicts — every claim backed by an exact quote.',
                icon: Quote,
              },
              {
                step: '03',
                title: 'Edit brief & clarify fast',
                desc: 'Adjust the 11-section assumption-free brief, manage deliverables, copy prioritised client questions, and export a polished PDF.',
                icon: Download,
              },
            ].map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-card hover:border-slate-300 transition"
              >
                <div className="flex items-center justify-between mb-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700 border border-brand-100">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-400">{item.step}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits / Core Principles */}
      <section id="benefits" className="py-20 bg-white border-b border-slate-200/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-2">
                Why BriefReady
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
                Built to eliminate scope creep before line one of code.
              </h2>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Most AI tools politely fill in the blanks — inventing timelines, features, and design
                promises you never agreed to. BriefReady does the opposite: it protects your margin
                by showing exactly what is confirmed and what is still missing.
              </p>
              <button
                onClick={onGetStarted}
                className="mt-7 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition"
              >
                Analyse a Request Now
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  title: 'Evidence-Based Classification',
                  desc: 'Every confirmed and unclear item quotes the exact phrase from the original request so nothing is lost in translation.',
                  accent: 'border-l-emerald-500',
                },
                {
                  title: 'Assumption-Free Briefs',
                  desc: 'Unspecified fields strictly read "To be confirmed" — never invented deadlines, page counts, tech stacks, or budgets.',
                  accent: 'border-l-brand-600',
                },
                {
                  title: 'Prioritised Client Questions',
                  desc: 'Questions are ranked High, Medium, and Low based on impact to scope, cost, timeline, and final delivery.',
                  accent: 'border-l-amber-500',
                },
                {
                  title: 'Smart Conflict Detection',
                  desc: 'Flags risky contradictions like "simple static site" alongside payments, login, or multi-language scope.',
                  accent: 'border-l-orange-500',
                },
              ].map((b) => (
                <div
                  key={b.title}
                  className={`rounded-xl border border-slate-200 border-l-4 ${b.accent} bg-[#F8F9FB] p-5`}
                >
                  <h3 className="font-display text-base font-bold text-slate-900">{b.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{b.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section id="features" className="py-20 bg-[#F8F9FB] border-b border-slate-200/70">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 mb-2">
              Feature Highlights
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
              Everything you need to run crisp discovery.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: Eye,
                title: 'Smart Ambiguity Detection',
                desc: 'Highlights vague expressions like "modern", "quickly", "ASAP", "user-friendly", and underspecified features directly inside the request.',
              },
              {
                icon: FileCheck2,
                title: '11-Section Editable Brief',
                desc: 'Separates client and developer responsibilities, overview, deliverables, timeline, and acceptance criteria — every section fully editable.',
              },
              {
                icon: ClipboardList,
                title: 'Deliverables Checklist',
                desc: 'Tracks confirmed deliverables separately from Pending Confirmation items. Add, edit, check off, or remove tasks freely.',
              },
              {
                icon: Layers,
                title: 'Side-by-Side Verification',
                desc: 'Original request sits on the left; classified cards sit on the right. Click any requirement to highlight its source quote.',
              },
              {
                icon: Download,
                title: 'One-Click Copy & PDF Export',
                desc: 'Copy brief, checklist, questions, or full analysis — or download a branded, client-ready PDF document in seconds.',
              },
              {
                icon: ShieldCheck,
                title: 'Transparent Engine & Privacy',
                desc: 'Uses a real server-side LLM when an API key is configured, or honestly labels its deterministic local rule engine fallback.',
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-800 mb-4">
                  <feat.icon className="h-4.5 w-4.5 h-[18px] w-[18px]" />
                </div>
                <h3 className="font-display text-[15px] font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About / CTA Band */}
      <section id="about" className="py-16 bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-200 mb-4">
              <Sparkles className="h-3.5 w-3.5" />
              About BriefReady
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Built for freelancers, developers, designers &amp; small teams.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
              BriefReady prioritises accuracy, transparency, and user control over hype. Every
              automated suggestion is verifiable, editable, and stored privately in your browser
              for the MVP.
            </p>
          </div>
          <button
            onClick={onGetStarted}
            className="shrink-0 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-slate-900 hover:bg-indigo-50 transition"
          >
            Create Your First Brief
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800/80">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <Logo light size="sm" />
            <p className="mt-2 text-xs text-slate-500">
              Evidence-based project brief review. Never assumes what your client didn&rsquo;t say.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm">
            <button onClick={() => scrollTo('about')} className="hover:text-white transition">
              About
            </button>
            <button onClick={() => scrollTo('features')} className="hover:text-white transition">
              Features
            </button>
            <button onClick={onOpenPrivacy} className="hover:text-white transition">
              Privacy
            </button>
            <button onClick={onGetStarted} className="text-indigo-300 hover:text-white transition font-medium">
              Launch App →
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
