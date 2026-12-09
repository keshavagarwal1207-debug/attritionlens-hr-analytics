import { Users, UserMinus, Percent, Clock } from 'lucide-react';
import type { AnalyticsSummary } from '../types/hr';
import { TiltCard3D } from './TiltCard3D';
import { AnimatedCounter } from './AnimatedCounter';

export interface KpiVisibility {
  employees: boolean;
  exits: boolean;
  attritionRate: boolean;
  leaverTenure: boolean;
}

interface KpiGridProps {
  analytics: AnalyticsSummary;
  visibleKpis?: KpiVisibility;
}

export function KpiGrid({ analytics, visibleKpis }: KpiGridProps) {
  const {
    totalEmployees,
    totalExits,
    activeEmployees,
    overallAttritionRate,
    avgTenureLeavers,
    voluntaryExits,
    involuntaryExits,
    highestAttritionDept,
    drivers,
  } = analytics;

  const cards = [
    {
      key: 'employees' as const,
      label: 'Total Employees',
      glow: 'blue' as const,
      iconBg: 'bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300 border border-blue-500/20',
      subtext: `${activeEmployees.toLocaleString()} active in current scope`,
      icon: Users,
      renderValue: () => <AnimatedCounter value={totalEmployees} decimals={0} />,
    },
    {
      key: 'exits' as const,
      label: 'Total Employee Exits',
      glow: 'cyan' as const,
      iconBg: 'bg-cyan-500/10 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/20',
      subtext:
        voluntaryExits + involuntaryExits > 0
          ? `${voluntaryExits} voluntary · ${involuntaryExits} involuntary`
          : totalExits > 0
            ? 'Exit type not specified in file'
            : 'No exits in selected cohort',
      icon: UserMinus,
      renderValue: () => <AnimatedCounter value={totalExits} decimals={0} />,
    },
    {
      key: 'attritionRate' as const,
      label: 'Overall Attrition Rate',
      glow: 'violet' as const,
      iconBg: 'bg-violet-500/10 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/20',
      subtext: highestAttritionDept
        ? `Highest: ${highestAttritionDept.department} (${highestAttritionDept.attritionRate.toFixed(1)}%)`
        : 'No department breakdown available',
      icon: Percent,
      renderValue: () => (
        <AnimatedCounter value={overallAttritionRate} decimals={1} suffix="%" />
      ),
    },
    {
      key: 'leaverTenure' as const,
      label: 'Avg. Tenure of Leavers',
      glow: 'indigo' as const,
      iconBg: 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20',
      subtext:
        drivers.avgTenureStayers !== null
          ? `Active staff avg: ${drivers.avgTenureStayers.toFixed(1)} yrs`
          : 'Tenure metric from filtered exits',
      icon: Clock,
      renderValue: () =>
        avgTenureLeavers !== null ? (
          <AnimatedCounter value={avgTenureLeavers} decimals={1} suffix=" yrs" />
        ) : (
          <span className="font-mono-tabular">N/A</span>
        ),
    },
  ];

  const displayedCards = visibleKpis
    ? cards.filter((c) => visibleKpis[c.key])
    : cards;

  if (displayedCards.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
        All KPI cards are hidden in Customizable Dashboard Studio. Enable one or more cards to display metrics.
      </div>
    );
  }

  const gridColsClass =
    displayedCards.length === 1
      ? 'grid-cols-1'
      : displayedCards.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : displayedCards.length === 3
          ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4';

  return (
    <div className={`grid ${gridColsClass} gap-4 perspective-1000`}>
      {displayedCards.map((card) => {
        const Icon = card.icon;
        return (
          <TiltCard3D
            key={card.label}
            glowColor={card.glow}
            className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] hover:border-blue-400/60 dark:hover:border-cyan-400/40"
          >
            <div className="p-5 flex flex-col justify-between h-full">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-medium text-slate-600 dark:text-slate-300 leading-snug">
                  {card.label}
                </p>
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}
                  aria-hidden="true"
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="mt-4">
                <p className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {card.renderValue()}
                </p>
                <p
                  className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate"
                  title={card.subtext}
                >
                  {card.subtext}
                </p>
              </div>
            </div>
          </TiltCard3D>
        );
      })}
    </div>
  );
}
