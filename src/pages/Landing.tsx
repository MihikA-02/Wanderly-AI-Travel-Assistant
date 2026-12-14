import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CloudRain,
  Compass,
  Globe2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sun,
  Wallet,
} from 'lucide-react';
import { IMAGES } from '../assets/images';
import { SafeImage } from '../components/common/SafeImage';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../utils/routes';

export const Landing: React.FC = () => {
  const { user } = useAuth();
  const [selectedDemoDay, setSelectedDemoDay] = useState<1 | 2 | 3>(3);
  const [rainAdapted, setRainAdapted] = useState(false);

  const demoDays = {
    1: {
      label: 'Day 01 · 20 Dec',
      weather: 'Sunny · 26°C',
      status: 'Good',
      items: [
        { time: '09:00 AM', title: 'Hawa Mahal & Pink City Walk', setting: 'Outdoor', cost: '₹650' },
        { time: '12:30 PM', title: 'Johari Bazaar Haveli Lunch', setting: 'Indoor', cost: '₹1,400' },
      ],
    },
    2: {
      label: 'Day 02 · 21 Dec',
      weather: 'Partly cloudy · 24°C',
      status: 'Good',
      items: [
        { time: '09:30 AM', title: 'Albert Hall Museum Galleries', setting: 'Indoor', cost: '₹450' },
        { time: '04:00 PM', title: 'Jal Mahal Lakeside Promenade', setting: 'Outdoor', cost: '₹350' },
      ],
    },
    3: {
      label: 'Day 03 · 22 Dec',
      weather: 'Heavy rain · 20°C (85% rain)',
      status: 'Alert',
      items: rainAdapted
        ? [
            {
              time: '09:00 AM',
              title: 'City Palace Royal Museum',
              setting: 'Indoor (Adapted)',
              cost: '₹700',
            },
            {
              time: '04:30 PM',
              title: 'Rajasthani Culinary & Spice Workshop',
              setting: 'Indoor (Adapted)',
              cost: '₹1,100',
            },
          ]
        : [
            {
              time: '09:00 AM',
              title: 'Amer Fort Rampart Exploration',
              setting: 'Outdoor · Rain Risk',
              cost: '₹750',
            },
            {
              time: '04:30 PM',
              title: 'Nahargarh Fort Sunset Ridge',
              setting: 'Outdoor · Rain Risk',
              cost: '₹600',
            },
          ],
    },
  };

  const activeDemo = demoDays[selectedDemoDay];

  const capabilities = [
    {
      icon: Sparkles,
      label: 'AI itinerary synthesis',
      detail: 'Tailored to pace, group, and budget',
    },
    {
      icon: CloudRain,
      label: '16-day forecast telemetry',
      detail: 'Automated indoor backup swaps',
    },
    {
      icon: Globe2,
      label: 'Real venue grounding',
      detail: 'Coordinates, hours, and POIs',
    },
    {
      icon: Lock,
      label: 'Locked FX ledger',
      detail: 'Historical conversion accuracy',
    },
  ];

  return (
    <div className="bg-[#080D16] text-slate-100">
      {/* Hero Section */}
      <section id="top" className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="lg:col-span-5 flex flex-col justify-center"
          >
            <div className="inline-flex items-center gap-2 self-start rounded-full border border-teal-500/25 bg-teal-500/10 px-3 py-1 text-xs font-medium text-teal-300 mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-teal-400" />
              <span>Your journey · Your plan · Always adaptive</span>
            </div>

            <h1
              style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.6rem)', textWrap: 'balance' }}
              className="font-display font-bold leading-[1.08] tracking-tight text-white mb-5"
            >
              Your next journey. Intelligently planned.
            </h1>

            <p className="text-base text-slate-300 leading-relaxed mb-8 max-w-xl">
              Wanderly pairs AI itinerary design with real-time weather disruption swaps and
              multi-currency expense tracking in one dark-mode travel command center.
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to={user ? ROUTES.dashboard : ROUTES.plan}
                className="group inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm px-6 py-3 transition-all whitespace-nowrap shrink-0 shadow-sm"
              >
                <span>{user ? 'Go to Dashboard' : 'Start Planning'}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to={ROUTES.howItWorks}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 hover:border-white/30 bg-white/[0.03] hover:bg-white/[0.06] text-slate-100 font-medium text-sm px-5 py-3 transition-colors whitespace-nowrap shrink-0"
              >
                <span>How It Works</span>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-7 relative rounded-[20px] overflow-hidden border border-white/10 min-h-[380px] lg:min-h-[470px] shadow-2xl"
          >
            <SafeImage
              src={IMAGES.amalfi}
              alt="Cliffside Mediterranean terrace overlooking the sea at golden hour"
              className="w-full h-full object-cover"
              fallbackLabel="Amalfi Coast Command View"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080D16]/95 via-[#080D16]/30 to-transparent" />

            <div className="absolute top-5 left-5 right-5 flex items-center justify-between gap-3">
              <span className="rounded-full border border-white/15 bg-[#0C1422]/75 backdrop-blur-md px-3 py-1 text-[11px] font-mono text-slate-200">
                COMMAND CENTER · LIVE TELEMETRY
              </span>
              <span className="hidden sm:inline-flex rounded-full border border-teal-500/30 bg-[#0C1422]/75 backdrop-blur-md px-3 py-1 text-[11px] font-mono text-teal-300">
                16-Day Forecast Synced
              </span>
            </div>

            {/* Selective glassmorphic floating weather alert & itinerary preview */}
            <div className="absolute bottom-5 left-5 right-5 grid sm:grid-cols-2 gap-3.5">
              <div className="rounded-2xl border border-white/15 bg-[#0C1422]/80 backdrop-blur-md p-4">
                <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                  <span className="font-medium text-[#F97066] inline-flex items-center gap-1.5">
                    <CloudRain className="w-3.5 h-3.5" />
                    Day 03 Rain Alert
                  </span>
                  <span className="font-mono tabular-nums">85% · 20°C</span>
                </div>
                <p className="text-sm font-semibold text-white">
                  2 outdoor ridge stops ready for indoor swap
                </p>
              </div>

              <div className="rounded-2xl border border-white/15 bg-[#0C1422]/80 backdrop-blur-md p-4">
                <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                  <span className="font-medium text-teal-400">Trip Budget Control</span>
                  <span className="font-mono tabular-nums">30% utilized</span>
                </div>
                <p className="text-sm font-semibold text-white font-mono tabular-nums">
                  ₹12,000 spent / ₹40,000 cap
                </p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Clean Capability Strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {capabilities.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.label}
                className="rounded-2xl border border-white/[0.07] bg-[#0C1320] px-4 py-3.5 flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-teal-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{cap.label}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{cap.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 1: How it works — Plan, Adapt, Track */}
      <section id="how-it-works" className="border-t border-white/[0.08] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-teal-400 mb-2">Core Architecture</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mb-3">
                Three connected systems for calm travel execution
              </h2>
              <p className="text-slate-400 text-sm sm:text-base">
                Built to replace scattered spreadsheets, weather guesswork, and manual currency math.
              </p>
            </div>
            <Link
              to={ROUTES.howItWorks}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-400 hover:text-teal-300 transition-colors whitespace-nowrap shrink-0"
            >
              <span>Explore full workflow</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="rounded-[18px] border border-white/[0.08] hover:border-teal-500/30 bg-[#0F1726] p-6 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-teal-500/12 border border-teal-500/25 flex items-center justify-center mb-5">
                <Compass className="w-5 h-5 text-teal-400" />
              </div>
              <p className="text-xs font-mono text-teal-400 mb-1.5">01. Plan intelligently</p>
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                Preference-tuned AI itineraries
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Generate day-by-day schedules calibrated to your travel pace, group type, budget
                ceiling, and real destination venues.
              </p>
            </div>

            <div className="rounded-[18px] border border-white/[0.08] hover:border-[#F97066]/30 bg-[#0F1726] p-6 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-[#F97066]/12 border border-[#F97066]/25 flex items-center justify-center mb-5">
                <RefreshCw className="w-5 h-5 text-[#F97066]" />
              </div>
              <p className="text-xs font-mono text-[#F97066] mb-1.5">02. Adapt automatically</p>
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                Weather-aware activity swaps
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                When rain or high wind threatens outdoor stops, inspect sheltered indoor alternatives
                with cost deltas and approve in one transaction.
              </p>
            </div>

            <div className="rounded-[18px] border border-white/[0.08] hover:border-teal-500/30 bg-[#0F1726] p-6 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-teal-500/12 border border-teal-500/25 flex items-center justify-center mb-5">
                <Wallet className="w-5 h-5 text-teal-400" />
              </div>
              <p className="text-xs font-mono text-teal-400 mb-1.5">03. Stay in control</p>
              <h3 className="font-display text-lg font-semibold text-white mb-2">
                Planned vs actual finance ledger
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Log multi-currency receipts with locked historical conversion rates and monitor daily
                spend against your planned itinerary.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 & 3: Interactive Sample Itinerary + Weather Adaptation Demo */}
      <section
        id="sample-itinerary"
        className="border-t border-white/[0.08] bg-[#0B111C] py-16 lg:py-20"
      >
        <div id="weather-engine" className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium text-teal-400 mb-2">Interactive preview</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mb-4">
                Watch Day 03 adapt when heavy rain hits Jaipur
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed mb-6">
                Switch between itinerary days or test the weather replacement trigger below. Every
                approved change updates both your schedule and daily cost atomically.
              </p>

              <div className="flex flex-wrap gap-2 mb-6">
                {([1, 2, 3] as const).map((dayNum) => (
                  <button
                    key={dayNum}
                    type="button"
                    onClick={() => setSelectedDemoDay(dayNum)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      selectedDemoDay === dayNum
                        ? 'bg-teal-500 text-slate-950'
                        : 'bg-white/[0.04] text-slate-300 hover:bg-white/[0.08] border border-white/10'
                    }`}
                  >
                    {demoDays[dayNum].label}
                  </button>
                ))}
              </div>

              {selectedDemoDay === 3 && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl border border-[#F97066]/30 bg-[#F97066]/10 backdrop-blur-md p-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#F97066] inline-flex items-center gap-1.5">
                      <CloudRain className="w-4 h-4" />
                      Weather disruption detected
                    </span>
                    <span className="text-xs font-mono text-slate-300 tabular-nums">85% rain</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mb-3">
                    Heavy rainfall forecast for Day 03. Swap Amer Fort &amp; Nahargarh Ridge for
                    covered cultural venues.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRainAdapted((v) => !v)}
                    className="px-3.5 py-2 rounded-xl bg-white text-slate-950 hover:bg-slate-200 text-xs font-semibold transition-colors"
                  >
                    {rainAdapted ? 'Revert to Original Plan' : 'Apply Indoor Replacements'}
                  </button>
                </motion.div>
              )}
            </div>

            <div className="lg:col-span-7 rounded-[20px] border border-white/10 bg-[#101827] p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/[0.08]">
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Jaipur, India · {activeDemo.label}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {activeDemo.weather} · Status: {activeDemo.status}
                  </p>
                </div>
                {activeDemo.status === 'Good' ? (
                  <Sun className="w-5 h-5 text-teal-400" />
                ) : (
                  <CloudRain className="w-5 h-5 text-[#F97066]" />
                )}
              </div>

              <div className="space-y-3">
                {activeDemo.items.map((item) => (
                  <motion.div
                    key={`${selectedDemoDay}-${item.title}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-white/[0.07] bg-[#0B1220] px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                        <span className="font-mono tabular-nums">{item.time}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.setting.includes('Risk')
                              ? 'text-[#F97066]'
                              : item.setting.includes('Adapted')
                                ? 'text-teal-400'
                                : 'text-slate-300'
                          }
                        >
                          {item.setting}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-white truncate">{item.title}</p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-slate-200 tabular-nums shrink-0">
                      {item.cost}
                    </span>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Budget Management Showcase */}
      <section id="budget-control" className="border-t border-white/[0.08] py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 rounded-[20px] border border-white/10 bg-[#0F1726] p-6">
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/[0.08]">
                <div>
                  <p className="text-xs text-slate-400">Multi-currency ledger</p>
                  <h3 className="font-display text-lg font-semibold text-white">
                    Locked Historical Exchange Rates
                  </h3>
                </div>
                <ShieldCheck className="w-5 h-5 text-teal-400" />
              </div>

              <div className="grid sm:grid-cols-3 gap-4 mb-5">
                <div className="rounded-xl bg-[#0B1220] border border-white/[0.07] p-4">
                  <p className="text-xs text-slate-400 mb-1">Original spend</p>
                  <p className="font-mono text-xl font-semibold text-white tabular-nums">$20.00</p>
                  <p className="text-xs text-slate-400 mt-0.5">USD</p>
                </div>
                <div className="rounded-xl bg-[#0B1220] border border-white/[0.07] p-4">
                  <p className="text-xs text-slate-400 mb-1">Converted base</p>
                  <p className="font-mono text-xl font-semibold text-teal-400 tabular-nums">
                    ₹1,700
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">INR</p>
                </div>
                <div className="rounded-xl bg-[#0B1220] border border-white/[0.07] p-4">
                  <p className="text-xs text-slate-400 mb-1">Locked rate</p>
                  <p className="font-mono text-base font-semibold text-slate-200 tabular-nums mt-1">
                    1 USD = ₹85
                  </p>
                  <p className="text-xs text-slate-400 mt-1">10 Dec 2026</p>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Historical expenses retain their original currency, converted value, and conversion
                date so future rate shifts never distort past trip accounting.
              </p>
            </div>

            <div className="lg:col-span-6">
              <p className="text-xs font-medium text-teal-400 mb-2">Financial clarity</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mb-4">
                Planned vs actual spend, calculated from your real itinerary
              </h2>
              <p className="text-sm sm:text-base text-slate-400 leading-relaxed mb-6">
                Every activity estimate feeds directly into your daily planned budget. Log receipts
                in any currency and compare category breakdown, remaining runway, and actual spend
                without guesswork.
              </p>
              <Link
                to={ROUTES.budget}
                className="inline-flex items-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 font-semibold text-sm px-5 py-2.5 transition-colors"
              >
                <span>Inspect Budget Tracker</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-white/[0.08] bg-[#0B111C] py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2
            style={{ textWrap: 'balance' }}
            className="font-display text-2xl sm:text-4xl font-bold text-white tracking-tight mb-4"
          >
            Ready to launch your adaptive trip workspace?
          </h2>
          <p className="text-sm sm:text-base text-slate-400 mb-8 max-w-xl mx-auto">
            Explore your planned itineraries or generate a custom weather-aware trip in minutes.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to={ROUTES.plan}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm px-7 py-3.5 transition-colors"
            >
              <span>Start Planning</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to={ROUTES.dashboard}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 hover:border-white/30 bg-white/[0.03] hover:bg-white/[0.06] text-slate-100 font-medium text-sm px-6 py-3.5 transition-colors"
            >
              <span>Enter Workspace</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
