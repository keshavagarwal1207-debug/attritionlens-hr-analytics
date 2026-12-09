import { Activity, AlertCircle, SearchCheck, ShieldCheck } from 'lucide-react';
import type { AnalyticsSummary } from '../types/hr';
import { TiltCard3D } from './TiltCard3D';

interface PatternDetectorProps {
  analytics: AnalyticsSummary;
}

export function PatternDetector({ analytics }: PatternDetectorProps) {
  const { patterns, totalEmployees } = analytics;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-600 dark:text-cyan-300" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Statistical Attrition Pattern Detector
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Automated deterministic checks surfacing elevated rates, monthly anomalies, and workplace factor associations.
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-slate-500 dark:text-cyan-300">
          {patterns.length} patterns detected · n={totalEmployees.toLocaleString()}
        </span>
      </div>

      <div className="rounded-2xl border border-blue-200 dark:border-cyan-500/25 bg-blue-50/80 dark:bg-[#0A1D3B]/80 glass-panel p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <strong>Statistical Scope Notice:</strong> Every pattern below is computed using transparent arithmetic thresholds and cohort stratification on the filtered dataset. Associations identify where to investigate further—they never imply proven causation or unsupported machine-learning predictions.
        </p>
      </div>

      {patterns.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No anomalous patterns exceed the detection thresholds in the current filter selection.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 perspective-1000">
          {patterns.map((pat, idx) => (
            <TiltCard3D
              key={pat.id}
              glowColor={idx % 3 === 0 ? 'cyan' : idx % 3 === 1 ? 'blue' : 'violet'}
              className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
            >
              <article className="p-5 flex flex-col justify-between h-full space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-blue-600 dark:text-cyan-300">
                      {pat.category}
                    </span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {pat.sampleSize}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {pat.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                    {pat.supportingData}
                  </p>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-white/10 text-xs">
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Calculation Method:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {pat.calculationMethod}
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5 text-amber-800 dark:text-amber-300">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>Limitations:</strong> {pat.confidenceLimitations}
                    </span>
                  </div>
                  <div className="flex items-start gap-1.5 text-blue-700 dark:text-cyan-300">
                    <SearchCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>
                      <strong>Recommended Investigation:</strong> {pat.recommendedInvestigation}
                    </span>
                  </div>
                </div>
              </article>
            </TiltCard3D>
          ))}
        </div>
      )}
    </div>
  );
}
