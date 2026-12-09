import { Info } from 'lucide-react';
import type { AnalyticsSummary, DatasetMeta } from '../types/hr';
import { TiltCard3D } from './TiltCard3D';

interface DriverAnalysisProps {
  analytics: AnalyticsSummary;
  meta: DatasetMeta;
}

export function DriverAnalysis({ analytics, meta }: DriverAnalysisProps) {
  const { drivers } = analytics;
  const unit = meta.salaryUnitLabel;
  const scale = meta.ratingScaleMax;

  const cards = [
    {
      title: 'Overtime Workload',
      glow: 'cyan' as const,
      available: drivers.hasOvertimeData,
      primaryLabel: 'With Overtime',
      primaryValue:
        drivers.overtimeYesRate !== null ? `${drivers.overtimeYesRate.toFixed(1)}%` : 'N/A',
      primaryBar: drivers.overtimeYesRate ?? 0,
      secondaryLabel: 'Without Overtime',
      secondaryValue:
        drivers.overtimeNoRate !== null ? `${drivers.overtimeNoRate.toFixed(1)}%` : 'N/A',
      secondaryBar: drivers.overtimeNoRate ?? 0,
      maxScale: Math.max(
        35,
        drivers.overtimeYesRate ?? 0,
        drivers.overtimeNoRate ?? 0
      ),
      note: `${drivers.overtimeYesCount.toLocaleString()} overtime vs. ${drivers.overtimeNoCount.toLocaleString()} standard staff`,
    },
    {
      title: 'Job Satisfaction',
      glow: 'blue' as const,
      available: drivers.hasSatisfactionData,
      primaryLabel: 'Leavers Avg. Score',
      primaryValue:
        drivers.avgSatisfactionLeavers !== null
          ? `${drivers.avgSatisfactionLeavers.toFixed(2)} / ${scale}`
          : 'N/A',
      primaryBar: drivers.avgSatisfactionLeavers ?? 0,
      secondaryLabel: 'Active Staff Avg.',
      secondaryValue:
        drivers.avgSatisfactionStayers !== null
          ? `${drivers.avgSatisfactionStayers.toFixed(2)} / ${scale}`
          : 'N/A',
      secondaryBar: drivers.avgSatisfactionStayers ?? 0,
      maxScale: scale,
      note:
        drivers.lowSatisfactionRate !== null
          ? `Low-satisfaction exit rate: ${drivers.lowSatisfactionRate.toFixed(1)}%`
          : 'Satisfaction comparison across cohorts',
    },
    {
      title: 'Manager Rating',
      glow: 'violet' as const,
      available: drivers.hasManagerRatingData,
      primaryLabel: 'Leavers Avg. Rating',
      primaryValue:
        drivers.avgManagerRatingLeavers !== null
          ? `${drivers.avgManagerRatingLeavers.toFixed(2)} / ${scale}`
          : 'N/A',
      primaryBar: drivers.avgManagerRatingLeavers ?? 0,
      secondaryLabel: 'Active Staff Avg.',
      secondaryValue:
        drivers.avgManagerRatingStayers !== null
          ? `${drivers.avgManagerRatingStayers.toFixed(2)} / ${scale}`
          : 'N/A',
      secondaryBar: drivers.avgManagerRatingStayers ?? 0,
      maxScale: scale,
      note:
        drivers.lowManagerRatingRate !== null
          ? `Low manager rating exit rate: ${drivers.lowManagerRatingRate.toFixed(1)}%`
          : 'Leadership rating association',
    },
    {
      title: 'Monthly Salary',
      glow: 'indigo' as const,
      available: drivers.hasSalaryData,
      primaryLabel: 'Leavers Avg. Salary',
      primaryValue:
        drivers.avgSalaryLeavers !== null
          ? `${unit}${Math.round(drivers.avgSalaryLeavers).toLocaleString()}`
          : 'N/A',
      primaryBar: drivers.avgSalaryLeavers ?? 0,
      secondaryLabel: 'Active Staff Avg.',
      secondaryValue:
        drivers.avgSalaryStayers !== null
          ? `${unit}${Math.round(drivers.avgSalaryStayers).toLocaleString()}`
          : 'N/A',
      secondaryBar: drivers.avgSalaryStayers ?? 0,
      maxScale:
        Math.max(1, drivers.avgSalaryLeavers ?? 0, drivers.avgSalaryStayers ?? 0) * 1.1,
      note:
        drivers.salaryGapPct !== null
          ? `Differential: ${drivers.salaryGapPct > 0 ? '+' : ''}${drivers.salaryGapPct.toFixed(1)}%`
          : 'Monthly compensation comparison',
    },
    {
      title: 'Promotion Gap',
      glow: 'cyan' as const,
      available: drivers.hasPromotionData,
      primaryLabel: '3+ Yrs No Promotion',
      primaryValue:
        drivers.stagnantPromoRate !== null
          ? `${drivers.stagnantPromoRate.toFixed(1)}%`
          : 'N/A',
      primaryBar: drivers.stagnantPromoRate ?? 0,
      secondaryLabel: 'Promoted <1.5 Yrs',
      secondaryValue:
        drivers.recentPromoRate !== null ? `${drivers.recentPromoRate.toFixed(1)}%` : 'N/A',
      secondaryBar: drivers.recentPromoRate ?? 0,
      maxScale: Math.max(
        35,
        drivers.stagnantPromoRate ?? 0,
        drivers.recentPromoRate ?? 0
      ),
      note:
        drivers.avgPromoGapLeavers !== null
          ? `Leavers avg gap: ${drivers.avgPromoGapLeavers.toFixed(1)} yrs`
          : 'Career progression stagnation risk',
    },
    {
      title: 'High Performer Exits',
      glow: 'violet' as const,
      available: drivers.hasPerformanceData,
      primaryLabel: `High Perf. (${drivers.highPerformerThreshold}+/${scale})`,
      primaryValue:
        drivers.highPerformerAttritionRate !== null
          ? `${drivers.highPerformerAttritionRate.toFixed(1)}%`
          : 'N/A',
      primaryBar: drivers.highPerformerAttritionRate ?? 0,
      secondaryLabel: 'Standard Performers',
      secondaryValue:
        drivers.standardPerformerAttritionRate !== null
          ? `${drivers.standardPerformerAttritionRate.toFixed(1)}%`
          : 'N/A',
      secondaryBar: drivers.standardPerformerAttritionRate ?? 0,
      maxScale: Math.max(
        35,
        drivers.highPerformerAttritionRate ?? 0,
        drivers.standardPerformerAttritionRate ?? 0
      ),
      note: `${drivers.highPerformerExits} high-performer exits (${
        drivers.highPerformerShareOfExits !== null
          ? `${drivers.highPerformerShareOfExits.toFixed(1)}% of exits`
          : 'N/A'
      })`,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Workforce Attrition Drivers
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Side-by-side comparison of workplace factors across active and exited cohorts.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
          <Info className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" aria-hidden="true" />
          <span>Statistical associations only — not proven single-factor causation</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 perspective-1000">
        {cards.map((card) => {
          const pWidth =
            card.maxScale > 0
              ? Math.min(100, Math.max(4, (card.primaryBar / card.maxScale) * 100))
              : 0;
          const sWidth =
            card.maxScale > 0
              ? Math.min(100, Math.max(4, (card.secondaryBar / card.maxScale) * 100))
              : 0;

          return (
            <TiltCard3D
              key={card.title}
              glowColor={card.glow}
              className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] hover:border-blue-400/50 dark:hover:border-cyan-400/40"
            >
              <div className="p-5 flex flex-col justify-between h-full">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                  {!card.available ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                      Column not found in the active dataset.
                    </p>
                  ) : (
                    <div className="mt-3.5 space-y-3">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-600 dark:text-slate-300">
                            {card.primaryLabel}
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-white font-mono-tabular">
                            {card.primaryValue}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500 rounded-full transition-all duration-300"
                            style={{ width: `${pWidth}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-600 dark:text-slate-300">
                            {card.secondaryLabel}
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-200 font-mono-tabular">
                            {card.secondaryValue}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-sky-300 dark:bg-sky-400/55 rounded-full transition-all duration-300"
                            style={{ width: `${sWidth}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <p className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400">
                  {card.note}
                </p>
              </div>
            </TiltCard3D>
          );
        })}
      </div>
    </div>
  );
}
