import { ArrowDown, ArrowUp, Check, RotateCcw, SlidersHorizontal, X } from 'lucide-react';

export type OverviewWidgetId = 'hero' | 'kpis' | 'charts';
export type DashboardLayoutPreset = 'executive' | 'compact' | 'visuals';

export interface DashboardLayoutConfig {
  preset: DashboardLayoutPreset;
  widgetOrder: OverviewWidgetId[];
  visibleKpis: {
    employees: boolean;
    exits: boolean;
    attritionRate: boolean;
    leaverTenure: boolean;
  };
  visibleCharts: {
    department: boolean;
    jobLevel: boolean;
    monthly: boolean;
    exitReasons: boolean;
  };
  showComparisonPanel: boolean;
}

export const DASHBOARD_LAYOUT_STORAGE_KEY = 'attritionlens-dashboard-layout';

export const DEFAULT_DASHBOARD_LAYOUT: DashboardLayoutConfig = {
  preset: 'executive',
  widgetOrder: ['hero', 'kpis', 'charts'],
  visibleKpis: {
    employees: true,
    exits: true,
    attritionRate: true,
    leaverTenure: true,
  },
  visibleCharts: {
    department: true,
    jobLevel: true,
    monthly: true,
    exitReasons: true,
  },
  showComparisonPanel: true,
};

export function loadSavedDashboardLayout(): DashboardLayoutConfig {
  if (typeof window === 'undefined') return DEFAULT_DASHBOARD_LAYOUT;
  try {
    const raw = window.localStorage.getItem(DASHBOARD_LAYOUT_STORAGE_KEY);
    if (!raw) return DEFAULT_DASHBOARD_LAYOUT;
    const parsed = JSON.parse(raw) as Partial<DashboardLayoutConfig>;
    const validOrder: OverviewWidgetId[] = ['hero', 'kpis', 'charts'];
    const order =
      Array.isArray(parsed.widgetOrder) &&
      validOrder.every((id) => parsed.widgetOrder?.includes(id)) &&
      parsed.widgetOrder.length === validOrder.length
        ? parsed.widgetOrder
        : DEFAULT_DASHBOARD_LAYOUT.widgetOrder;

    return {
      preset:
        parsed.preset === 'compact' || parsed.preset === 'visuals' || parsed.preset === 'executive'
          ? parsed.preset
          : 'executive',
      widgetOrder: order,
      visibleKpis: {
        ...DEFAULT_DASHBOARD_LAYOUT.visibleKpis,
        ...(parsed.visibleKpis ?? {}),
      },
      visibleCharts: {
        ...DEFAULT_DASHBOARD_LAYOUT.visibleCharts,
        ...(parsed.visibleCharts ?? {}),
      },
      showComparisonPanel:
        typeof parsed.showComparisonPanel === 'boolean'
          ? parsed.showComparisonPanel
          : DEFAULT_DASHBOARD_LAYOUT.showComparisonPanel,
    };
  } catch {
    return DEFAULT_DASHBOARD_LAYOUT;
  }
}

const PRESET_CONFIGS: Record<
  DashboardLayoutPreset,
  { label: string; description: string; config: DashboardLayoutConfig }
> = {
  executive: {
    label: 'Executive Standard',
    description: 'Command Centre first, followed by all 4 KPIs and all 4 visuals.',
    config: DEFAULT_DASHBOARD_LAYOUT,
  },
  compact: {
    label: 'Compact Focus',
    description: 'KPIs pinned on top, Command Centre below, focused 2-chart view.',
    config: {
      preset: 'compact',
      widgetOrder: ['kpis', 'hero', 'charts'],
      visibleKpis: {
        employees: true,
        exits: true,
        attritionRate: true,
        leaverTenure: true,
      },
      visibleCharts: {
        department: true,
        jobLevel: true,
        monthly: false,
        exitReasons: false,
      },
      showComparisonPanel: false,
    },
  },
  visuals: {
    label: 'Visuals First',
    description: 'KPIs and all interactive charts prioritized above the narrative hero.',
    config: {
      preset: 'visuals',
      widgetOrder: ['kpis', 'charts', 'hero'],
      visibleKpis: {
        employees: true,
        exits: true,
        attritionRate: true,
        leaverTenure: true,
      },
      visibleCharts: {
        department: true,
        jobLevel: true,
        monthly: true,
        exitReasons: true,
      },
      showComparisonPanel: true,
    },
  },
};

const WIDGET_LABELS: Record<OverviewWidgetId, { title: string; subtitle: string }> = {
  hero: {
    title: 'Executive Command Centre',
    subtitle: 'Health indicator, quick navigation, 3 key findings & management alerts',
  },
  kpis: {
    title: 'Executive KPI Cards',
    subtitle: '4 core headcount, exit, attrition rate & leaver tenure cards',
  },
  charts: {
    title: 'Interactive Attrition Visuals',
    subtitle: 'Department, Job Level, Monthly Exits, Exit Reasons & Comparison',
  },
};

interface DashboardCustomizerProps {
  open: boolean;
  onToggleOpen: () => void;
  config: DashboardLayoutConfig;
  onChange: (next: DashboardLayoutConfig) => void;
  onRestoreDefault: () => void;
  savedNotice: boolean;
}

