import { BookCheck, FileCheck2, ShieldCheck } from 'lucide-react';
import type { AnalyticsSummary, DatasetMeta } from '../types/hr';

interface AuditCalculationExplorerProps {
  analytics: AnalyticsSummary;
  meta: DatasetMeta;
}

export function AuditCalculationExplorer({
  analytics,
  meta,
}: AuditCalculationExplorerProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-blue-600 dark:text-cyan-300" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Audit & Calculation Explorer
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Full formula transparency, numerator/denominator proof, source columns, and evaluation methodology.
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-slate-500 dark:text-cyan-300">
          Calculated: {analytics.calculatedAt}
        </span>
      </div>

      {/* Live Audit Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
          Live KPI & Metric Audit Trail ({meta.sourceType === 'built-in' ? 'Built-in Sample' : meta.fileName})
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">Metric Name</th>
                <th className="py-2.5 px-3">Formula</th>
                <th className="py-2.5 px-3">Numerator / Denominator</th>
                <th className="py-2.5 px-3">Source Columns</th>
                <th className="py-2.5 px-3">Applied Filters</th>
                <th className="py-2.5 pl-3 text-right">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {analytics.auditEntries.map((entry) => (
                <tr
                  key={entry.metricName}
                  className="hover:bg-slate-50 dark:hover:bg-white/[0.03] align-top"
                >
                  <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                    {entry.metricName}
                  </td>
                  <td className="py-3 px-3 font-mono-tabular text-[11px] text-slate-700 dark:text-slate-300">
                    {entry.formula}
                  </td>
                  <td className="py-3 px-3 font-mono-tabular text-[11px] text-slate-600 dark:text-slate-300">
                    <div>Num: {entry.numerator}</div>
                    <div>Den: {entry.denominator}</div>
                  </td>
                  <td className="py-3 px-3 text-[11px] text-slate-600 dark:text-slate-300">
                    {entry.sourceColumns}
                  </td>
                  <td className="py-3 px-3 text-[11px] text-slate-500 dark:text-slate-400">
                    {entry.appliedFilters}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono-tabular font-bold text-blue-600 dark:text-cyan-300 whitespace-nowrap">
                    {entry.result}
                    <div className="text-[10px] font-normal text-slate-400 mt-0.5">
                      {entry.timestamp}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Calculation Methodology Documentation for Evaluators */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BookCheck className="w-5 h-5 text-blue-600 dark:text-cyan-300" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Calculation Methodology & Academic Verification Guide
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/75 dark:bg-white/[0.03] p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900 dark:text-white">
              1. Single-Pass Dynamic Filtering
            </h4>
            <p>
              All KPIs, charts, cohorts, patterns, and story narratives compute from the exact same filtered array (<code className="font-mono-tabular">filteredRecords</code>). No metrics are cached across conflicting filter states or hardcoded.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/75 dark:bg-white/[0.03] p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900 dark:text-white">
              2. Workforce Health Indicator & Pattern Thresholds
            </h4>
            <p>
              The Workforce Health Indicator weights Retention (40%), normalized Job Satisfaction (25%), Manager Effectiveness (20%), and High-Performer Retention (15%)—auto-reweighting if an uploaded file omits optional columns. Monthly anomalies use z-score checks against the cohort monthly mean and standard deviation.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/75 dark:bg-white/[0.03] p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900 dark:text-white">
              3. Hypothetical Retention Scenarios
            </h4>
            <p>
              Scenario Studio calculates illustrative retention deltas by applying user-adjusted sensitivity factors to observed voluntary risk cohorts, capped at 75% of baseline voluntary exits. Outputs are planning simulations, never predictive forecasts.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/75 dark:bg-white/[0.03] p-4 space-y-1.5">
            <h4 className="font-semibold text-slate-900 dark:text-white">
              4. Ethical & Privacy Safeguards
            </h4>
            <p>
              Personal identifiers (names, emails, phones, addresses) are stripped during import. Protected attributes (age, gender) are never used to segment risk or recommend actions, and groups with <span className="font-mono-tabular">n &lt; 30</span> are flagged for small-sample caution.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-blue-200 dark:border-cyan-500/25 bg-blue-50/70 dark:bg-[#0A1D3B]/70 p-3.5 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200">
          <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
          <span>
            Association vs. Causation: All comparative driver statistics measure observed co-occurrence within the dataset and should be validated through qualitative exit and stay interviews before policy changes.
          </span>
        </div>
      </section>
    </div>
  );
}
