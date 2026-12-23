import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useInView, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  Building2,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  HardHat,
  Package,
  ShieldCheck,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import heroImg from '@/assets/hero-construction.jpg';
import { Logo } from '@/components/Logo';

const CAPABILITIES = [
  { icon: Building2, title: 'Project Controls', desc: 'End-to-end lifecycle tracking from land prep and milestones to final commissioning.' },
  { icon: Package, title: 'Material Inventory', desc: 'Live cement, steel, sand, and aggregate ledgers with automatic low-stock threshold alerts.' },
  { icon: HardHat, title: 'Labour Force', desc: 'Daily attendance, skill matrices, overtime calculation, and wage expenditure tracking.' },
  { icon: Truck, title: 'Equipment Fleet', desc: 'Utilization monitoring, downtime logs, rental cost control, and preventive maintenance.' },
  { icon: Wallet, title: 'Budget Estimation', desc: 'Multi-category cost baselines compared in real time against invoiced actual expenditure.' },
  { icon: CalendarRange, title: 'Gantt Scheduling', desc: 'Dependency-linked schedules that flag critical-path slips and allow instant rescheduling.' },
];

const AI_MODELS = [
  {
    tag: 'Model 01',
    title: 'Cost Overrun Prediction',
    algo: 'XGBoost + Logistic Regression',
    metric: '94.1% cls acc',
    score: 94,
    desc: 'Projects final construction cost, deviation variance, and overrun probability from live burn rates and price indices.',
  },
  {
    tag: 'Model 02',
    title: 'Construction Delay Forecasting',
    algo: 'Random Forest Ensemble',
    metric: 'R² 0.876',
    score: 88,
    desc: 'Estimates schedule slip in days using milestone velocity, labour gaps, material shortages, downtime, and logged weather.',
  },
  {
    tag: 'Model 03',
    title: 'Resource & Demand Planning',
    algo: 'Multi-Output Random Forest',
    metric: 'R² 0.978 (cement)',
    score: 97,
    desc: 'Forecasts 30-day cement, steel, sand, brick, crew headcount, and fleet utilization needs against live stock.',
  },
];

const STEPS = [
  { num: '01', title: 'Connect Projects & Baselines', desc: 'Configure sites, BOQ budget categories, schedules, suppliers, crews, and fleet assets with role-based access.' },
  { num: '02', title: 'Capture Daily Field Telemetry', desc: 'Site engineers and inventory managers log progress, consumption, attendance, expenses, and weather disruptions.' },
  { num: '03', title: 'Run Local ML Intelligence', desc: 'Scikit-learn and XGBoost pipelines analyze live records locally—no paid external AI APIs required.' },
  { num: '04', title: 'Act Before Risk Compounds', desc: 'Receive prioritized cost-control actions, reorder recommendations, and reschedule alerts with exportable PDF/Excel reports.' },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote: 'Replacing disconnected spreadsheets with BuildIntel gave our project directors early visibility into steel price creep three months before handover.',
    author: 'Rachel Lin',
    role: 'VP of Capital Projects, Harborline Builders (Sample)',
  },
  {
    quote: 'Having local ML models flag schedule slip alongside our actual Gantt activities changed how we run weekly site coordination meetings.',
    author: 'Vikram Deshmukh',
    role: 'Senior Project Manager, Meridian Civil (Sample)',
  },
  {
    quote: 'Automated low-stock alerts for cement and rebar alone eliminated four emergency spot-buy orders last quarter.',
    author: 'Thomas Gallagher',
    role: 'Procurement Lead, Crestview Commercial (Sample)',
  },
];

const CountUp: React.FC<{ target: number; suffix?: string; duration?: number }> = ({
  target,
  suffix = '',
  duration = 1100,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {val}
      {suffix}
    </span>
  );
};

const headlineLineVariants = {
  hidden: { y: '110%', opacity: 0 },
  visible: (i: number) => ({
    y: '0%',
    opacity: 1,
    transition: { duration: 0.72, delay: 0.14 + i * 0.11, ease: [0.22, 1, 0.36, 1] },
  }),
};

const revealContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

const revealCard = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
};