export function DashboardCustomizer({
  open,
  onToggleOpen,
  config,
  onChange,
  onRestoreDefault,
  savedNotice,
}: DashboardCustomizerProps) {
  function moveWidget(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= config.widgetOrder.length) return;
    const nextOrder = [...config.widgetOrder];
    const temp = nextOrder[index];
    nextOrder[index] = nextOrder[target];
    nextOrder[target] = temp;
    onChange({
      ...config,
      widgetOrder: nextOrder,
    });
  }

  function applyPreset(preset: DashboardLayoutPreset) {
    onChange(PRESET_CONFIGS[preset].config);
  }

  const visibleKpiCount = Object.values(config.visibleKpis).filter(Boolean).length;
  const visibleChartCount = Object.values(config.visibleCharts).filter(Boolean).length;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
      <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-cyan-300 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              Customizable Dashboard Studio
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              Preset: {PRESET_CONFIGS[config.preset].label} · {visibleKpiCount}/4 KPIs · {visibleChartCount}/4 charts visible
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
              <Check className="w-3.5 h-3.5" /> Saved locally
            </span>
          )}
          <button
            type="button"
            onClick={onToggleOpen}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-white/[0.08] hover:bg-slate-200 dark:hover:bg-white/[0.15] text-slate-800 dark:text-white cursor-pointer transition-colors"
          >
            {open ? (
              <>
                <X className="w-3.5 h-3.5" />
                <span>Close Studio</span>
              </>
            ) : (
              <>
                <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-300" />
                <span>Customize Layout</span>
              </>
            )}
          </button>
        </div>
      </div>

      {open && (
        <div className="px-4 sm:px-5 pb-5 pt-3 border-t border-slate-200 dark:border-white/10 space-y-5">
          {/* Layout Presets */}
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
              1. Choose Dashboard Layout Preset
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {(Object.keys(PRESET_CONFIGS) as DashboardLayoutPreset[]).map((presetKey) => {
                const p = PRESET_CONFIGS[presetKey];
                const isSelected = config.preset === presetKey;
                return (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => applyPreset(presetKey)}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 dark:border-cyan-400 bg-blue-50/80 dark:bg-cyan-500/15'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] hover:border-slate-300 dark:hover:border-white/25'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      {p.label}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                      {p.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Reorder Overview Sections */}
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                2. Rearrange Widget Order
              </p>
              <div className="space-y-2">
                {config.widgetOrder.map((widgetId, idx) => (
                  <div
                    key={widgetId}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {idx + 1}. {WIDGET_LABELS[widgetId].title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {WIDGET_LABELS[widgetId].subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveWidget(idx, -1)}
                        disabled={idx === 0}
                        aria-label={`Move ${WIDGET_LABELS[widgetId].title} up`}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveWidget(idx, 1)}
                        disabled={idx === config.widgetOrder.length - 1}
                        aria-label={`Move ${WIDGET_LABELS[widgetId].title} down`}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10 disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* KPI Card Visibility */}
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                3. Show / Hide KPI Cards
              </p>
              <div className="space-y-2">
                {(
                  [
                    { key: 'employees', label: 'Total Employees' },
                    { key: 'exits', label: 'Total Employee Exits' },
                    { key: 'attritionRate', label: 'Overall Attrition Rate' },
                    { key: 'leaverTenure', label: 'Avg. Tenure of Leavers' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.visibleKpis[item.key]}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          visibleKpis: {
                            ...config.visibleKpis,
                            [item.key]: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-blue-600 dark:accent-cyan-400 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Chart Visibility */}
            <div>
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mb-2">
                4. Customize Chart Visibility
              </p>
              <div className="space-y-2">
                {(
                  [
                    { key: 'department', label: 'Department Attrition Chart' },
                    { key: 'jobLevel', label: 'Job Level Breakdown Chart' },
                    { key: 'monthly', label: 'Monthly Exits Chart' },
                    { key: 'exitReasons', label: 'Exit Reasons Chart' },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] cursor-pointer"
                  >
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.visibleCharts[item.key]}
                      onChange={(e) =>
                        onChange({
                          ...config,
                          visibleCharts: {
                            ...config.visibleCharts,
                            [item.key]: e.target.checked,
                          },
                        })
                      }
                      className="w-4 h-4 accent-blue-600 dark:accent-cyan-400 cursor-pointer"
                    />
                  </label>
                ))}
                <label className="flex items-center justify-between gap-2 p-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] cursor-pointer">
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    Side-by-Side Comparison Panel
                  </span>
                  <input
                    type="checkbox"
                    checked={config.showComparisonPanel}
                    onChange={(e) =>
                      onChange({
                        ...config,
                        showComparisonPanel: e.target.checked,
                      })
                    }
                    className="w-4 h-4 accent-blue-600 dark:accent-cyan-400 cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Layout changes are saved in browser storage and never alter dataset records or calculations.
            </p>
            <button
              type="button"
              onClick={onRestoreDefault}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-blue-700 dark:text-cyan-300 bg-blue-50 dark:bg-cyan-500/15 hover:bg-blue-100 dark:hover:bg-cyan-500/25 border border-blue-200 dark:border-cyan-400/25 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Default Layout</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
