import { useState } from 'react';
import { CalendarClock, Info } from 'lucide-react';
import type { AnalyticsSummary } from '../types/hr';

interface WorkforceTimelineProps {
  analytics: AnalyticsSummary;
}

export function WorkforceTimeline({ analytics }: WorkforceTimelineProps) {
  const { monthlyExits, reportingPeriod, exitReasons } = analytics;
  const [startIdx, setStartIdx] = useState(0);
  const [endIdx, setEndIdx] = useState(Math.max(0, monthlyExits.length - 1));
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const safeStart = Math.min(startIdx, Math.max(0, monthlyExits.length - 1));
  const safeEnd = Math.max(safeStart, Math.min(endIdx, Math.max(0, monthlyExits.length - 1)));
  const visibleMonths = monthlyExits.slice(safeStart, safeEnd + 1);

  const chartW = 760;
  const chartH = 260;
  const padL = 44;
  const padR = 20;
  const padT = 22;
  const padB = 40;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const maxMonthly = Math.max(4, ...visibleMonths.map((m) => m.exits));
  const yMax = Math.ceil(maxMonthly * 1.15);
  const ticks = [0, Math.round(yMax / 2), yMax];

  const hoveredMonth = hoveredIdx !== null ? visibleMonths[hoveredIdx] : null;
  const totalVol = visibleMonths.reduce((a, b) => a + b.voluntaryExits, 0);
  const totalInvol = visibleMonths.reduce((a, b) => a + b.involuntaryExits, 0);
  const totalVisibleExits = visibleMonths.reduce((a, b) => a + b.exits, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-blue-600 dark:text-cyan-300" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Workforce Timeline
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Chronological view of monthly exits, voluntary vs. involuntary splits, and exit reasons over time.
          </p>
        </div>
        <span className="text-xs font-mono-tabular text-slate-500 dark:text-cyan-300">
          Available Reporting Dates: {reportingPeriod}
        </span>
      </div>

      {/* Transparent Date Governance Notice */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-slate-50/90 dark:bg-[#0A1D3B]/60 p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Timeline figures are derived strictly from recorded exit months/dates in the active dataset. Joining dates are never fabricated when absent from the source file.
        </p>
      </div>

      {/* Main Stacked Monthly Voluntary vs Involuntary Chart + Zoom */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Monthly Voluntary vs. Involuntary Exits
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Range summary: {totalVisibleExits} exits ({totalVol} voluntary · {totalInvol} involuntary)
            </p>
          </div>

          {monthlyExits.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <label htmlFor="tl-start" className="text-slate-500 dark:text-slate-400">
                From:
              </label>
              <select
                id="tl-start"
                value={safeStart}
                onChange={(e) => {
                  const s = Number(e.target.value);
                  setStartIdx(s);
                  if (s > safeEnd) setEndIdx(s);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
              >
                {monthlyExits.map((m, i) => (
                  <option key={m.monthKey} value={i}>
                    {m.monthLabel}
                  </option>
                ))}
              </select>

              <label htmlFor="tl-end" className="text-slate-500 dark:text-slate-400">
                To:
              </label>
              <select
                id="tl-end"
                value={safeEnd}
                onChange={(e) => {
                  const en = Number(e.target.value);
                  setEndIdx(en);
                  if (en < safeStart) setStartIdx(en);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 text-slate-900 dark:text-white"
              >
                {monthlyExits.map((m, i) => (
                  <option key={m.monthKey} value={i}>
                    {m.monthLabel}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setStartIdx(0);
                  setEndIdx(Math.max(0, monthlyExits.length - 1));
                }}
                className="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-cyan-500/15 text-blue-700 dark:text-cyan-300 font-medium cursor-pointer"
              >
                Full Range
              </button>
            </div>
          )}
        </div>

        {visibleMonths.length === 0 ? (
          <div className="h-48 flex items-center justify-center border border-dashed border-slate-300 dark:border-white/15 rounded-xl text-xs text-slate-500 dark:text-slate-400">
            No exit months available in the active dataset or filter slice.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto min-w-[460px]"
              role="img"
              aria-label="Workforce timeline stacked exit chart"
            >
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

              {visibleMonths.map((m, idx) => {
                const slotW = innerW / visibleMonths.length;
                const barW = Math.min(38, slotW * 0.56);
                const x = padL + idx * slotW + (slotW - barW) / 2;

                const volH = (m.voluntaryExits / yMax) * innerH;
                const involH = (m.involuntaryExits / yMax) * innerH;
                const otherExits = Math.max(
                  0,
                  m.exits - m.voluntaryExits - m.involuntaryExits
                );
                const otherH = (otherExits / yMax) * innerH;

                const volY = padT + innerH - volH;
                const involY = volY - involH;
                const otherY = involY - otherH;
                const isHovered = hoveredIdx === idx;

                return (
                  <g
                    key={m.monthKey}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    {isHovered && (
                      <rect
                        x={x - 4}
                        y={padT}
                        width={barW + 8}
                        height={innerH}
                        rx={6}
                        className="fill-blue-500/10 dark:fill-cyan-400/10"
                      />
                    )}
                    {volH > 0 && (
                      <rect
                        x={x}
                        y={volY}
                        width={barW}
                        height={volH}
                        rx={2}
                        fill="#3B82F6"
                      />
                    )}
                    {involH > 0 && (
                      <rect
                        x={x}
                        y={involY}
                        width={barW}
                        height={involH}
                        rx={2}
                        fill="#8B5CF6"
                      />
                    )}
                    {otherH > 0 && (
                      <rect
                        x={x}
                        y={otherY}
                        width={barW}
                        height={otherH}
                        rx={2}
                        fill="#22D3EE"
                      />
                    )}
                    <text
                      x={x + barW / 2}
                      y={Math.min(volY, involY, otherY) - 6}
                      textAnchor="middle"
                      className="fill-slate-900 dark:fill-white text-[10px] font-semibold font-mono-tabular"
                    >
                      {m.exits}
                    </text>
                    <text
                      x={x + barW / 2}
                      y={padT + innerH + 18}
                      textAnchor="middle"
                      className="fill-slate-600 dark:fill-slate-300 text-[10.5px]"
                    >
                      {m.monthLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4 text-slate-600 dark:text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#3B82F6]" /> Voluntary
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#8B5CF6]" /> Involuntary
            </span>
          </div>

          {hoveredMonth ? (
            <span className="font-mono-tabular text-blue-700 dark:text-cyan-300">
              {hoveredMonth.monthLabel}: {hoveredMonth.exits} exits · Top reason:{' '}
              {hoveredMonth.reasonsBreakdown[0]?.reason ?? 'N/A'}
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              Hover any month bar to view top monthly separation driver
            </span>
          )}
        </div>
      </section>

      {/* Monthly Exit Reasons Chronological Table */}
      <section className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Exit Reasons Over Time
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
            {exitReasons.length} tracked reasons
          </span>
        </div>

        {visibleMonths.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
            No monthly exit reason data available.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-3">Month</th>
                  <th className="py-2 px-3 text-right">Total Exits</th>
                  <th className="py-2 px-3 text-right">Voluntary</th>
                  <th className="py-2 px-3 text-right">Involuntary</th>
                  <th className="py-2 pl-3">Leading Exit Reasons in Month</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                {visibleMonths.map((m) => (
                  <tr key={m.monthKey} className="hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">
                      {m.monthLabel}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold text-blue-600 dark:text-cyan-300">
                      {m.exits}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                      {m.voluntaryExits}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                      {m.involuntaryExits}
                    </td>
                    <td className="py-2.5 pl-3 text-slate-600 dark:text-slate-300">
                      {m.reasonsBreakdown
                        .slice(0, 3)
                        .map((r) => `${r.reason} (${r.count})`)
                        .join(' · ') || 'Not specified'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
