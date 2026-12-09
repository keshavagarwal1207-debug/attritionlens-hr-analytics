import { useMemo, useState } from 'react';
import { Award, ArrowUpDown } from 'lucide-react';
import type { AnalyticsSummary, DatasetMeta, DepartmentBenchmarkStat } from '../types/hr';

interface DepartmentBenchmarkLabProps {
  analytics: AnalyticsSummary;
  meta: DatasetMeta;
}

type SortKey = 'attritionRate' | 'employees' | 'exits' | 'highPerformerExits' | 'avgSatisfaction' | 'overtimeRate';

export function DepartmentBenchmarkLab({
  analytics,
  meta,
}: DepartmentBenchmarkLabProps) {
  const [sortBy, setSortBy] = useState<SortKey>('attritionRate');
  const [descending, setDescending] = useState(true);

  const ranked = useMemo(() => {
    const copy = [...analytics.departmentBenchmarks];
    copy.sort((a, b) => {
      const av = (a[sortBy] ?? -1) as number;
      const bv = (b[sortBy] ?? -1) as number;
      return descending ? bv - av : av - bv;
    });
    return copy;
  }, [analytics.departmentBenchmarks, sortBy, descending]);

  function toggleSort(key: SortKey) {
    if (sortBy === key) {
      setDescending((d) => !d);
    } else {
      setSortBy(key);
      setDescending(true);
    }
  }

  const maxChartVal = Math.max(
    1,
    ...ranked.map((d) => {
      const val = d[sortBy];
      return typeof val === 'number' ? val : 0;
    })
  );

  const metricLabel: Record<SortKey, string> = {
    attritionRate: 'Attrition Rate (%)',
    employees: 'Employee Headcount',
    exits: 'Total Exits',
    highPerformerExits: 'High-Performer Exits',
    avgSatisfaction: `Avg. Satisfaction (/ ${meta.ratingScaleMax})`,
    overtimeRate: 'Overtime Share (%)',
  };

  function formatMetricValue(d: DepartmentBenchmarkStat, key: SortKey): string {
    const val = d[key];
    if (val === null) return 'N/A';
    if (key === 'attritionRate' || key === 'overtimeRate') return `${val.toFixed(1)}%`;
    if (key === 'avgSatisfaction') return `${val.toFixed(2)} / ${meta.ratingScaleMax}`;
    return val.toLocaleString();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-600 dark:text-cyan-300" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Department Benchmark Lab
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compare departments across headcount, exits, tenure, satisfaction, overtime exposure, and high-performer departures with explicit denominators.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="bench-rank-metric" className="text-slate-500 dark:text-slate-400">
            Rank By:
          </label>
          <select
            id="bench-rank-metric"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="h-9 px-3 rounded-xl bg-white dark:bg-[#071124] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
          >
            <option value="attritionRate">Attrition Rate</option>
            <option value="employees">Employee Headcount</option>
            <option value="exits">Exit Count</option>
            <option value="highPerformerExits">High-Performer Exits</option>
            <option value="avgSatisfaction">Satisfaction Level</option>
            <option value="overtimeRate">Overtime Share</option>
          </select>
        </div>
      </div>

      {/* Visual Ranking Chart */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Department Ranking: {metricLabel[sortBy]}
          </h3>
          <button
            type="button"
            onClick={() => setDescending((d) => !d)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-cyan-300 hover:underline cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>{descending ? 'Highest First' : 'Lowest First'}</span>
          </button>
        </div>

        {ranked.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
            No department records available.
          </p>
        ) : (
          <div className="space-y-3">
            {ranked.map((dept, idx) => {
              const rawVal = dept[sortBy];
              const numVal = typeof rawVal === 'number' ? rawVal : 0;
              const widthPct = Math.max(4, (numVal / maxChartVal) * 100);

              return (
                <div key={dept.department} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      <span className="font-mono-tabular text-slate-400 mr-2">
                        #{idx + 1}
                      </span>
                      {dept.department}{' '}
                      <span className="text-slate-500 dark:text-slate-400 font-mono-tabular">
                        (n={dept.employees})
                      </span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-blue-600 dark:text-cyan-300">
                      {formatMetricValue(dept, sortBy)}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500 transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Complete Benchmark Comparison Table with Group Sizes & Denominators */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Multi-Metric Department Benchmark Matrix
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Click column headers to sort · Group denominators shown per metric
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-3">Department</th>
                <th className="py-2.5 px-2 text-right">
                  <button type="button" onClick={() => toggleSort('employees')} className="hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer">
                    Headcount (n)
                  </button>
                </th>
                <th className="py-2.5 px-2 text-right">
                  <button type="button" onClick={() => toggleSort('exits')} className="hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer">
                    Exits (Vol/Invol)
                  </button>
                </th>
                <th className="py-2.5 px-2 text-right">
                  <button type="button" onClick={() => toggleSort('attritionRate')} className="hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer">
                    Attrition Rate
                  </button>
                </th>
                <th className="py-2.5 px-2 text-right">Avg. Leaver Tenure</th>
                <th className="py-2.5 px-2 text-right">
                  <button type="button" onClick={() => toggleSort('avgSatisfaction')} className="hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer">
                    Satisfaction
                  </button>
                </th>
                <th className="py-2.5 px-2 text-right">
                  <button type="button" onClick={() => toggleSort('overtimeRate')} className="hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer">
                    Overtime %
                  </button>
                </th>
                <th className="py-2.5 pl-2 text-right">
                  <button type="button" onClick={() => toggleSort('highPerformerExits')} className="hover:text-blue-600 dark:hover:text-cyan-300 cursor-pointer">
                    High-Perf Exits
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/10">
              {ranked.map((d) => (
                <tr key={d.department} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">
                    {d.department}
                    {d.employees < 30 && (
                      <span className="ml-1.5 text-[10px] font-normal text-amber-600 dark:text-amber-300">
                        (n&lt;30)
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                    {d.employees.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                    {d.exits} ({d.voluntaryExits}/{d.involuntaryExits})
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular font-semibold text-blue-600 dark:text-cyan-300">
                    {d.attritionRate.toFixed(1)}% ({d.exits}/{d.employees})
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                    {d.avgTenureLeavers !== null ? `${d.avgTenureLeavers.toFixed(1)} yrs` : 'N/A'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                    {d.avgSatisfaction !== null
                      ? `${d.avgSatisfaction.toFixed(2)}/${meta.ratingScaleMax}`
                      : 'N/A'}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                    {d.overtimeRate !== null ? `${d.overtimeRate.toFixed(1)}%` : 'N/A'}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                    {d.highPerformerExits} / {d.highPerformerTotal}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
