import { useMemo, useState } from 'react';
import { Calculator, Info, RotateCcw, ShieldCheck } from 'lucide-react';
import type { AnalyticsSummary, DatasetMeta, EmployeeRecord } from '../types/hr';
import { TiltCard3D } from './TiltCard3D';

interface RetentionSimulatorProps {
  analytics: AnalyticsSummary;
  filteredRecords: EmployeeRecord[];
  meta: DatasetMeta;
}

interface ScenarioAssumptions {
  id: 'conservative' | 'moderate' | 'ambitious';
  name: string;
  overtimeReductionPct: number;
  satisfactionBoost: number;
  managerRatingBoost: number;
  voluntaryReductionPct: number;
}

const DEFAULT_SCENARIOS: ScenarioAssumptions[] = [
  {
    id: 'conservative',
    name: 'Conservative',
    overtimeReductionPct: 15,
    satisfactionBoost: 0.3,
    managerRatingBoost: 0.2,
    voluntaryReductionPct: 10,
  },
  {
    id: 'moderate',
    name: 'Moderate',
    overtimeReductionPct: 30,
    satisfactionBoost: 0.6,
    managerRatingBoost: 0.5,
    voluntaryReductionPct: 20,
  },
  {
    id: 'ambitious',
    name: 'Ambitious',
    overtimeReductionPct: 50,
    satisfactionBoost: 1.0,
    managerRatingBoost: 0.8,
    voluntaryReductionPct: 30,
  },
];

function evaluateScenario(
  scenario: ScenarioAssumptions,
  analytics: AnalyticsSummary,
  filteredRecords: EmployeeRecord[],
  scaleMax: number
) {
  const totalEmployees = filteredRecords.length;
  const baselineExits = analytics.totalExits;
  const baselineRate = analytics.overallAttritionRate;
  const voluntaryBase =
    analytics.voluntaryExits > 0 ? analytics.voluntaryExits : baselineExits;
  const involuntaryBase =
    analytics.voluntaryExits > 0 ? analytics.involuntaryExits : 0;

  if (totalEmployees === 0 || baselineExits === 0) {
    return {
      ...scenario,
      baselineExits,
      baselineRate,
      simulatedExits: baselineExits,
      simulatedRate: baselineRate,
      exitDifference: 0,
      rateDifference: 0,
      retainedEmployees: 0,
    };
  }

  const otVoluntaryLeavers = filteredRecords.filter(
    (r) =>
      r.attrition &&
      r.overtime === true &&
      (r.exitType === 'Voluntary' || analytics.voluntaryExits === 0)
  ).length;
  const otExcessFactor =
    analytics.drivers.overtimeYesRate !== null &&
    analytics.drivers.overtimeNoRate !== null &&
    analytics.drivers.overtimeYesRate > analytics.drivers.overtimeNoRate
      ? (analytics.drivers.overtimeYesRate - analytics.drivers.overtimeNoRate) /
        analytics.drivers.overtimeYesRate
      : 0.35;
  const overtimeSaved =
    otVoluntaryLeavers * otExcessFactor * (scenario.overtimeReductionPct / 100);

  const satCut = scaleMax >= 5 ? 3.2 : 2.5;
  const lowSatVoluntary = filteredRecords.filter(
    (r) =>
      r.attrition &&
      r.jobSatisfaction !== null &&
      r.jobSatisfaction <= satCut &&
      (r.exitType === 'Voluntary' || analytics.voluntaryExits === 0)
  ).length;
  const satisfactionSaved = lowSatVoluntary * (scenario.satisfactionBoost / scaleMax) * 0.85;

  const lowMgrVoluntary = filteredRecords.filter(
    (r) =>
      r.attrition &&
      r.managerRating !== null &&
      r.managerRating <= satCut &&
      (r.exitType === 'Voluntary' || analytics.voluntaryExits === 0)
  ).length;
  const managerSaved = lowMgrVoluntary * (scenario.managerRatingBoost / scaleMax) * 0.75;

  const combinedDriverSaved = overtimeSaved + satisfactionSaved + managerSaved;
  const remainingVoluntary = Math.max(0, voluntaryBase - combinedDriverSaved);
  const voluntaryDirectSaved = remainingVoluntary * (scenario.voluntaryReductionPct / 100);

  const maxRealisticSaved = voluntaryBase * 0.75;
  const totalSavedRaw = Math.min(
    maxRealisticSaved,
    combinedDriverSaved + voluntaryDirectSaved
  );

  const retainedEmployees = Math.round(totalSavedRaw);
  const simulatedExits = Math.max(involuntaryBase, baselineExits - retainedEmployees);
  const simulatedRate = (simulatedExits / totalEmployees) * 100;

  return {
    ...scenario,
    baselineExits,
    baselineRate,
    simulatedExits,
    simulatedRate,
    exitDifference: simulatedExits - baselineExits,
    rateDifference: simulatedRate - baselineRate,
    retainedEmployees: baselineExits - simulatedExits,
  };
}