export const LandingPage: React.FC = () => {
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: pageProgress } = useScroll();
  const smoothProgress = useSpring(pageProgress, { stiffness: 200, damping: 32, restDelta: 0.001 });

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '20%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.02, 1.12]);
  const heroTextY = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  return (
    <div className="min-h-screen overflow-x-clip bg-offwhite text-charcoal">
      {/* 1. Navigation + Live Scroll Progress Line */}
      <motion.header
        initial={{ y: -64, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="fixed inset-x-0 top-0 z-40 border-b border-offwhite/10 bg-charcoal/88 backdrop-blur-md"
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <Logo inverted />
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-offwhite/75 md:flex">
            {[
              { href: '#capabilities', label: 'Capabilities' },
              { href: '#ai-engine', label: 'AI Intelligence' },
              { href: '#analytics', label: 'Analytics' },
              { href: '#how-it-works', label: 'How It Works' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="group relative py-1 transition-colors hover:text-offwhite"
              >
                {item.label}
                <span className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-0 bg-safety transition-transform duration-200 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-offwhite/85 transition-colors hover:bg-offwhite/10 hover:text-offwhite"
            >
              Sign In
            </Link>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/register"
                className="group inline-flex items-center gap-1.5 rounded-lg bg-safety px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-safety-600"
              >
                Get Started
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </motion.div>
          </div>
        </div>
        {/* Scroll progress bar */}
        <motion.div
          style={{ scaleX: smoothProgress }}
          className="h-[2px] origin-left bg-gradient-to-r from-safety via-safety-400 to-forest-300"
        />
      </motion.header>

      {/* 2. Hero Section */}
      <section ref={heroRef} className="relative flex min-h-[96vh] items-center overflow-hidden bg-charcoal-950 pt-16">
        <motion.img
          src={heroImg}
          alt="Modern commercial high-rise construction site with tower cranes, concrete structures, workers, and excavators"
          style={{ y: bgY, scale: bgScale }}
          initial={{ opacity: 0.3, scale: 1.12 }}
          animate={{ opacity: 1, scale: 1.02 }}
          transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Architectural dark overlay for high contrast readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-charcoal-950/94 via-charcoal-950/76 to-charcoal-950/38" />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950 via-transparent to-charcoal-950/45" />

        {/* Subtle animated blueprint scan line */}
        <motion.div
          initial={{ y: '-100%', opacity: 0 }}
          animate={{ y: '200%', opacity: [0, 0.25, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, repeatDelay: 2.5, ease: 'linear' }}
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-transparent via-safety/25 to-transparent"
        />

        <motion.div
          style={{ y: heroTextY, opacity: heroOpacity }}
          className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-12 lg:px-8"
        >
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-offwhite/20 bg-charcoal/70 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-offwhite/90 backdrop-blur-sm"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-safety opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-safety" />
              </span>
              AI-Based Construction Project Intelligence
            </motion.div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-offwhite sm:text-6xl lg:text-[64px]">
              {['Build Smarter.', 'Predict Better.', 'Deliver On Time.'].map((line, i) => (
                <span key={line} className="block overflow-hidden">
                  <motion.span
                    custom={i}
                    initial="hidden"
                    animate="visible"
                    variants={headlineLineVariants}
                    className={`block ${i === 2 ? 'text-safety' : ''}`}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.45 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-offwhite/80 sm:text-lg"
            >
              BuildIntel unifies site operations, material inventory, workforce, equipment, budgets, and Gantt scheduling with local machine learning models that forecast cost overruns, delays, and resource shortages before they hit the critical path.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.6 }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/register"
                  className="group inline-flex items-center gap-2 rounded-lg bg-safety px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-safety/20 transition-all hover:bg-safety-600"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03, y: -2 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-lg border border-offwhite/30 bg-offwhite/10 px-6 py-3.5 text-sm font-semibold text-offwhite backdrop-blur-sm transition-all hover:border-offwhite/60 hover:bg-offwhite/20"
                >
                  Explore Platform
                </Link>
              </motion.div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.7, delay: 0.78 }}
              className="mt-14 grid max-w-xl grid-cols-3 gap-6 border-t border-offwhite/15 pt-7"
            >
              <div>
                <div className="font-display text-2xl font-bold text-offwhite sm:text-3xl">
                  <CountUp target={14} />
                </div>
                <div className="mt-1 text-xs uppercase tracking-[0.12em] text-offwhite/60">Integrated Modules</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-offwhite sm:text-3xl">
                  <CountUp target={5} />
                </div>
                <div className="mt-1 text-xs uppercase tracking-[0.12em] text-offwhite/60">Local ML Models</div>
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-offwhite sm:text-3xl">
                  <CountUp target={5} />
                </div>
                <div className="mt-1 text-xs uppercase tracking-[0.12em] text-offwhite/60">RBAC Dashboards</div>
              </div>
            </motion.div>
          </div>

          {/* Floating Architectural Telemetry Card (Desktop) */}
          <div className="hidden lg:col-span-5 lg:block">
            <motion.div
              initial={{ opacity: 0, x: 40, rotate: 1 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              transition={{ duration: 0.85, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div
                animate={{ y: [0, -10, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
                className="rounded-2xl border border-offwhite/15 bg-charcoal/80 p-6 text-offwhite shadow-2xl backdrop-blur-md"
              >
                <div className="flex items-center justify-between border-b border-offwhite/10 pb-3.5">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-offwhite/80">
                    <Activity className="h-4 w-4 text-safety" />
                    Illustrative Intelligence Feed
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-forest/40 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-forest-100">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    Local ML
                  </span>
                </div>

                <div className="mt-5 space-y-3.5">
                  {[
                    { label: 'Harborview Tower', meta: 'Cost Overrun Prob', value: '18%', pct: 18, color: 'bg-forest-300' },
                    { label: 'Oakridge Commons', meta: 'Schedule Slip Risk', value: '+24 days', pct: 74, color: 'bg-safety' },
                    { label: 'St. Jude Pavilion', meta: 'Fleet Utilization', value: '86%', pct: 86, color: 'bg-forest-300' },
                  ].map((item, idx) => (
                    <motion.div
                      key={item.label}
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.8 + idx * 0.12 }}
                      className="rounded-xl border border-offwhite/10 bg-charcoal-900/60 p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-offwhite">{item.label}</span>
                        <span className="font-mono font-bold text-safety-300">{item.value}</span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-offwhite/50">{item.meta}</div>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-offwhite/10">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${item.pct}%` }}
                          transition={{ duration: 0.9, delay: 0.95 + idx * 0.15, ease: 'easeOut' }}
                          className={`h-full rounded-full ${item.color}`}
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Scroll down indicator */}
        <motion.a
          href="#capabilities"
          aria-label="Scroll to capabilities"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, y: [0, 7, 0] }}
          transition={{ opacity: { delay: 1.2 }, y: { duration: 1.8, repeat: Infinity, ease: 'easeInOut' } }}
          className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full border border-offwhite/25 bg-charcoal/50 p-2 text-offwhite/75 backdrop-blur-sm hover:border-safety hover:text-safety"
        >
          <ChevronDown className="h-4 w-4" />
        </motion.a>
      </section>

      {/* 3. Platform Capabilities */}
      <section id="capabilities" className="border-b border-charcoal/10 bg-offwhite bg-blueprint-grid py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-safety-600">
              Unified Field & Office Suite
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">
              Every construction workflow engineered into one control plane.
            </h2>
            <p className="mt-3 text-base text-charcoal-400">
              Designed for builders, general contractors, site engineers, procurement teams, and capital project directors—with strict organization-level isolation.
            </p>
          </motion.div>

          <motion.div
            variants={revealContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-charcoal/15 bg-charcoal/15 sm:grid-cols-2 lg:grid-cols-3"
          >
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <motion.div
                  key={cap.title}
                  variants={revealCard}
                  className="group relative overflow-hidden bg-offwhite-50 p-8 transition-colors hover:bg-white"
                >
                  <span className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-safety transition-transform duration-300 group-hover:scale-x-100" />
                  <motion.div
                    whileHover={{ scale: 1.08, rotate: -3 }}
                    className="mb-5 flex h-11 w-11 items-center justify-center rounded-lg border border-charcoal/10 bg-offwhite text-charcoal transition-colors group-hover:border-safety/30 group-hover:bg-safety-50 group-hover:text-safety-600"
                  >
                    <Icon className="h-5 w-5" />
                  </motion.div>
                  <h3 className="font-display text-lg font-bold text-charcoal">{cap.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal-400">{cap.desc}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* 4. AI Prediction Section */}
      <section id="ai-engine" className="bg-charcoal bg-dark-grid py-24 text-offwhite">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55 }}
            className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
          >
            <div className="max-w-2xl">
              <div className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-safety">
                <BrainCircuit className="h-4 w-4" />
                Local Machine Learning Engine
              </div>
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                Transparent predictions—zero external AI APIs, zero black boxes.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-offwhite/65">
              Every model is trained locally using Python, Scikit-learn, XGBoost, and Pandas. Evaluation metrics, feature importances, and synthetic-data limitations are displayed honestly on every screen.
            </p>
          </motion.div>

          <motion.div
            variants={revealContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            className="mt-14 grid gap-6 lg:grid-cols-3"
          >
            {AI_MODELS.map((m) => (
              <motion.div
                key={m.title}
                variants={revealCard}
                whileHover={{ y: -6 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className="flex flex-col justify-between rounded-xl border border-offwhite/15 bg-charcoal-700/60 p-7 backdrop-blur-sm transition-colors hover:border-safety/60 hover:bg-charcoal-700/90"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-safety">{m.tag}</span>
                    <span className="rounded border border-offwhite/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-offwhite/65">
                      {m.algo}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-bold text-offwhite">{m.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-offwhite/70">{m.desc}</p>

                  {/* Animated synthetic benchmark indicator */}
                  <div className="mt-5">
                    <div className="mb-1.5 flex justify-between text-[11px]">
                      <span className="text-offwhite/50">Synthetic dev benchmark</span>
                      <span className="font-mono font-semibold text-safety-300">{m.metric}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-offwhite/10">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${m.score}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.9, ease: 'easeOut' }}
                        className="h-full rounded-full bg-gradient-to-r from-safety to-safety-300"
                      />
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex items-center gap-2 border-t border-offwhite/10 pt-4 text-xs text-offwhite/60">
                  <CheckCircle2 className="h-3.5 w-3.5 text-safety" />
                  Includes contributing factors & corrective actions
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 5. Analytics Preview & Project Management Features */}
      <section id="analytics" className="border-b border-charcoal/10 bg-white py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-14 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-forest">
              Financial & Executive Intelligence
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">
              Real-time budget variance, earned value, and audit-ready exports.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-charcoal-400">
              Drill into project-wise spending across material, labour, equipment, transport, contractor, and contingency ledgers—then generate formatted PDF, Excel, or CSV reports in a single click.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-charcoal-600">
              {[
                'Role-specific dashboards for Admin, PM, Engineer, Inventory & Contractor',
                'Interactive Gantt scheduling with dependency tracking and delay flags',
                'Document vault with file validation, categories, and audit history',
                'Automated alerts for low stock, overruns, delays, and maintenance',
              ].map((line, idx) => (
                <motion.li
                  key={line}
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.1 + idx * 0.08 }}
                  className="flex items-start gap-2.5"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                  <span>{line}</span>
                </motion.li>
              ))}
            </ul>
            <div className="mt-8 flex items-center gap-4">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  to="/login"
                  className="group inline-flex items-center gap-2 rounded-lg bg-charcoal px-5 py-2.5 text-sm font-semibold text-offwhite transition-colors hover:bg-charcoal-700"
                >
                  Launch Live Workspace
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 28, scale: 0.97 }}
            whileInView={{ opacity: 1, x: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-2xl border border-charcoal/15 bg-offwhite p-6 shadow-elevated"
          >
            <div className="flex items-center justify-between border-b border-charcoal/10 pb-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-concrete-dark">
                  Illustrative Preview
                </div>
                <div className="font-display text-lg font-bold text-charcoal">
                  Portfolio Cost & Risk Snapshot
                </div>
              </div>
              <BarChart3 className="h-5 w-5 text-safety" />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-charcoal/10 bg-white p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-400">Active Portfolio</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-charcoal">$79.4M</div>
                <div className="mt-1 flex items-center gap-1 text-xs text-forest">
                  <TrendingUp className="h-3.5 w-3.5" /> 6 tracked builds
                </div>
              </div>
              <div className="rounded-xl border border-charcoal/10 bg-white p-4">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-400">Schedule Health</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-charcoal">
                  <CountUp target={83} suffix="%" />
                </div>
                <div className="mt-1 flex items-center gap-1 text-xs text-safety-600">
                  <Clock className="h-3.5 w-3.5" /> 1 project flagged
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3 rounded-xl border border-charcoal/10 bg-white p-4">
              {[
                { name: 'Harborview Tower', pct: 52, budget: '51% spent', bar: 'bg-forest' },
                { name: 'Oakridge Commons', pct: 44, budget: '54% spent (risk)', bar: 'bg-safety' },
                { name: 'St. Jude Pavilion', pct: 74, budget: '71% spent', bar: 'bg-forest' },
              ].map((row, idx) => (
                <div key={row.name}>
                  <div className="mb-1 flex justify-between text-xs font-medium">
                    <span className="text-charcoal">{row.name}</span>
                    <span className="tabular-nums text-charcoal-400">{row.pct}% • {row.budget}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-offwhite-300">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: `${row.pct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.85, delay: 0.15 + idx * 0.12, ease: 'easeOut' }}
                      className={`h-full rounded-full ${row.bar}`}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg bg-charcoal px-4 py-2.5 text-xs text-offwhite">
              <span className="flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-safety" /> PDF, Excel & CSV Reports</span>
              <span className="flex items-center gap-1.5 font-mono text-[10px] text-offwhite/70">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                LIVE DB SYNC
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 6. How It Works */}
      <section id="how-it-works" className="border-b border-charcoal/10 bg-offwhite py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            className="max-w-xl"
          >
            <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-safety-600">Deployment Flow</div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">
              From site baseline to predictive intelligence in four steps.
            </h2>
          </motion.div>
          <motion.div
            variants={revealContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="mt-14 grid gap-8 md:grid-cols-2 lg:grid-cols-4"
          >
            {STEPS.map((s) => (
              <motion.div key={s.num} variants={revealCard} className="group relative pt-6">
                <motion.span
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                  className="absolute inset-x-0 top-0 h-[2px] origin-left bg-charcoal transition-colors group-hover:bg-safety"
                />
                <div className="font-mono text-xs font-bold text-safety">{s.num}</div>
                <h3 className="mt-2 font-display text-lg font-bold text-charcoal">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-400">{s.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 7. Testimonials (Clearly Labeled Sample Content) */}
      <section className="border-b border-charcoal/10 bg-white py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-concrete-dark">Industry Perspective</div>
              <h2 className="font-display text-3xl font-bold tracking-tight text-charcoal">
                Built for high-stakes delivery teams.
              </h2>
            </div>
            <span className="inline-flex w-fit items-center rounded border border-charcoal/15 bg-offwhite px-2.5 py-1 text-[11px] font-medium text-charcoal-500">
              Clearly Labeled Sample Testimonials
            </span>
          </div>
          <motion.div
            variants={revealContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            className="mt-12 grid gap-6 md:grid-cols-3"
          >
            {SAMPLE_TESTIMONIALS.map((t) => (
              <motion.blockquote
                key={t.author}
                variants={revealCard}
                whileHover={{ y: -5 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className="flex flex-col justify-between rounded-xl border border-charcoal/10 bg-offwhite-50 p-7 shadow-card transition-shadow hover:shadow-card-hover"
              >
                <p className="text-sm leading-relaxed text-charcoal-600">“{t.quote}”</p>
                <footer className="mt-6 border-t border-charcoal/10 pt-4">
                  <div className="font-display text-sm font-bold text-charcoal">{t.author}</div>
                  <div className="text-xs text-charcoal-400">{t.role}</div>
                </footer>
              </motion.blockquote>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 8. Final CTA */}
      <section className="relative overflow-hidden bg-forest py-20 text-offwhite">
        <div className="bg-dark-grid pointer-events-none absolute inset-0 opacity-50" />
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
          className="relative z-10 mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6"
        >
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Ready to bring predictive clarity to every job site?
          </h2>
          <p className="mt-4 max-w-xl text-base text-offwhite/80">
            Create your workspace or sign in with one of the five pre-seeded role accounts to explore live projects, inventory, Gantt charts, financial analytics, and local ML forecasts.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/register"
                className="group inline-flex items-center gap-2 rounded-lg bg-safety px-6 py-3.5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-safety-600"
              >
                Create Account
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg border border-offwhite/35 px-6 py-3.5 text-sm font-semibold text-offwhite transition-colors hover:bg-offwhite/10"
              >
                Sign In to Demo Workspace
              </Link>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* 9. Footer */}
      <footer className="bg-charcoal-950 py-12 text-offwhite/65">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <Logo inverted />
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-offwhite/50">
              AI-Based Construction Project Intelligence Platform. Powered locally by Django REST Framework, PostgreSQL, React, TypeScript, Scikit-learn, and XGBoost.
            </p>
          </div>
          <div className="flex flex-wrap gap-6 text-xs">
            <a href="#capabilities" className="hover:text-offwhite">Capabilities</a>
            <a href="#ai-engine" className="hover:text-offwhite">ML Engine</a>
            <Link to="/login" className="hover:text-offwhite">Sign In</Link>
            <Link to="/register" className="hover:text-offwhite">Register</Link>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-7xl border-t border-offwhite/10 px-4 pt-6 text-xs text-offwhite/40 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} BuildIntel Platform. Initial ML models use clearly labeled synthetic development datasets until historical company records are imported.
        </div>
      </footer>
    </div>
  );
};
