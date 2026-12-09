import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { GitCompareArrows, RotateCcw } from 'lucide-react';
import type {
  AnalyticsSummary,
  DatasetMeta,
  DepartmentStat,
  EmployeeRecord,
  JobLevelStat,
  MonthlyExitStat,
} from '../types/hr';

export interface ChartVisibility {
  department: boolean;
  jobLevel: boolean;
  monthly: boolean;
  exitReasons: boolean;
}

interface AttritionChartsProps {
  analytics: AnalyticsSummary;
  allRecords: EmployeeRecord[];
  filteredRecords: EmployeeRecord[];
  meta: DatasetMeta;
  selectedDepartment: string;
  selectedJobLevel: string;
  onSelectDepartment: (dept: string) => void;
  onSelectJobLevel: (level: string) => void;
  onResetAllFilters: () => void;
  visibleCharts?: ChartVisibility;
  showComparisonPanel?: boolean;
}

const DONUT_PALETTE = ['#3B82F6', '#22D3EE', '#8B5CF6', '#6366F1', '#0EA5E9', '#A78BFA'];

export function AttritionCharts({
  analytics,
  filteredRecords,
  meta,
  selectedDepartment,
  selectedJobLevel,
  onSelectDepartment,
  onSelectJobLevel,
  onResetAllFilters,
  visibleCharts,
  showComparisonPanel = true,
}: AttritionChartsProps) {
  const [deptMode, setDeptMode] = useState<'3d' | 'horizontal'>('3d');
  const [levelMode, setLevelMode] = useState<'donut' | 'bar'>('donut');
  const [monthlyMode, setMonthlyMode] = useState<'line' | 'bar'>('line');
  const [reasonMode, setReasonMode] = useState<'bars' | 'grid'>('bars');
  const [zoomRange, setZoomRange] = useState<{ startIdx: number; endIdx: number }>({
    startIdx: 0,
    endIdx: Math.max(0, analytics.monthlyExits.length - 1),
  });
  const [selectedReason, setSelectedReason] = useState<string | null>(null);

  const safeStart = Math.min(zoomRange.startIdx, Math.max(0, analytics.monthlyExits.length - 1));
  const safeEnd = Math.max(
    safeStart,
    Math.min(zoomRange.endIdx, Math.max(0, analytics.monthlyExits.length - 1))
  );
  const zoomedMonthly = analytics.monthlyExits.slice(safeStart, safeEnd + 1);
  const isZoomed =
    analytics.monthlyExits.length > 1 &&
    (safeStart > 0 || safeEnd < analytics.monthlyExits.length - 1);

  const hasChartInteraction =
    selectedDepartment !== 'All' ||
    selectedJobLevel !== 'All' ||
    selectedReason !== null ||
    isZoomed;

  function handleResetCharts() {
    onResetAllFilters();
    setSelectedReason(null);
    setZoomRange({
      startIdx: 0,
      endIdx: Math.max(0, analytics.monthlyExits.length - 1),
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Interactive Attrition Visuals
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Click chart segments to cross-filter · Switch chart views · Zoom date ranges
          </p>
        </div>
        <button
          type="button"
          onClick={handleResetCharts}
          disabled={!hasChartInteraction}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-cyan-300 bg-blue-50 dark:bg-cyan-500/15 hover:bg-blue-100 dark:hover:bg-cyan-500/25 border border-blue-200 dark:border-cyan-400/25 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Chart Interactions</span>
        </button>
      </div>

      {(visibleCharts === undefined ||
        visibleCharts.department ||
        visibleCharts.jobLevel ||
        visibleCharts.monthly ||
        visibleCharts.exitReasons) ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {(visibleCharts === undefined || visibleCharts.department) && (
            <DepartmentInteractiveChart
              data={analytics.departmentStats}
              overallRate={analytics.overallAttritionRate}
              mode={deptMode}
              onChangeMode={setDeptMode}
              selectedDepartment={selectedDepartment}
              onSelectDepartment={onSelectDepartment}
            />
          )}

          {(visibleCharts === undefined || visibleCharts.jobLevel) && (
            <JobLevelInteractiveChart
              data={analytics.jobLevelStats}
              totalExits={analytics.totalExits}
              mode={levelMode}
              onChangeMode={setLevelMode}
              selectedJobLevel={selectedJobLevel}
              onSelectJobLevel={onSelectJobLevel}
            />
          )}

          {(visibleCharts === undefined || visibleCharts.monthly) && (
            <MonthlyExitsInteractiveChart
              fullData={analytics.monthlyExits}
              data={zoomedMonthly}
              mode={monthlyMode}
              onChangeMode={setMonthlyMode}
              startIdx={safeStart}
              endIdx={safeEnd}
              onChangeRange={setZoomRange}
            />
          )}

          {(visibleCharts === undefined || visibleCharts.exitReasons) && (
            <ExitReasonsInteractiveChart
              data={analytics.exitReasons}
              totalExits={analytics.totalExits}
              mode={reasonMode}
              onChangeMode={setReasonMode}
              selectedReason={selectedReason}
              onSelectReason={setSelectedReason}
            />
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-6 text-center text-xs text-slate-500 dark:text-slate-400">
          All four charts are currently hidden in Customizable Dashboard Studio. Enable at least one chart to visualize attrition patterns.
        </div>
      )}

      {/* Side-by-Side Comparison Mode */}
      {showComparisonPanel && (
        <ComparisonModePanel records={filteredRecords} meta={meta} />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Department-Wise Attrition Rate (3D Columns / Horizontal Bars Switch)    */
/* -------------------------------------------------------------------------- */
function DepartmentInteractiveChart({
  data,
  overallRate,
  mode,
  onChangeMode,
  selectedDepartment,
  onSelectDepartment,
}: {
  data: DepartmentStat[];
  overallRate: number;
  mode: '3d' | 'horizontal';
  onChangeMode: (m: '3d' | 'horizontal') => void;
  selectedDepartment: string;
  onSelectDepartment: (dept: string) => void;
}) {
  const [hoveredDept, setHoveredDept] = useState<DepartmentStat | null>(null);

  const maxRate = Math.max(30, ...data.map((d) => Math.ceil(d.attritionRate / 5) * 5));
  const chartW = 540;
  const chartH = 250;
  const padL = 44;
  const padR = 22;
  const padT = 26;
  const padB = 48;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const depthX = 9;
  const depthY = 6;
  const benchmarkY = padT + innerH - (overallRate / maxRate) * innerH;
  const ticks = [0, maxRate * 0.25, maxRate * 0.5, maxRate * 0.75, maxRate];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 flex flex-col justify-between shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Department-Wise Attrition Rate
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Click a department to cross-filter · Benchmark {overallRate.toFixed(1)}%
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => onChangeMode('3d')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
              mode === '3d'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            3D Columns
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('horizontal')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
              mode === 'horizontal'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Ranked Bars
          </button>
        </div>
      </div>

      {data.length === 0 ? (
        <EmptyChartMessage message="No department records match the active filters." />
      ) : mode === '3d' ? (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto min-w-[360px]"
            role="img"
            aria-label="Department-wise attrition rate 3D bar chart"
          >
            <defs>
              <linearGradient id="bar3dHigh" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="55%" stopColor="#3B82F6" />
                <stop offset="100%" stopColor="#4F46E5" />
              </linearGradient>
              <linearGradient id="bar3dStd" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60A5FA" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
              <linearGradient id="bar3dSelected" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#6D28D9" />
              </linearGradient>
              <filter id="barGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#22D3EE" floodOpacity="0.55" />
              </filter>
            </defs>

            {ticks.map((t, idx) => {
              const y = padT + innerH - (t / maxRate) * innerH;
              return (
                <g key={idx}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-white/10"
                    strokeDasharray={idx === 0 ? undefined : '3 4'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono-tabular"
                  >
                    {Math.round(t)}%
                  </text>
                </g>
              );
            })}

            {data.map((item, idx) => {
              const slotW = innerW / data.length;
              const barW = Math.min(40, slotW * 0.52);
              const x = padL + idx * slotW + (slotW - barW - depthX) / 2;
              const barH = Math.max(4, (item.attritionRate / maxRate) * innerH);
              const y = padT + innerH - barH;
              const isSelected = selectedDepartment === item.department;
              const isHovered = hoveredDept?.department === item.department;
              const isAboveBenchmark = item.attritionRate >= overallRate;

              const frontFill = isSelected
                ? 'url(#bar3dSelected)'
                : isAboveBenchmark
                  ? 'url(#bar3dHigh)'
                  : 'url(#bar3dStd)';
              const topColor = isSelected ? '#C4B5FD' : isAboveBenchmark ? '#67E8F9' : '#93C5FD';
              const sideColor = isSelected ? '#4C1D95' : isAboveBenchmark ? '#1E3A8A' : '#1E40AF';
              const shortName =
                item.department.length > 12 ? `${item.department.slice(0, 11)}…` : item.department;

              const topFace = `${x},${y} ${x + depthX},${y - depthY} ${x + barW + depthX},${
                y - depthY
              } ${x + barW},${y}`;
              const sideFace = `${x + barW},${y} ${x + barW + depthX},${
                y - depthY
              } ${x + barW + depthX},${y + barH - depthY} ${x + barW},${y + barH}`;

              return (
                <g
                  key={item.department}
                  className="cursor-pointer"
                  filter={isHovered || isSelected ? 'url(#barGlow)' : undefined}
                  onMouseEnter={() => setHoveredDept(item)}
                  onMouseLeave={() => setHoveredDept(null)}
                  onClick={() => onSelectDepartment(isSelected ? 'All' : item.department)}
                >
                  <polygon points={sideFace} fill={sideColor} opacity={0.92} />
                  <polygon points={topFace} fill={topColor} opacity={0.95} />
                  <rect x={x} y={y} width={barW} height={barH} fill={frontFill} />
                  <text
                    x={x + (barW + depthX) / 2}
                    y={y - depthY - 6}
                    textAnchor="middle"
                    className="fill-slate-900 dark:fill-cyan-200 text-[10px] font-semibold font-mono-tabular"
                  >
                    {item.attritionRate.toFixed(1)}%
                  </text>
                  <text
                    x={x + barW / 2}
                    y={padT + innerH + 18}
                    textAnchor="middle"
                    className="fill-slate-700 dark:fill-slate-200 text-[10.5px] font-medium"
                  >
                    {shortName}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={padT + innerH + 32}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono-tabular"
                  >
                    {item.exits}/{item.employees}
                  </text>
                </g>
              );
            })}

            <line
              x1={padL}
              y1={benchmarkY}
              x2={chartW - padR}
              y2={benchmarkY}
              className="stroke-slate-700 dark:stroke-cyan-300"
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          </svg>
        </div>
      ) : (
        <div className="space-y-2.5 my-auto py-2">
          {data.map((item) => {
            const isSelected = selectedDepartment === item.department;
            const widthPct = Math.max(4, (item.attritionRate / maxRate) * 100);
            return (
              <button
                key={item.department}
                type="button"
                onClick={() => onSelectDepartment(isSelected ? 'All' : item.department)}
                onMouseEnter={() => setHoveredDept(item)}
                onMouseLeave={() => setHoveredDept(null)}
                className={`w-full text-left rounded-xl p-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-blue-500/20 ring-1 ring-blue-500 dark:ring-cyan-400'
                    : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-900 dark:text-white">
                    {item.department}
                  </span>
                  <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                    <strong className="text-blue-600 dark:text-cyan-300">
                      {item.attritionRate.toFixed(1)}%
                    </strong>{' '}
                    ({item.exits} exits / {item.employees} staff)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500 transition-all duration-300"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Legend & Hover Readout Footer */}
      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-cyan-400" /> Above avg
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-500" /> Below avg
          </span>
        </div>
        {hoveredDept ? (
          <span className="font-mono-tabular text-slate-900 dark:text-cyan-300">
            {hoveredDept.department}: {hoveredDept.exits} exits / {hoveredDept.employees} ({hoveredDept.attritionRate.toFixed(1)}%)
          </span>
        ) : (
          <span>Dashed line indicates cohort average ({overallRate.toFixed(1)}%)</span>
        )}
      </div>
    </motion.section>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Attrition by Job Level (Glowing Donut / Bar Switch)                     */
/* -------------------------------------------------------------------------- */
function JobLevelInteractiveChart({
  data,
  totalExits,
  mode,
  onChangeMode,
  selectedJobLevel,
  onSelectJobLevel,
}: {
  data: JobLevelStat[];
  totalExits: number;
  mode: 'donut' | 'bar';
  onChangeMode: (m: 'donut' | 'bar') => void;
  selectedJobLevel: string;
  onSelectJobLevel: (level: string) => void;
}) {
  const [hoveredLevel, setHoveredLevel] = useState<JobLevelStat | null>(null);

  const size = 212;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 72;
  const strokeW = 28;
  const circumference = 2 * Math.PI * radius;

  let cumulativeFraction = 0;
  const activeSlice =
    hoveredLevel ?? data.find((d) => d.jobLevel === selectedJobLevel) ?? null;
  const maxRate = Math.max(25, ...data.map((d) => d.attritionRate));

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38 }}
      className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 flex flex-col justify-between shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Attrition by Job Level
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Exit share & level-specific attrition rate · Click to filter
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => onChangeMode('donut')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
              mode === 'donut'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Donut
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('bar')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
              mode === 'bar'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Rate Bars
          </button>
        </div>
      </div>

      {totalExits === 0 || data.length === 0 ? (
        <EmptyChartMessage message="No employee exits recorded in the selected cohort." />
      ) : mode === 'donut' ? (
        <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
          <div className="relative shrink-0">
            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              role="img"
              aria-label="Attrition by job level donut chart"
            >
              <defs>
                <filter id="sliceGlow" x="-25%" y="-25%" width="150%" height="150%">
                  <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#38BDF8" floodOpacity="0.6" />
                </filter>
              </defs>
              <circle
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                className="stroke-slate-100 dark:stroke-white/10"
                strokeWidth={strokeW}
              />
              {data.map((item, idx) => {
                const fraction = totalExits > 0 ? item.exits / totalExits : 0;
                if (fraction <= 0) return null;
                const dashLen = Math.max(0, fraction * circumference - 2.5);
                const dashOffset = -cumulativeFraction * circumference;
                cumulativeFraction += fraction;

                const isHighlighted =
                  hoveredLevel?.jobLevel === item.jobLevel ||
                  selectedJobLevel === item.jobLevel;

                return (
                  <circle
                    key={item.jobLevel}
                    cx={cx}
                    cy={cy}
                    r={radius}
                    fill="none"
                    stroke={DONUT_PALETTE[idx % DONUT_PALETTE.length]}
                    strokeWidth={isHighlighted ? strokeW + 6 : strokeW}
                    strokeDasharray={`${dashLen} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    transform={`rotate(-90 ${cx} ${cy})`}
                    filter={isHighlighted ? 'url(#sliceGlow)' : undefined}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHoveredLevel(item)}
                    onMouseLeave={() => setHoveredLevel(null)}
                    onClick={() =>
                      onSelectJobLevel(
                        selectedJobLevel === item.jobLevel ? 'All' : item.jobLevel
                      )
                    }
                  />
                );
              })}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-6 text-center">
              <span className="text-xl font-extrabold text-slate-900 dark:text-white font-mono-tabular">
                {activeSlice
                  ? `${activeSlice.shareOfExits.toFixed(1)}%`
                  : totalExits.toLocaleString()}
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-300 truncate max-w-[105px]">
                {activeSlice ? activeSlice.jobLevel : 'Total Exits'}
              </span>
            </div>
          </div>

          <div className="w-full flex-1 space-y-1.5">
            {data.map((item, idx) => {
              const color = DONUT_PALETTE[idx % DONUT_PALETTE.length];
              const isSelected = selectedJobLevel === item.jobLevel;
              return (
                <button
                  key={item.jobLevel}
                  type="button"
                  onMouseEnter={() => setHoveredLevel(item)}
                  onMouseLeave={() => setHoveredLevel(null)}
                  onClick={() =>
                    onSelectJobLevel(isSelected ? 'All' : item.jobLevel)
                  }
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-500/20 ring-1 ring-blue-500 dark:ring-cyan-400'
                      : 'hover:bg-slate-50 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                      {item.jobLevel}
                    </span>
                  </div>
                  <div className="text-right shrink-0 font-mono-tabular text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {item.exits}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 ml-1.5">
                      ({item.shareOfExits.toFixed(1)}% share · {item.attritionRate.toFixed(1)}% rate)
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 my-auto py-2">
          {data.map((item, idx) => {
            const isSelected = selectedJobLevel === item.jobLevel;
            const widthPct = Math.max(4, (item.attritionRate / maxRate) * 100);
            return (
              <button
                key={item.jobLevel}
                type="button"
                onClick={() => onSelectJobLevel(isSelected ? 'All' : item.jobLevel)}
                className={`w-full text-left rounded-xl p-2 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-blue-500/20 ring-1 ring-blue-500 dark:ring-cyan-400'
                    : 'hover:bg-slate-50 dark:hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium text-slate-900 dark:text-white">
                    {item.jobLevel}
                  </span>
                  <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                    <strong className="text-blue-600 dark:text-cyan-300">
                      {item.attritionRate.toFixed(1)}% rate
                    </strong>{' '}
                    ({item.exits}/{item.employees})
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${widthPct}%`,
                      backgroundColor: DONUT_PALETTE[idx % DONUT_PALETTE.length],
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>Shows both share of total exits (%) and headcount exit rate</span>
        <span className="font-mono-tabular">{totalExits} exits</span>
      </div>
    </motion.section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Monthly Employee Exits (Line / Bar Switch + Date Range Zoom)            */
/* -------------------------------------------------------------------------- */
function MonthlyExitsInteractiveChart({
  fullData,
  data,
  mode,
  onChangeMode,
  startIdx,
  endIdx,
  onChangeRange,
}: {
  fullData: MonthlyExitStat[];
  data: MonthlyExitStat[];
  mode: 'line' | 'bar';
  onChangeMode: (m: 'line' | 'bar') => void;
  startIdx: number;
  endIdx: number;
  onChangeRange: (r: { startIdx: number; endIdx: number }) => void;
}) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartW = 540;
  const chartH = 225;
  const padL = 38;
  const padR = 20;
  const padT = 20;
  const padB = 34;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const maxExits = Math.max(4, ...data.map((d) => d.exits));
  const yMax = Math.ceil(maxExits * 1.15);
  const ticks = [0, Math.round(yMax / 2), yMax];

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? padL + innerW / 2
        : padL + (idx / (data.length - 1)) * innerW;
    const y = padT + innerH - (d.exits / yMax) * innerH;
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(
          padT + innerH
        ).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const hoveredPoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const totalInRange = data.reduce((acc, m) => acc + m.exits, 0);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.41 }}
      className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 flex flex-col justify-between shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Monthly Employee Exits
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Zoom date ranges · Hover for voluntary vs. involuntary breakdown
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => onChangeMode('line')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
              mode === 'line'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Glow Line
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('bar')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
              mode === 'bar'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Monthly Bars
          </button>
        </div>
      </div>

      {/* Date Range Zoom Controls */}
      {fullData.length > 2 && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-[11px]">
          <div className="flex items-center gap-1.5">
            <label htmlFor="zoom-start" className="text-slate-500 dark:text-slate-400">
              From:
            </label>
            <select
              id="zoom-start"
              value={startIdx}
              onChange={(e) => {
                const nextStart = Number(e.target.value);
                onChangeRange({
                  startIdx: nextStart,
                  endIdx: Math.max(nextStart, endIdx),
                });
              }}
              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-[#071124] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white"
            >
              {fullData.map((m, idx) => (
                <option key={m.monthKey} value={idx}>
                  {m.monthLabel}
                </option>
              ))}
            </select>

            <label htmlFor="zoom-end" className="text-slate-500 dark:text-slate-400 ml-1">
              To:
            </label>
            <select
              id="zoom-end"
              value={endIdx}
              onChange={(e) => {
                const nextEnd = Number(e.target.value);
                onChangeRange({
                  startIdx: Math.min(startIdx, nextEnd),
                  endIdx: nextEnd,
                });
              }}
              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-[#071124] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white"
            >
              {fullData.map((m, idx) => (
                <option key={m.monthKey} value={idx}>
                  {m.monthLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeRange({ startIdx: 0, endIdx: fullData.length - 1 })}
              className="px-2 py-1 rounded-md bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              All
            </button>
            {fullData.length >= 6 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onChangeRange({ startIdx: 0, endIdx: Math.floor(fullData.length / 2) - 1 })
                  }
                  className="px-2 py-1 rounded-md bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  H1
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeRange({
                      startIdx: Math.floor(fullData.length / 2),
                      endIdx: fullData.length - 1,
                    })
                  }
                  className="px-2 py-1 rounded-md bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  H2
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {data.length === 0 ? (
        <EmptyChartMessage message="Monthly exit dates are unavailable for the current selection." />
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full h-auto min-w-[360px]"
            role="img"
            aria-label="Monthly employee exits chart"
          >
            <defs>
              <linearGradient id="glowLineStroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="50%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
              <linearGradient id="glowLineArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {ticks.map((t, idx) => {
              const y = padT + innerH - (t / yMax) * innerH;
              return (
                <g key={idx}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={chartW - padR}
                    y2={y}
                    className="stroke-slate-200 dark:stroke-white/10"
                    strokeDasharray={idx === 0 ? undefined : '3 4'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono-tabular"
                  >
                    {t}
                  </text>
                </g>
              );
            })}

            {mode === 'line' ? (
              <>
                {areaPath && <path d={areaPath} fill="url(#glowLineArea)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="url(#glowLineStroke)"
                    strokeWidth={2.75}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}
                {points.map((p, idx) => {
                  const isActive = hoveredIdx === idx;
                  return (
                    <g
                      key={p.monthKey}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    >
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isActive ? 6.5 : 4}
                        fill={isActive ? '#22D3EE' : '#0B1730'}
                        stroke={isActive ? '#FFFFFF' : '#22D3EE'}
                        strokeWidth={2}
                      />
                      {(data.length <= 14 || idx % 2 === 0) && (
                        <text
                          x={p.x}
                          y={padT + innerH + 18}
                          textAnchor="middle"
                          className="fill-slate-600 dark:fill-slate-300 text-[10px]"
                        >
                          {p.monthLabel}
                        </text>
                      )}
                    </g>
                  );
                })}
              </>
            ) : (
              data.map((m, idx) => {
                const slotW = innerW / data.length;
                const barW = Math.min(32, slotW * 0.6);
                const x = padL + idx * slotW + (slotW - barW) / 2;
                const barH = Math.max(2, (m.exits / yMax) * innerH);
                const y = padT + innerH - barH;
                const isActive = hoveredIdx === idx;
                return (
                  <g
                    key={m.monthKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={4}
                      fill={isActive ? '#22D3EE' : '#3B82F6'}
                    />
                    <text
                      x={x + barW / 2}
                      y={padT + innerH + 18}
                      textAnchor="middle"
                      className="fill-slate-600 dark:fill-slate-300 text-[10px]"
                    >
                      {m.monthLabel}
                    </text>
                  </g>
                );
              })
            )}
          </svg>
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        {hoveredPoint ? (
          <span className="font-mono-tabular text-slate-900 dark:text-cyan-300">
            {hoveredPoint.monthLabel}: {hoveredPoint.exits} exits ({hoveredPoint.voluntaryExits} vol ·{' '}
            {hoveredPoint.involuntaryExits} invol ·{' '}
            {totalInRange > 0 ? ((hoveredPoint.exits / totalInRange) * 100).toFixed(1) : '0.0'}% of range)
          </span>
        ) : (
          <span>Showing {data.length} month(s)</span>
        )}
        <span className="font-mono-tabular">{totalInRange} exits in range</span>
      </div>
    </motion.section>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Exit Reasons Distribution (Ranked Bars / Proportional Share Switch)     */
/* -------------------------------------------------------------------------- */
function ExitReasonsInteractiveChart({
  data,
  totalExits,
  mode,
  onChangeMode,
  selectedReason,
  onSelectReason,
}: {
  data: { reason: string; count: number; shareOfExits: number }[];
  totalExits: number;
  mode: 'bars' | 'grid';
  onChangeMode: (m: 'bars' | 'grid') => void;
  selectedReason: string | null;
  onSelectReason: (r: string | null) => void;
}) {
  const topReasons = data.slice(0, 7);
  const maxCount = Math.max(1, ...topReasons.map((d) => d.count));

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.44 }}
      className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 flex flex-col justify-between shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Exit Reasons Distribution
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Reported separation reasons · Click a reason to inspect
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06]">
          <button
            type="button"
            onClick={() => onChangeMode('bars')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
              mode === 'bars'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Ranked Bars
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('grid')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg cursor-pointer transition-colors ${
              mode === 'grid'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Share Cards
          </button>
        </div>
      </div>

      {topReasons.length === 0 ? (
        <EmptyChartMessage message="No exit reasons recorded for the selected filters." />
      ) : mode === 'bars' ? (
        <div className="space-y-2.5 my-auto">
          {topReasons.map((item, idx) => {
            const widthPct = Math.max(4, (item.count / maxCount) * 100);
            const isSelected = selectedReason === item.reason;
            const gradient =
              idx === 0
                ? 'from-cyan-400 via-blue-500 to-violet-500'
                : idx === 1
                  ? 'from-blue-500 to-indigo-500'
                  : 'from-sky-400 to-blue-600';

            return (
              <button
                key={item.reason}
                type="button"
                onClick={() => onSelectReason(isSelected ? null : item.reason)}
                className={`w-full text-left rounded-xl px-2.5 py-1.5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 dark:bg-blue-500/20 ring-1 ring-blue-500 dark:ring-cyan-400'
                    : 'hover:bg-slate-50 dark:hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center justify-between gap-3 text-xs mb-1.5">
                  <span className="font-medium text-slate-800 dark:text-slate-100 truncate">
                    {item.reason}
                  </span>
                  <span className="font-mono-tabular text-slate-500 dark:text-slate-400 shrink-0">
                    <strong className="text-slate-900 dark:text-white">{item.count}</strong> ·{' '}
                    {item.shareOfExits.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-300`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 my-auto">
          {topReasons.slice(0, 6).map((item) => {
            const isSelected = selectedReason === item.reason;
            return (
              <button
                key={item.reason}
                type="button"
                onClick={() => onSelectReason(isSelected ? null : item.reason)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-blue-500 dark:border-cyan-400 bg-blue-50 dark:bg-blue-500/20'
                    : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]'
                }`}
              >
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                  {item.reason}
                </p>
                <p className="mt-1.5 text-lg font-extrabold text-blue-600 dark:text-cyan-300 font-mono-tabular">
                  {item.shareOfExits.toFixed(1)}%
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {item.count} exits
                </p>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
        <span>
          {selectedReason
            ? `Focused on "${selectedReason}"`
            : 'Top exit drivers in current filter scope'}
        </span>
        <span className="font-mono-tabular">{totalExits} total exits</span>
      </div>
    </motion.section>
  );
}

/* -------------------------------------------------------------------------- */
/* Side-by-Side Comparison Mode (Departments or Job Levels)                   */
/* -------------------------------------------------------------------------- */
function ComparisonModePanel({
  records,
  meta,
}: {
  records: EmployeeRecord[];
  meta: DatasetMeta;
}) {
  const [dimension, setDimension] = useState<'department' | 'jobLevel'>('department');

  const options = useMemo(() => {
    const vals = Array.from(
      new Set(records.map((r) => (dimension === 'department' ? r.department : r.jobLevel)))
    );
    return vals;
  }, [records, dimension]);

  const [entityA, setEntityA] = useState<string>('');
  const [entityB, setEntityB] = useState<string>('');

  const resolvedA = options.includes(entityA) ? entityA : options[0] ?? '';
  const resolvedB = options.includes(entityB)
    ? entityB
    : options[1] ?? options[0] ?? '';

  function summarize(label: string) {
    const sub = records.filter((r) =>
      dimension === 'department' ? r.department === label : r.jobLevel === label
    );
    const exits = sub.filter((r) => r.attrition);
    const vol = exits.filter((r) => r.exitType === 'Voluntary').length;
    const rate = sub.length ? (exits.length / sub.length) * 100 : 0;
    const tenures = exits.map((r) => r.tenureYears).filter((v): v is number => v !== null);
    const avgTenure = tenures.length
      ? tenures.reduce((a, b) => a + b, 0) / tenures.length
      : null;
    const otKnown = sub.filter((r) => r.overtime !== null);
    const otShare = otKnown.length
      ? (otKnown.filter((r) => r.overtime).length / otKnown.length) * 100
      : null;
    const sats = sub.map((r) => r.jobSatisfaction).filter((v): v is number => v !== null);
    const avgSat = sats.length ? sats.reduce((a, b) => a + b, 0) / sats.length : null;
    const hpCut = meta.ratingScaleMax >= 5 ? 4 : 3.5;
    const hpExits = exits.filter(
      (r) => r.performanceRating !== null && r.performanceRating >= hpCut
    ).length;

    return {
      headcount: sub.length,
      exits: exits.length,
      rate,
      volPct: exits.length ? (vol / exits.length) * 100 : 0,
      avgTenure,
      otShare,
      avgSat,
      hpExits,
    };
  }

  const statA = summarize(resolvedA);
  const statB = summarize(resolvedB);

  const metrics = [
    {
      label: 'Headcount',
      aVal: statA.headcount.toLocaleString(),
      bVal: statB.headcount.toLocaleString(),
    },
    {
      label: 'Total Exits',
      aVal: statA.exits.toLocaleString(),
      bVal: statB.exits.toLocaleString(),
    },
    {
      label: 'Attrition Rate',
      aVal: `${statA.rate.toFixed(1)}%`,
      bVal: `${statB.rate.toFixed(1)}%`,
    },
    {
      label: 'Voluntary Share of Exits',
      aVal: `${statA.volPct.toFixed(1)}%`,
      bVal: `${statB.volPct.toFixed(1)}%`,
    },
    {
      label: 'Avg. Tenure of Leavers',
      aVal: statA.avgTenure !== null ? `${statA.avgTenure.toFixed(1)} yrs` : 'N/A',
      bVal: statB.avgTenure !== null ? `${statB.avgTenure.toFixed(1)} yrs` : 'N/A',
    },
    {
      label: 'Overtime Exposure',
      aVal: statA.otShare !== null ? `${statA.otShare.toFixed(1)}%` : 'N/A',
      bVal: statB.otShare !== null ? `${statB.otShare.toFixed(1)}%` : 'N/A',
    },
    {
      label: 'Avg. Job Satisfaction',
      aVal:
        statA.avgSat !== null ? `${statA.avgSat.toFixed(2)} / ${meta.ratingScaleMax}` : 'N/A',
      bVal:
        statB.avgSat !== null ? `${statB.avgSat.toFixed(2)} / ${meta.ratingScaleMax}` : 'N/A',
    },
    {
      label: 'High-Performer Exits',
      aVal: statA.hpExits.toLocaleString(),
      bVal: statB.hpExits.toLocaleString(),
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <GitCompareArrows className="w-5 h-5 text-blue-600 dark:text-cyan-300 shrink-0" />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Side-by-Side Comparison Mode
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Benchmark any two departments or job levels across retention and driver metrics
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06] self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setDimension('department')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
              dimension === 'department'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Compare Departments
          </button>
          <button
            type="button"
            onClick={() => setDimension('jobLevel')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer transition-colors ${
              dimension === 'jobLevel'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Compare Job Levels
          </button>
        </div>
      </div>

      {options.length < 2 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
          At least two {dimension === 'department' ? 'departments' : 'job levels'} are needed in the active filter scope to compare side by side.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div>
              <label
                htmlFor="compare-a"
                className="block text-[11px] font-semibold text-blue-600 dark:text-cyan-300 mb-1"
              >
                Cohort A
              </label>
              <select
                id="compare-a"
                value={resolvedA}
                onChange={(e) => setEntityA(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white"
              >
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="compare-b"
                className="block text-[11px] font-semibold text-violet-600 dark:text-violet-300 mb-1"
              >
                Cohort B
              </label>
              <select
                id="compare-b"
                value={resolvedB}
                onChange={(e) => setEntityB(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white"
              >
                {options.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3 font-semibold">Metric</th>
                  <th className="py-2 px-3 text-right font-semibold text-blue-600 dark:text-cyan-300">
                    {resolvedA}
                  </th>
                  <th className="py-2 pl-3 text-right font-semibold text-violet-600 dark:text-violet-300">
                    {resolvedB}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {metrics.map((m) => (
                  <tr key={m.label} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3 text-slate-700 dark:text-slate-300">{m.label}</td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {m.aVal}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {m.bVal}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function EmptyChartMessage({ message }: { message: string }) {
  return (
    <div className="h-48 flex items-center justify-center border border-dashed border-slate-300 dark:border-white/15 rounded-xl px-4 text-center">
      <p className="text-xs text-slate-500 dark:text-slate-400">{message}</p>
    </div>
  );
}