export function RetentionSimulator({
  analytics,
  filteredRecords,
  meta,
}: RetentionSimulatorProps) {
  const [scenarios, setScenarios] = useState<ScenarioAssumptions[]>(DEFAULT_SCENARIOS);
  const [activeEditId, setActiveEditId] = useState<ScenarioAssumptions['id']>('moderate');

  const evaluated = useMemo(
    () =>
      scenarios.map((s) =>
        evaluateScenario(s, analytics, filteredRecords, meta.ratingScaleMax)
      ),
    [scenarios, analytics, filteredRecords, meta.ratingScaleMax]
  );

  const activeScenario =
    scenarios.find((s) => s.id === activeEditId) ?? scenarios[1];

  function updateActiveScenario(patch: Partial<ScenarioAssumptions>) {
    setScenarios((prev) =>
      prev.map((s) => (s.id === activeEditId ? { ...s, ...patch } : s))
    );
  }

  function handleResetAll() {
    setScenarios(DEFAULT_SCENARIOS);
  }

  const maxChartRate = Math.max(
    25,
    analytics.overallAttritionRate,
    ...evaluated.map((e) => e.simulatedRate)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-blue-600 dark:text-cyan-300" />
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Scenario Comparison Studio
            </h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Create, edit, and compare Conservative, Moderate, and Ambitious hypothetical retention scenarios side by side.
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetAll}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-cyan-300 bg-blue-50 dark:bg-cyan-500/15 hover:bg-blue-100 dark:hover:bg-cyan-500/25 border border-blue-200 dark:border-cyan-400/25 rounded-xl transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Scenarios</span>
        </button>
      </div>

      {/* Prominent Scenario Model Disclaimer */}
      <div className="rounded-2xl border border-blue-200 dark:border-cyan-500/30 bg-blue-50/80 dark:bg-[#0A1D3B]/80 glass-panel p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          <strong>Illustrative Simulations — Not Predictions:</strong> All three scenarios apply transparent, user-defined planning weights to your active baseline cohort ({analytics.totalEmployees.toLocaleString()} employees, {analytics.totalExits.toLocaleString()} exits). Results are illustrative planning estimates—not predictive AI forecasts or guaranteed outcomes—and do not imply causal proof.
        </p>
      </div>

      {/* Three Scenario Comparison Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 perspective-1000">
        {evaluated.map((item, idx) => {
          const isEditing = item.id === activeEditId;
          return (
            <TiltCard3D
              key={item.id}
              glowColor={idx === 0 ? 'blue' : idx === 1 ? 'cyan' : 'violet'}
              className={`rounded-2xl border glass-panel p-5 shadow-sm transition-colors ${
                isEditing
                  ? 'border-blue-500 dark:border-cyan-400 bg-white dark:bg-[#0F2142]/85'
                  : 'border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75'
              }`}
            >
              <div className="flex flex-col justify-between h-full space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {item.name} Scenario
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveEditId(item.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                        isEditing
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/20'
                      }`}
                    >
                      {isEditing ? 'Editing Below' : 'Edit Assumptions'}
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] p-3">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Simulated Rate
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-blue-600 dark:text-cyan-300 font-mono-tabular">
                        {item.simulatedRate.toFixed(1)}%
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                        vs {item.baselineRate.toFixed(1)}% base
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-50 dark:bg-white/[0.04] p-3">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Retained Staff
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-emerald-600 dark:text-cyan-300 font-mono-tabular">
                        +{item.retainedEmployees}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                        {item.exitDifference} exits ({item.rateDifference.toFixed(1)} pp)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Visible Assumptions Summary */}
                <div className="pt-3 border-t border-slate-100 dark:border-white/10 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between">
                    <span>Overtime reduction:</span>
                    <strong className="font-mono-tabular">{item.overtimeReductionPct}%</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Satisfaction boost:</span>
                    <strong className="font-mono-tabular">+{item.satisfactionBoost.toFixed(1)} pts</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Manager rating boost:</span>
                    <strong className="font-mono-tabular">+{item.managerRatingBoost.toFixed(1)} pts</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Voluntary exit reduction:</span>
                    <strong className="font-mono-tabular">{item.voluntaryReductionPct}%</strong>
                  </div>
                </div>
              </div>
            </TiltCard3D>
          );
        })}
      </div>

      {/* Bottom Split: Editable Sliders for Active Scenario + Scenario Comparison Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Edit {activeScenario.name} Assumptions
            </h3>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06]">
              {scenarios.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveEditId(s.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                    s.id === activeEditId
                      ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          <SliderField
            id="sim-overtime"
            label="Reduction in Overtime Exposure"
            valueDisplay={`${activeScenario.overtimeReductionPct}%`}
            min={0}
            max={75}
            step={5}
            value={activeScenario.overtimeReductionPct}
            onChange={(v) => updateActiveScenario({ overtimeReductionPct: v })}
          />
          <SliderField
            id="sim-satisfaction"
            label="Improvement in Job Satisfaction"
            valueDisplay={`+${activeScenario.satisfactionBoost.toFixed(1)} pts`}
            min={0}
            max={1.5}
            step={0.1}
            value={activeScenario.satisfactionBoost}
            onChange={(v) => updateActiveScenario({ satisfactionBoost: v })}
          />
          <SliderField
            id="sim-manager"
            label="Improvement in Manager Ratings"
            valueDisplay={`+${activeScenario.managerRatingBoost.toFixed(1)} pts`}
            min={0}
            max={1.5}
            step={0.1}
            value={activeScenario.managerRatingBoost}
            onChange={(v) => updateActiveScenario({ managerRatingBoost: v })}
          />
          <SliderField
            id="sim-voluntary"
            label="Voluntary Exit Reduction Target"
            valueDisplay={`${activeScenario.voluntaryReductionPct}%`}
            min={0}
            max={40}
            step={5}
            value={activeScenario.voluntaryReductionPct}
            onChange={(v) => updateActiveScenario({ voluntaryReductionPct: v })}
          />
        </div>

        {/* Scenario Comparison Bar Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Scenario Comparison Chart (Baseline vs. Scenarios)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comparing illustrative attrition rates and projected exit reductions
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <Info className="w-3.5 h-3.5" /> Capped at 75% of voluntary exits
            </span>
          </div>

          <div className="space-y-4 my-auto">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  Actual Baseline
                </span>
                <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                  {analytics.overallAttritionRate.toFixed(1)}% ({analytics.totalExits} exits)
                </span>
              </div>
              <div className="w-full h-3.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-slate-400 dark:bg-slate-500 rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(
                      4,
                      (analytics.overallAttritionRate / maxChartRate) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>

            {evaluated.map((s, idx) => {
              const grad =
                idx === 0
                  ? 'from-blue-500 to-sky-400'
                  : idx === 1
                    ? 'from-cyan-400 to-blue-500'
                    : 'from-violet-500 to-cyan-400';
              return (
                <div key={s.id}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-slate-800 dark:text-white">
                      {s.name} Scenario
                    </span>
                    <span className="font-mono-tabular font-semibold text-blue-600 dark:text-cyan-300">
                      {s.simulatedRate.toFixed(1)}% ({s.simulatedExits} exits · {s.retainedEmployees} retained)
                    </span>
                  </div>
                  <div className="w-full h-3.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r ${grad} rounded-full transition-all duration-300`}
                      style={{
                        width: `${Math.max(4, (s.simulatedRate / maxChartRate) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function SliderField({
  id,
  label,
  valueDisplay,
  min,
  max,
  step,
  value,
  onChange,
}: {
  id: string;
  label: string;
  valueDisplay: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-slate-800 dark:text-slate-200">
          {label}
        </label>
        <span className="text-xs font-bold text-blue-600 dark:text-cyan-300 font-mono-tabular">
          {valueDisplay}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-blue-600 dark:accent-cyan-400 cursor-pointer"
      />
    </div>
  );
}
