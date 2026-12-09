import { AlertTriangle, Layers } from 'lucide-react';
import type { AnalyticsSummary, CohortGroupStat } from '../types/hr';
import { TiltCard3D } from './TiltCard3D';

interface CohortIntelligenceProps {
  analytics: AnalyticsSummary;
}

export function CohortIntelligence({ analytics }: CohortIntelligenceProps) {
  const { cohorts } = analytics;

  const sections: {
    title: string;
    subtitle: string;
    mode: 'attrition' | 'retention';
    groups: CohortGroupStat[];
    glow: 'blue' | 'cyan' | 'violet' | 'indigo';
  }[] = [
    {
      title: 'Tenure-Based Employee Groups',
      subtitle: 'Attrition concentration across service duration milestones',
      mode: 'attrition',
      groups: cohorts.tenureGroups,
      glow: 'blue',
    },
    {
      title: 'Job-Level Comparison',
      subtitle: 'Exit exposure across organizational seniority tiers',
      mode: 'attrition',
      groups: cohorts.jobLevelGroups,
      glow: 'cyan',
    },
    {
      title: 'Department Retention Comparison',
      subtitle: 'Retention rate vs. attrition rate across departments',
      mode: 'retention',
      groups: cohorts.departmentGroups,
      glow: 'indigo',
    },
    {
      title: 'Work-Mode Comparison',
      subtitle: 'Retention & exits across On-site, Hybrid, and Remote cohorts',
      mode: 'attrition',
      groups: cohorts.workModeGroups,
      glow: 'violet',
    },
    {
      title: 'Promotion-Gap Groups',
      subtitle: 'Attrition across time elapsed since last promotion',
      mode: 'attrition',
      groups: cohorts.promotionGapGroups,
      glow: 'cyan',
    },
    {
      title: 'Satisfaction Groups',
      subtitle: 'Attrition rates segmented by employee job satisfaction band',
      mode: 'attrition',
      groups: cohorts.satisfactionGroups,
      glow: 'blue',
    },
  ];

  const hasAnySmallSample = sections.some((s) => s.groups.some((g) => g.smallSample));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600 dark:text-cyan-300" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Workforce Cohort Intelligence
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compare headcount sample sizes, retention rates, and attrition rates across six structural workforce cohorts.
          </p>
        </div>

        <span className="text-xs font-mono-tabular text-slate-500 dark:text-cyan-300">
          Scope: {analytics.totalEmployees.toLocaleString()} employees
        </span>
      </div>

      {hasAnySmallSample && (
        <div className="rounded-2xl border border-amber-300/70 dark:border-amber-400/30 bg-amber-50/80 dark:bg-amber-950/35 p-4 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <p className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
            <strong>Sample Size Caution:</strong> Groups marked with <span className="font-mono-tabular font-semibold">n &lt; 30</span> contain fewer than 30 employees. Small-cohort percentages can fluctuate sharply from just a few exits and should not be over-interpreted in isolation.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 perspective-1000">
        {sections.map((section) => {
          const maxAttrition = Math.max(25, ...section.groups.map((g) => g.attritionRate));

          return (
            <TiltCard3D
              key={section.title}
              glowColor={section.glow}
              className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
            >
              <div className="p-5 flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {section.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {section.subtitle}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                      {section.groups.length} groups
                    </span>
                  </div>

                  {section.groups.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center border border-dashed border-slate-300 dark:border-white/15 rounded-xl">
                      No cohort records available in the active dataset or filter slice.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {section.groups.map((g) => {
                        const barPct =
                          section.mode === 'retention'
                            ? Math.max(4, g.retentionRate)
                            : Math.max(4, (g.attritionRate / maxAttrition) * 100);

                        return (
                          <div
                            key={g.label}
                            className="rounded-xl border border-slate-100 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-semibold text-slate-900 dark:text-white truncate">
                                  {g.label}
                                </span>
                                <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                                  n={g.employees.toLocaleString()}
                                </span>
                                {g.smallSample && (
                                  <span className="text-[10px] font-medium text-amber-700 dark:text-amber-300">
                                    · Small sample (n &lt; 30)
                                  </span>
                                )}
                              </div>

                              <div className="font-mono-tabular text-right shrink-0">
                                <span className="text-slate-600 dark:text-slate-300 mr-2">
                                  {g.exits} exits
                                </span>
                                {section.mode === 'retention' ? (
                                  <strong className="text-cyan-700 dark:text-cyan-300">
                                    {g.retentionRate.toFixed(1)}% retained
                                  </strong>
                                ) : (
                                  <strong className="text-blue-600 dark:text-cyan-300">
                                    {g.attritionRate.toFixed(1)}% attrition
                                  </strong>
                                )}
                              </div>
                            </div>

                            <div className="w-full h-2 bg-slate-200/80 dark:bg-white/10 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                  section.mode === 'retention'
                                    ? 'bg-gradient-to-r from-cyan-400 to-blue-500'
                                    : g.attritionRate >= analytics.overallAttritionRate
                                      ? 'bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500'
                                      : 'bg-sky-400/80'
                                }`}
                                style={{ width: `${barPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <p className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10 text-[11px] text-slate-500 dark:text-slate-400">
                  {section.mode === 'retention'
                    ? 'Retention Rate = 100% − Attrition Rate for each department.'
                    : 'Rates reflect observed exits divided by cohort headcount (n).'}
                </p>
              </div>
            </TiltCard3D>
          );
        })}
      </div>
    </div>
  );
}
