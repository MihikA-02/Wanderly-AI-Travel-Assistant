import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CloudRain,
  Compass,
  MapPin,
  RefreshCw,
  Sliders,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { ROUTES } from '../utils/routes';

const ENGINES = [
  {
    step: '01',
    title: 'Preference-Tuned AI Planning',
    subtitle: 'Groq + OpenTripMap POI Grounding',
    description:
      'Discover real destination attractions and build day-by-day schedules calibrated to your travel pace, group size, interests, and budget ceiling.',
    icon: Compass,
    accent: 'teal',
  },
  {
    step: '02',
    title: 'Weather Intelligence & Swaps',
    subtitle: 'Open-Meteo 16-Day Telemetry',
    description:
      'When rain or high winds threaten outdoor activities, Wayfarer surfaces sheltered indoor alternatives with exact cost differences and applies swaps in one click.',
    icon: RefreshCw,
    accent: 'coral',
  },
  {
    step: '03',
    title: 'Multi-Currency Finance Ledger',
    subtitle: 'Planned vs. Actual Tracking',
    description:
      'Every activity estimate contributes to your planned total. Log receipts in any supported currency with locked historical exchange rates.',
    icon: Wallet,
    accent: 'teal',
  },
] as const;

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Destination & Details',
    detail: 'Search any global city to pull coordinates and timezone.',
    icon: MapPin,
  },
  {
    num: '02',
    title: 'Dates & Telemetry',
    detail: 'Select travel dates and inspect live 16-day weather readiness.',
    icon: Calendar,
  },
  {
    num: '03',
    title: 'Budget & Currency',
    detail: 'Set your total cap and view daily category targets.',
    icon: Wallet,
  },
  {
    num: '04',
    title: 'Travel Preferences',
    detail: 'Pick travel style, group type, pace, and interests.',
    icon: Sliders,
  },
  {
    num: '05',
    title: 'Live Generation',
    detail: 'Streamed itinerary synthesis with editable day timelines.',
    icon: Sparkles,
  },
];

export const HowItWorks: React.FC = () => {
  return (
    <div className="bg-[#080D16] text-slate-100">
      {/* Header */}
      <section className="max-w-7xl mx-auto px-6 pt-14 pb-12 lg:pt-20 lg:pb-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="max-w-3xl"
        >
          <p className="text-xs font-medium tracking-wide text-teal-400 mb-3">
            System Architecture · Workflow
          </p>
          <h1
            style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', textWrap: 'balance' }}
            className="font-display font-bold leading-[1.1] tracking-tight text-white mb-5"
          >
            How Wayfarer turns travel intent into an adaptive command plan
          </h1>
          <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
            Every trip combines real attraction discovery, live weather risk monitoring, and
            locked-rate expense tracking in a single connected workspace.
          </p>
        </motion.div>
      </section>

      {/* Core Engines */}
      <section className="border-t border-white/[0.08] py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-3 gap-6">
            {ENGINES.map((engine, idx) => {
              const Icon = engine.icon;
              const isCoral = engine.accent === 'coral';
              return (
                <motion.div
                  key={engine.step}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.3, delay: idx * 0.06 }}
                  className="rounded-[18px] border border-white/[0.08] bg-[#0F1726] p-6 flex flex-col"
                >
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-5 ${
                      isCoral
                        ? 'bg-[#F97066]/12 border-[#F97066]/25 text-[#F97066]'
                        : 'bg-teal-500/12 border-teal-500/25 text-teal-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <p
                    className={`text-xs font-mono mb-1 ${
                      isCoral ? 'text-[#F97066]' : 'text-teal-400'
                    }`}
                  >
                    {engine.step} · {engine.subtitle}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-white mb-2.5">
                    {engine.title}
                  </h2>
                  <p className="text-sm text-slate-400 leading-relaxed">{engine.description}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5-Step Guided Planning Flow */}
      <section className="border-t border-white/[0.08] bg-[#0B111C] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-teal-400 mb-2">Guided Trip Builder</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mb-3">
              Five structured steps from idea to day-by-day timeline
            </h2>
            <p className="text-sm text-slate-400">
              Your trip inputs flow through a streamed pipeline without guesswork or hidden fees.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {WORKFLOW_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="rounded-2xl border border-white/[0.08] bg-[#101827] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-teal-400">
                      Step {step.num}
                    </span>
                    <Icon className="w-4 h-4 text-slate-400" />
                  </div>
                  <h3 className="font-display text-sm font-semibold text-white">{step.title}</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{step.detail}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 rounded-[20px] border border-white/10 bg-[#101827] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-[#F97066]/12 border border-[#F97066]/25 flex items-center justify-center shrink-0">
                <CloudRain className="w-5 h-5 text-[#F97066]" />
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Ready to build your itinerary?
                </h3>
                <p className="text-sm text-slate-400 mt-1">
                  Launch the 5-step planner or review existing trips in your workspace.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to={ROUTES.dashboard}
                className="px-4 py-2.5 rounded-xl border border-white/15 hover:border-white/30 bg-white/[0.03] hover:bg-white/[0.06] text-slate-200 text-xs font-semibold transition-colors"
              >
                Open Dashboard
              </Link>
              <Link
                to={ROUTES.plan}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-semibold transition-colors"
              >
                <span>Start Planning</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
