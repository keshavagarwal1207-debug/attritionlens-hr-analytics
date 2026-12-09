import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  BookOpenText,
  Calculator,
  Database,
  Globe2,
  Info,
  Radar,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { AnalyticsSummary, DatasetMeta } from '../types/hr';
import { TiltCard3D } from './TiltCard3D';

export type NavSectionId =
  | 'overview'
  | 'charts'
  | 'locations'
  | 'cohorts'
  | 'benchmarks'
  | 'timeline'
  | 'patterns'
  | 'simulator'
  | 'story'
  | 'audit'
  | 'dataset';

interface HomeHeroProps {
  analytics: AnalyticsSummary;
  meta: DatasetMeta;
  onNavigate: (id: NavSectionId) => void;
}

export function HomeHero({ analytics, meta, onNavigate }: HomeHeroProps) {
  const [showHealthFormula, setShowHealthFormula] = useState(false);

  const { workforceHealth, alerts, keyFindings, monthlyExits, highestAttritionDept } =
    analytics;

  const quickCards: {
    id: NavSectionId;
    title: string;
    metric: string;
    caption: string;
    icon: typeof BarChart3;
    glow: 'blue' | 'cyan' | 'violet' | 'indigo';
  }[] = [
    {
      id: 'locations',
      title: 'Global Intelligence',
      metric: `${analytics.locationStats.length} Locations`,
      caption: 'Interactive map & site comparison',
      icon: Globe2,
      glow: 'blue',
    },
    {
      id: 'patterns',
      title: 'Pattern Detector',
      metric: `${analytics.patterns.length} Signals Flagged`,
      caption: 'Statistical anomalies & sample checks',
      icon: Radar,
      glow: 'cyan',
    },
    {
      id: 'simulator',
      title: 'Scenario Studio',
      metric: '3 Scenarios',
      caption: 'Conservative, Moderate & Ambitious',
      icon: Calculator,
      glow: 'violet',
    },
    {
      id: 'story',
      title: 'HR Copilot & Story',
      metric: `${analytics.story.questions.length} Core Findings`,
      caption: 'Verified Q&A + Top 3 HR actions',
      icon: BookOpenText,
      glow: 'indigo',
    },
  ];

  // Radial gauge math
  const gaugeSize = 148;
  const gaugeRadius = 56;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeArc = gaugeCirc * 0.75; // 270 deg arc
  const filledArc = (workforceHealth.score / 100) * gaugeArc;

  const healthColor =
    workforceHealth.score >= 82
      ? '#22D3EE'
      : workforceHealth.score >= 70
        ? '#3B82F6'
        : workforceHealth.score >= 58
          ? '#F59E0B'
          : '#EF4444';

  // Mini sparkline path for Monthly Exit Trend preview
  const sparkW = 240;
  const sparkH = 54;
  const maxMonthExit = Math.max(1, ...monthlyExits.map((m) => m.exits));
  const sparkPoints = monthlyExits.map((m, idx) => {
    const x =
      monthlyExits.length <= 1
        ? sparkW / 2
        : 6 + (idx / (monthlyExits.length - 1)) * (sparkW - 12);
    const y = sparkH - 8 - (m.exits / maxMonthExit) * (sparkH - 18);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  return (
    <div className="space-y-6">
      {/* Main Command Centre Welcome + Workforce Health Gauge */}
      <section
        aria-label="Executive Command Centre"
        className="relative overflow-hidden rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0B1730]/80 glass-panel p-6 sm:p-8 shadow-sm dark:shadow-[0_24px_60px_-24px_rgba(0,0,0,0.8)]"
      >
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-gradient-to-br from-blue-500/15 via-cyan-400/15 to-violet-500/15 blur-3xl animate-ambient-drift"
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
          {/* Welcome & Executive Readout */}
          <div className="xl:col-span-8">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 dark:text-cyan-300/90 font-medium">
              <span>Reporting Period: {analytics.reportingPeriod}</span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
              <span>
                {meta.sourceType === 'built-in'
                  ? 'Dataset: Built-in 1,200-Record Sample'
                  : `Dataset: ${meta.fileName}`}
              </span>
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
              <span className="font-mono-tabular">Last Updated: {meta.loadedAt}</span>
            </div>

            <h2 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-display">
              Welcome to AttritionLens
            </h2>
            <p className="mt-1 text-base font-medium text-blue-700 dark:text-sky-300">
              Transforming workforce data into smarter retention decisions.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 max-w-3xl">
              {analytics.totalEmployees > 0 ? (
                <>
                  Active scope covers{' '}
                  <strong className="text-slate-900 dark:text-white font-semibold font-mono-tabular">
                    {analytics.totalEmployees.toLocaleString()}
                  </strong>{' '}
                  employees with{' '}
                  <strong className="text-slate-900 dark:text-white font-semibold font-mono-tabular">
                    {analytics.totalExits.toLocaleString()}
                  </strong>{' '}
                  exits (
                  <strong className="text-blue-700 dark:text-cyan-300 font-semibold font-mono-tabular">
                    {analytics.overallAttritionRate.toFixed(1)}%
                  </strong>{' '}
                  overall attrition).{' '}
                  {analytics.voluntaryShareOfExits !== null && (
                    <>
                      <strong className="text-slate-900 dark:text-white font-semibold font-mono-tabular">
                        {analytics.voluntaryShareOfExits.toFixed(1)}%
                      </strong>{' '}
                      of separations are voluntary, and{' '}
                      <strong className="text-slate-900 dark:text-white font-semibold font-mono-tabular">
                        {analytics.drivers.highPerformerExits}
                      </strong>{' '}
                      high performers exited.
                    </>
                  )}
                </>
              ) : (
                'No records match the active filter combination. Adjust or reset filters to inspect workforce health.'
              )}
            </p>

            {/* Quick Summary Strip: Monthly Sparkline + Dept Peak + Voluntary + High Performer */}
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] p-3">
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Monthly Exit Trend</span>
                  <TrendingUp className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-300" />
                </div>
                {sparkPoints.length > 1 ? (
                  <svg viewBox={`0 0 ${sparkW} ${sparkH}`} className="w-full h-10 mt-1">
                    <polyline
                      fill="none"
                      stroke="#22D3EE"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={sparkPoints.join(' ')}
                    />
                  </svg>
                ) : (
                  <p className="text-xs font-mono-tabular text-slate-700 dark:text-slate-200 mt-2">
                    {analytics.totalExits} exits
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] p-3 flex flex-col justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Voluntary vs. High-Perf Exits
                </span>
                <div className="mt-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular">
                    {analytics.voluntaryShareOfExits !== null
                      ? `${analytics.voluntaryShareOfExits.toFixed(1)}% Voluntary`
                      : 'N/A'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                    {analytics.drivers.highPerformerExits} high-performer exits (
                    {analytics.drivers.highPerformerShareOfExits !== null
                      ? `${analytics.drivers.highPerformerShareOfExits.toFixed(1)}%`
                      : 'N/A'}
                    )
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] p-3 flex flex-col justify-between">
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Department Range
                </span>
                <div className="mt-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {highestAttritionDept
                      ? `${highestAttritionDept.department} (${highestAttritionDept.attritionRate.toFixed(1)}%)`
                      : 'N/A'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Lowest:{' '}
                    {analytics.lowestAttritionDept
                      ? `${analytics.lowestAttritionDept.department} (${analytics.lowestAttritionDept.attritionRate.toFixed(1)}%)`
                      : 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Internal Workforce Health Indicator */}
          <div className="xl:col-span-4 rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-[#071124]/85 p-5 flex flex-col items-center text-center">
            <div className="w-full flex items-center justify-between text-xs mb-1">
              <span className="font-semibold text-slate-800 dark:text-white">
                Workforce Health Indicator
              </span>
              <button
                type="button"
                onClick={() => setShowHealthFormula((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-cyan-300 hover:underline cursor-pointer"
              >
                <Info className="w-3 h-3" />
                <span>{showHealthFormula ? 'Hide formula' : 'Formula'}</span>
              </button>
            </div>

            <div className="relative flex items-center justify-center my-1">
              <svg width={gaugeSize} height={gaugeSize} viewBox={`0 0 ${gaugeSize} ${gaugeSize}`}>
                <circle
                  cx={gaugeSize / 2}
                  cy={gaugeSize / 2}
                  r={gaugeRadius}
                  fill="none"
                  className="stroke-slate-200 dark:stroke-white/10"
                  strokeWidth={12}
                  strokeDasharray={`${gaugeArc} ${gaugeCirc}`}
                  strokeLinecap="round"
                  transform={`rotate(135 ${gaugeSize / 2} ${gaugeSize / 2})`}
                />
                <circle
                  cx={gaugeSize / 2}
                  cy={gaugeSize / 2}
                  r={gaugeRadius}
                  fill="none"
                  stroke={healthColor}
                  strokeWidth={12}
                  strokeDasharray={`${filledArc} ${gaugeCirc}`}
                  strokeLinecap="round"
                  transform={`rotate(135 ${gaugeSize / 2} ${gaugeSize / 2})`}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-extrabold text-slate-900 dark:text-white font-mono-tabular">
                  {workforceHealth.score}
                </span>
                <span className="text-[11px] font-semibold text-blue-600 dark:text-cyan-300">
                  {workforceHealth.label}
                </span>
              </div>
            </div>

            {showHealthFormula ? (
              <div className="w-full text-left space-y-1.5 mt-1 pt-2 border-t border-slate-200 dark:border-white/10 text-[11px]">
                {workforceHealth.components.map((c) => (
                  <div key={c.name} className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-300 truncate">
                      {c.name} ({c.weightPct}%)
                    </span>
                    <span className="font-mono-tabular text-slate-900 dark:text-white shrink-0">
                      {c.rawDisplay}
                    </span>
                  </div>
                ))}
                <p className="text-[10px] text-slate-500 dark:text-slate-400 pt-1 leading-snug">
                  {workforceHealth.methodologyNote}
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                Internal weighted dataset index (Retention, Satisfaction, Manager Rating, High-Perf Retention). Not a validated industry benchmark.
              </p>
            )}
          </div>
        </div>

        {/* Quick Navigation Cards */}
        <div className="relative z-10 mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {quickCards.map((card) => {
            const Icon = card.icon;
            return (
              <TiltCard3D
                key={card.id}
                glowColor={card.glow}
                className="rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] hover:border-blue-400/60 dark:hover:border-cyan-400/40 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(card.id)}
                  className="w-full h-full p-4 text-left flex flex-col justify-between cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      {card.title}
                    </span>
                    <Icon
                      className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-2.5 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white font-mono-tabular truncate">
                        {card.metric}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {card.caption}
                      </p>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </div>
                </button>
              </TiltCard3D>
            );
          })}
        </div>
      </section>

      {/* Three Key Business Findings + Important Management Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Three Key Business Findings
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('dataset')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-cyan-300 hover:underline cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Manage Dataset</span>
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {keyFindings.map((f, idx) => (
              <div
                key={f.title}
                className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-white/[0.03] p-4 flex flex-col justify-between"
              >
                <div>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Finding {idx + 1} · {f.title}
                  </p>
                  <p className="mt-2 text-lg font-extrabold text-blue-600 dark:text-cyan-300 font-mono-tabular">
                    {f.metric}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {f.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Management Alerts
            </h3>
            <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
              {alerts.length} active
            </span>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No threshold alerts triggered for the current filter selection.
            </p>
          ) : (
            <div className="space-y-2.5">
              {alerts.slice(0, 3).map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/75 dark:bg-white/[0.03] p-3 flex items-start gap-2.5"
                >
                  {alert.severity === 'high' ? (
                    <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-blue-500 dark:text-cyan-300 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {alert.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                      {alert.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
