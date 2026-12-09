import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Printer, X } from 'lucide-react';
import type { AnalyticsSummary, DatasetMeta, FilterState } from '../types/hr';

interface ExecutiveStoryModeProps {
  open: boolean;
  onClose: () => void;
  analytics: AnalyticsSummary;
  meta: DatasetMeta;
  filters: FilterState;
}

export function ExecutiveStoryMode({
  open,
  onClose,
  analytics,
  meta,
  filters,
}: ExecutiveStoryModeProps) {
  const [slideIdx, setSlideIdx] = useState(0);

  const slides = [
    {
      number: '01 / 08',
      title: 'Workforce Overview',
      subtitle: `${meta.sourceType === 'built-in' ? 'Built-in 1,200-Record Dataset' : meta.fileName} · ${analytics.reportingPeriod}`,
      headline: `${analytics.totalEmployees.toLocaleString()} Employees Analyzed`,
      body: `Active scope (Dept: ${filters.department}, Level: ${filters.jobLevel}, Location: ${filters.location}) comprises ${analytics.totalEmployees.toLocaleString()} total employees across ${analytics.departmentStats.length} departments and ${analytics.locationStats.length} locations, with ${analytics.activeEmployees.toLocaleString()} currently retained.`,
      bullets: [
        `Reporting Period: ${analytics.reportingPeriod}`,
        `Workforce Health Indicator (Internal Index): ${analytics.workforceHealth.score}/100 (${analytics.workforceHealth.label})`,
        `Data Governance: Personal identifiers, age, and gender excluded from actions`,
      ],
    },
    {
      number: '02 / 08',
      title: 'Overall Attrition',
      subtitle: 'Separation Rate & Voluntary Composition',
      headline: `${analytics.overallAttritionRate.toFixed(1)}% Overall Attrition`,
      body: `${analytics.totalExits.toLocaleString()} employees departed during the reporting period. ${
        analytics.voluntaryShareOfExits !== null
          ? `Voluntary resignations represent ${analytics.voluntaryShareOfExits.toFixed(
              1
            )}% of all exits (${analytics.voluntaryExits} voluntary vs. ${analytics.involuntaryExits} involuntary).`
          : 'Exit type classification is not specified in the uploaded dataset.'
      }`,
      bullets: [
        `Total Exits: ${analytics.totalExits.toLocaleString()}`,
        `Average Tenure of Leavers: ${
          analytics.avgTenureLeavers !== null ? `${analytics.avgTenureLeavers.toFixed(1)} years` : 'N/A'
        }`,
        `Retention Rate: ${(100 - analytics.overallAttritionRate).toFixed(1)}%`,
      ],
    },
    {
      number: '03 / 08',
      title: 'Department Comparison',
      subtitle: 'Highest vs. Lowest Turnover Units',
      headline: analytics.highestAttritionDept
        ? `${analytics.highestAttritionDept.department}: ${analytics.highestAttritionDept.attritionRate.toFixed(
            1
          )}%`
        : 'Department Breakdown',
      body: analytics.highestAttritionDept
        ? `${analytics.highestAttritionDept.department} exhibits the highest attrition at ${analytics.highestAttritionDept.attritionRate.toFixed(
            1
          )}% (${analytics.highestAttritionDept.exits} of ${analytics.highestAttritionDept.employees} employees)${
            analytics.lowestAttritionDept
              ? `, compared with ${analytics.lowestAttritionDept.department} at ${analytics.lowestAttritionDept.attritionRate.toFixed(
                  1
                )}%.`
              : '.'
          }`
        : 'Department breakdown unavailable.',
      bullets: analytics.departmentStats
        .slice(0, 4)
        .map(
          (d) =>
            `${d.department}: ${d.attritionRate.toFixed(1)}% (${d.exits} exits / ${d.employees} employees)`
        ),
    },
    {
      number: '04 / 08',
      title: 'Main Exit Patterns',
      subtitle: 'Reported Exit Reasons & Workplace Drivers',
      headline: analytics.exitReasons[0]
        ? `${analytics.exitReasons[0].reason} (${analytics.exitReasons[0].shareOfExits.toFixed(1)}%)`
        : 'Exit Drivers',
      body: analytics.story.insight,
      bullets: analytics.exitReasons
        .slice(0, 4)
        .map(
          (r) => `${r.reason}: ${r.count} exits (${r.shareOfExits.toFixed(1)}% of exits)`
        ),
    },
    {
      number: '05 / 08',
      title: 'High-Performer Analysis',
      subtitle: 'Regrettable Turnover Among Top Contributors',
      headline: analytics.drivers.hasPerformanceData
        ? `${analytics.drivers.highPerformerExits} High-Performer Exits`
        : 'Performance Data Unavailable',
      body: analytics.drivers.hasPerformanceData
        ? `Employees rated ${analytics.drivers.highPerformerThreshold}+/${meta.ratingScaleMax} experienced a ${
            analytics.drivers.highPerformerAttritionRate?.toFixed(1) ?? '0.0'
          }% attrition rate and represent ${
            analytics.drivers.highPerformerShareOfExits?.toFixed(1) ?? '0.0'
          }% of all departures.`
        : 'Performance rating column was not detected in the uploaded dataset.',
      bullets: [
        `Total High Performers: ${analytics.drivers.highPerformerTotal.toLocaleString()}`,
        `Standard Performer Rate: ${
          analytics.drivers.standardPerformerAttritionRate !== null
            ? `${analytics.drivers.standardPerformerAttritionRate.toFixed(1)}%`
            : 'N/A'
        }`,
        `Overtime Exit Association: ${
          analytics.drivers.overtimeYesRate !== null
            ? `${analytics.drivers.overtimeYesRate.toFixed(1)}% OT vs. ${
                analytics.drivers.overtimeNoRate?.toFixed(1) ?? 'N/A'
              }% Non-OT`
            : 'N/A'
        }`,
      ],
    },
    {
      number: '06 / 08',
      title: 'Three Key Findings',
      subtitle: 'Core Quantitative Takeaways',
      headline: 'Evidence-Backed Priorities',
      body: analytics.story.context,
      bullets: analytics.keyFindings.map(
        (f) => `${f.title} (${f.metric}): ${f.detail}`
      ),
    },
    {
      number: '07 / 08',
      title: 'Three Recommended Actions',
      subtitle: 'Prioritized Workplace Interventions',
      headline: 'First Actions for HR Leadership',
      body: analytics.story.recommendedActionSummary,
      bullets: analytics.story.topThreeActions.map(
        (a) => `${a.priority} — ${a.title} (${a.targetArea}): ${a.expectedImpact}`
      ),
    },
    {
      number: '08 / 08',
      title: 'Closing Executive Summary',
      subtitle: 'Governance, Limitations & Next Steps',
      headline: 'From Data to Retention Strategy',
      body: `${analytics.story.recommendedActionSummary} ${analytics.story.ethicsAndCausationNotice}`,
      bullets: [
        `Active Scope: ${analytics.totalEmployees.toLocaleString()} employees · ${analytics.totalExits.toLocaleString()} exits (${analytics.overallAttritionRate.toFixed(
          1
        )}%)`,
        `Associations reflect observational workforce patterns, not proven single-factor causation`,
        `Validate priorities with qualitative stay and exit interviews prior to policy rollout`,
      ],
    },
  ];

  useEffect(() => {
    if (!open) return;
    setSlideIdx(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlideIdx((i) => Math.min(slides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIdx((i) => Math.max(0, i - 1));
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, slides.length]);

  const current = slides[slideIdx];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#040A17] text-white flex flex-col justify-between p-6 sm:p-10 overflow-y-auto print:static print:bg-white print:text-slate-900"
          role="dialog"
          aria-modal="true"
          aria-label="Executive Story Mode Presentation"
        >
          {/* Top Presentation Controls */}
          <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 print:hidden">
            <div>
              <p className="text-sm font-bold font-display text-cyan-300">
                AttritionLens · Executive Story Mode
              </p>
              <p className="text-xs text-slate-400 font-mono-tabular">
                Slide {current.number} · Use Left/Right arrows or Esc
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-white cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Deck</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {/* Slide Body */}
          <div className="max-w-5xl w-full mx-auto my-auto py-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={slideIdx}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.25 }}
                className="rounded-3xl border border-white/15 bg-[#0B1730]/85 glass-panel p-8 sm:p-12 space-y-6 shadow-2xl print:border-slate-300 print:bg-white print:shadow-none"
              >
                <div className="flex items-center justify-between gap-4 text-xs text-cyan-300 print:text-blue-700 font-mono-tabular">
                  <span>{current.number}</span>
                  <span>{current.subtitle}</span>
                </div>

                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-slate-200 print:text-slate-700">
                    {current.title}
                  </h2>
                  <p className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight font-display bg-gradient-to-r from-white via-cyan-200 to-violet-300 bg-clip-text text-transparent print:bg-none print:text-slate-900 print:[-webkit-text-fill-color:#0f172a]">
                    {current.headline}
                  </p>
                </div>

                <p className="text-base sm:text-lg leading-relaxed text-slate-200 print:text-slate-700 max-w-4xl">
                  {current.body}
                </p>

                <ul className="space-y-2.5 pt-4 border-t border-white/10 print:border-slate-200">
                  {current.bullets.map((b, i) => (
                    <li
                      key={i}
                      className="text-sm sm:text-base text-slate-300 print:text-slate-800 flex items-start gap-2.5"
                    >
                      <span className="text-cyan-400 print:text-blue-600 font-mono-tabular font-bold">
                        {i + 1}.
                      </span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Navigation Bar */}
          <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 print:hidden">
            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
              disabled={slideIdx === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Go to slide ${idx + 1}: ${s.title}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === slideIdx ? 'w-7 bg-cyan-400' : 'w-2 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
              disabled={slideIdx === slides.length - 1}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-35 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
