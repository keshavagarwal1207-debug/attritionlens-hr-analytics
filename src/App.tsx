import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  BarChart3,
  Globe2,
  CalendarClock,
  Layers,
  Award,
  Radar,
  Calculator,
  BookOpenText,
  FileCheck2,
  Database,
  Upload,
  Download,
  RotateCcw,
  Menu,
  X,
  AlertCircle,
  Sun,
  Moon,
  ChevronLeft,
  ChevronRight,
  Play,
  Bell,
  Presentation,
} from 'lucide-react';
import { buildSampleDataset } from './data/sampleDataset';
import { parseHrDatasetFile } from './utils/datasetParser';
import { computeAnalytics } from './utils/analyticsEngine';
import { downloadBusinessStoryReport, downloadFilteredCsv } from './utils/exporters';
import type {
  AppNotification,
  DatasetMeta,
  EmployeeRecord,
  FilterState,
} from './types/hr';
import { LoadingSplash } from './components/LoadingSplash';
import { HomeHero, type NavSectionId } from './components/HomeHero';
import { KpiGrid } from './components/KpiGrid';
import { AttritionCharts } from './components/AttritionCharts';
import { GlobalWorkforceIntelligence } from './components/GlobalWorkforceIntelligence';
import { WorkforceTimeline } from './components/WorkforceTimeline';
import { CohortIntelligence } from './components/CohortIntelligence';
import { DepartmentBenchmarkLab } from './components/DepartmentBenchmarkLab';
import { PatternDetector } from './components/PatternDetector';
import { RetentionSimulator } from './components/RetentionSimulator';
import { InsightExplorer } from './components/InsightExplorer';
import { DriverAnalysis } from './components/DriverAnalysis';
import { BusinessStoryDesk } from './components/BusinessStoryDesk';
import { AuditCalculationExplorer } from './components/AuditCalculationExplorer';
import { DatasetPanel } from './components/DatasetPanel';
import {
  DashboardCustomizer,
  DASHBOARD_LAYOUT_STORAGE_KEY,
  DEFAULT_DASHBOARD_LAYOUT,
  loadSavedDashboardLayout,
  type DashboardLayoutConfig,
} from './components/DashboardCustomizer';
import { ExecutiveStoryMode } from './components/ExecutiveStoryMode';
import { NotificationCentre } from './components/NotificationCentre';

interface NavGroup {
  heading: string;
  items: { id: NavSectionId; label: string; icon: typeof LayoutDashboard }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'Intelligence',
    items: [
      { id: 'overview', label: 'Command Centre', icon: LayoutDashboard },
      { id: 'charts', label: 'Interactive Visuals', icon: BarChart3 },
      { id: 'locations', label: 'Global Intelligence', icon: Globe2 },
      { id: 'timeline', label: 'Workforce Timeline', icon: CalendarClock },
    ],
  },
  {
    heading: 'Diagnostics',
    items: [
      { id: 'cohorts', label: 'Cohort Intelligence', icon: Layers },
      { id: 'benchmarks', label: 'Benchmark Lab', icon: Award },
      { id: 'patterns', label: 'Pattern Detector', icon: Radar },
      { id: 'simulator', label: 'Scenario Studio', icon: Calculator },
    ],
  },
  {
    heading: 'Story & Governance',
    items: [
      { id: 'story', label: 'Copilot & Story Desk', icon: BookOpenText },
      { id: 'audit', label: 'Audit & Methodology', icon: FileCheck2 },
      { id: 'dataset', label: 'Dataset & Exports', icon: Database },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function App() {
  const initialSample = useMemo(() => buildSampleDataset(), []);
  const [records, setRecords] = useState<EmployeeRecord[]>(initialSample.records);
  const [meta, setMeta] = useState<DatasetMeta>(initialSample.meta);
  const [filters, setFilters] = useState<FilterState>({
    department: 'All',
    jobLevel: 'All',
    location: 'All',
  });
  const [activePage, setActivePage] = useState<NavSectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Cinematic intro shown on first visit, optional afterwards
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('attritionlens-intro-seen') !== '1';
  });

  // Executive Story Mode presentation modal
  const [storyModeOpen, setStoryModeOpen] = useState(false);

  // Notification & Insight Centre drawer
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [eventNotifications, setEventNotifications] = useState<AppNotification[]>(() => [
    {
      id: 'init-sample',
      category: 'upload',
      severity: 'info',
      title: 'Built-in 1,200-Record Sample Loaded',
      message: 'Ready for immediate analysis. Upload any Excel (.xlsx/.xls) or CSV file anytime.',
      timestamp: initialSample.meta.loadedAt,
    },
  ]);

  // Customizable Dashboard Studio state (persisted in localStorage)
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [layoutConfig, setLayoutConfig] = useState<DashboardLayoutConfig>(() =>
    loadSavedDashboardLayout()
  );
  const [layoutSavedNotice, setLayoutSavedNotice] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.localStorage.getItem('attritionlens-theme');
    return saved ? saved === 'dark' : true;
  });
  const [pointerGlow, setPointerGlow] = useState({ x: 50, y: 20 });
  const [uploadError, setUploadError] = useState<string | null>(null);
  const headerFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('attritionlens-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  function handleUpdateLayout(next: DashboardLayoutConfig) {
    setLayoutConfig(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DASHBOARD_LAYOUT_STORAGE_KEY, JSON.stringify(next));
    }
    setLayoutSavedNotice(true);
    window.setTimeout(() => setLayoutSavedNotice(false), 2000);
  }

  function handleRestoreDefaultLayout() {
    handleUpdateLayout(DEFAULT_DASHBOARD_LAYOUT);
  }

  function pushEventNotification(item: Omit<AppNotification, 'id' | 'timestamp'>) {
    const entry: AppNotification = {
      ...item,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: nowTimeLabel(),
    };
    setEventNotifications((prev) => [entry, ...prev].slice(0, 12));
  }

  const filterOptions = useMemo(() => {
    const depts = Array.from(new Set(records.map((r) => r.department))).sort();
    const levels = Array.from(new Set(records.map((r) => r.jobLevel)));
    const locs = Array.from(new Set(records.map((r) => r.location))).sort();
    return { depts, levels, locs };
  }, [records]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filters.department !== 'All' && r.department !== filters.department) return false;
      if (filters.jobLevel !== 'All' && r.jobLevel !== filters.jobLevel) return false;
      if (filters.location !== 'All' && r.location !== filters.location) return false;
      return true;
    });
  }, [records, filters]);

  const analytics = useMemo(
    () => computeAnalytics(filteredRecords, meta, filters),
    [filteredRecords, meta, filters]
  );

  // Merge user-triggered upload/export events with live validation warnings and top pattern findings
  const liveNotifications = useMemo<AppNotification[]>(() => {
    const derived: AppNotification[] = [];

    analytics.validationIssues.forEach((issue, idx) => {
      derived.push({
        id: `validation-${idx}`,
        category: 'validation',
        severity: 'warning',
        title: 'Dataset Validation Notice',
        message: issue,
        timestamp: analytics.calculatedAt,
      });
    });

    analytics.patterns.slice(0, 3).forEach((pattern) => {
      derived.push({
        id: `pattern-${pattern.id}`,
        category: 'finding',
        severity:
          pattern.category === 'Department Concentration' ||
          pattern.category === 'Monthly Anomaly'
            ? 'warning'
            : 'info',
        title: pattern.title,
        message: `${pattern.supportingData} (${pattern.sampleSize}).`,
        timestamp: analytics.calculatedAt,
      });
    });

    return [...eventNotifications, ...derived];
  }, [eventNotifications, analytics.validationIssues, analytics.patterns, analytics.calculatedAt]);

  const hasActiveFilters =
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All';

  async function handleFileUpload(file: File) {
    setUploadError(null);
    try {
      const parsed = await parseHrDatasetFile(file);
      setRecords(parsed.records);
      setMeta(parsed.meta);
      setFilters({ department: 'All', jobLevel: 'All', location: 'All' });
      pushEventNotification({
        category: 'upload',
        severity: 'success',
        title: `Dataset Loaded: ${parsed.meta.fileName}`,
        message: `${parsed.records.length.toLocaleString()} records parsed across ${parsed.meta.detectedColumns.length} columns.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read uploaded file.';
      setUploadError(msg);
      pushEventNotification({
        category: 'validation',
        severity: 'warning',
        title: 'File Upload Rejected',
        message: msg,
      });
      throw err;
    }
  }

  function handleResetToSample() {
    setUploadError(null);
    setRecords(initialSample.records);
    setMeta(initialSample.meta);
    setFilters({ department: 'All', jobLevel: 'All', location: 'All' });
    pushEventNotification({
      category: 'upload',
      severity: 'info',
      title: 'Restored Built-in Sample Dataset',
      message: 'Active workspace reverted to the 1,200-record sample HR dataset.',
    });
  }

  function handleResetFilters() {
    setFilters({ department: 'All', jobLevel: 'All', location: 'All' });
  }

  function handleExportCsv() {
    downloadFilteredCsv(filteredRecords, filters);
    pushEventNotification({
      category: 'export',
      severity: 'success',
      title: 'Filtered CSV Exported',
      message: `Downloaded ${filteredRecords.length.toLocaleString()} filtered employee records as CSV.`,
    });
  }

  function handleExportStoryReport() {
    downloadBusinessStoryReport(analytics, filters, meta);
    pushEventNotification({
      category: 'export',
      severity: 'success',
      title: 'Business Story Report Exported',
      message: `Generated executive narrative report for ${analytics.totalEmployees.toLocaleString()} employees.`,
    });
  }

  function navigateToPage(id: NavSectionId) {
    setActivePage(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleEnterDashboard() {
    window.localStorage.setItem('attritionlens-intro-seen', '1');
    setShowIntro(false);
  }

  const activeNavLabel =
    ALL_NAV_ITEMS.find((i) => i.id === activePage)?.label ?? 'Command Centre';

  return (
    <div
      onMouseMove={(e) => {
        if (
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          return;
        }
        const x = (e.clientX / window.innerWidth) * 100;
        const y = (e.clientY / window.innerHeight) * 100;
        setPointerGlow({ x, y });
      }}
      className="relative min-h-screen bg-[#F4F7FB] dark:bg-[#050B18] text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row transition-colors duration-200 overflow-x-hidden"
    >
      <LoadingSplash visible={showIntro} onEnter={handleEnterDashboard} />

      <ExecutiveStoryMode
        open={storyModeOpen}
        onClose={() => setStoryModeOpen(false)}
        analytics={analytics}
        meta={meta}
        filters={filters}
      />

      <NotificationCentre
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={liveNotifications}
      />

      {/* Ambient Mouse-Follow Parallax Gradient Backdrop */}
      <div
        className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${
          storyModeOpen ? 'print:hidden' : ''
        }`}
        aria-hidden="true"
      >
        <div
          className="absolute inset-0 opacity-0 dark:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(640px circle at ${pointerGlow.x}% ${pointerGlow.y}%, rgba(34, 211, 238, 0.08), rgba(59, 130, 246, 0.06) 35%, rgba(139, 92, 246, 0.04) 60%, transparent 80%)`,
          }}
        />
        <div className="hidden dark:block absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-blue-600/12 blur-3xl animate-ambient-drift" />
        <div className="hidden dark:block absolute bottom-0 right-1/6 w-[460px] h-[460px] rounded-full bg-violet-600/10 blur-3xl animate-ambient-drift" />
      </div>

      {/* Desktop Glassmorphic Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 z-30 border-r border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#081226]/90 glass-panel transition-all duration-200 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        } ${storyModeOpen ? 'print:hidden' : ''}`}
      >
        <div className="px-4 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 flex items-center justify-center text-white font-extrabold text-sm shrink-0 shadow-md shadow-blue-600/25">
              AL
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-base font-extrabold tracking-tight font-display text-slate-900 dark:text-white truncate">
                  AttritionLens
                </p>
                <p className="text-[11px] text-blue-600 dark:text-cyan-300 truncate">
                  HR Intelligence 3.0
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav
          className="flex-1 overflow-y-auto px-3 py-4 space-y-4"
          aria-label="Dashboard navigation"
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.heading} className="space-y-1">
              {!sidebarCollapsed && (
                <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {group.heading}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToPage(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`w-full flex items-center ${
                      sidebarCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
                    } py-2 rounded-xl text-[13px] font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-600/25'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3.5 border-t border-slate-200 dark:border-white/10 space-y-2 text-xs shrink-0">
          {!sidebarCollapsed && (
            <div className="px-1 text-slate-500 dark:text-slate-400">
              <p
                className="text-slate-800 dark:text-slate-200 font-medium truncate"
                title={meta.fileName}
              >
                {meta.sourceType === 'built-in' ? 'Built-in 1,200 Sample' : meta.fileName}
              </p>
              <p className="font-mono-tabular mt-0.5">
                {records.length.toLocaleString()} records · {meta.loadedAt}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => headerFileInputRef.current?.click()}
            title="Upload Excel / CSV"
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.07] hover:bg-slate-200 dark:hover:bg-white/[0.12] text-slate-800 dark:text-white font-medium transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 shrink-0 text-blue-600 dark:text-cyan-300" />
            {!sidebarCollapsed && <span>Upload Excel / CSV</span>}
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="flex-1 inline-flex items-center justify-center gap-2 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 font-medium transition-colors cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                  {!sidebarCollapsed && <span>Light</span>}
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                  {!sidebarCollapsed && <span>Dark</span>}
                </>
              )}
            </button>

            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setShowIntro(true)}
                title="Replay opening experience"
                className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                aria-label="Replay cinematic intro"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <header
        className={`lg:hidden sticky top-0 z-30 bg-white/90 dark:bg-[#081226]/90 glass-panel px-4 py-3 flex items-center justify-between border-b border-slate-200 dark:border-white/10 ${
          storyModeOpen ? 'print:hidden' : ''
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 flex items-center justify-center text-white font-bold text-xs">
            AL
          </div>
          <span className="text-base font-extrabold tracking-tight font-display text-slate-900 dark:text-white whitespace-nowrap">
            AttritionLens
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setNotificationsOpen(true)}
            className="relative p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Open Notification and Insight Centre"
          >
            <Bell className="w-4 h-4" />
            {liveNotifications.length > 0 && (
              <span className="absolute top-1 right-1 text-[9px] font-mono-tabular font-bold text-blue-600 dark:text-cyan-300">
                {liveNotifications.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setIsDark((prev) => !prev)}
            className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-blue-600" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className={`lg:hidden relative z-20 bg-white dark:bg-[#081226] px-4 py-3 border-b border-slate-200 dark:border-white/10 space-y-3 ${
            storyModeOpen ? 'print:hidden' : ''
          }`}
        >
          {NAV_GROUPS.map((group) => (
            <div key={group.heading} className="space-y-1">
              <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.heading}
              </p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateToPage(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* Main Content Wrapper */}
      <div
        className={`relative z-10 flex-1 min-w-0 transition-all duration-200 ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
        } ${storyModeOpen ? 'print:hidden' : ''}`}
      >
        {/* Top Enterprise Action Header */}
        <div className="border-b border-slate-200 dark:border-white/10 bg-white/75 dark:bg-[#081226]/70 glass-panel px-4 sm:px-8 py-4">
          <div className="max-w-7xl mx-auto flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                ATTRITIONLENS · The Intelligent HR Attrition Story Desk
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeNavLabel} · Client-side workforce intelligence
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                ref={headerFileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    await handleFileUpload(file);
                  } catch {
                    // error state & notification handled inside handleFileUpload
                  } finally {
                    e.target.value = '';
                  }
                }}
              />

              <button
                type="button"
                onClick={() => setStoryModeOpen(true)}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-violet-700 dark:text-violet-200 bg-violet-50 dark:bg-violet-500/15 hover:bg-violet-100 dark:hover:bg-violet-500/25 border border-violet-200 dark:border-violet-400/25 rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 disabled:opacity-45 cursor-pointer"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>Story Mode</span>
              </button>

              <button
                type="button"
                onClick={() => setNotificationsOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-white/[0.06] hover:bg-slate-50 dark:hover:bg-white/[0.12] border border-slate-300 dark:border-white/15 rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Open Notification and Insight Centre"
              >
                <Bell className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-300" />
                <span>Insights</span>
                <span className="font-mono-tabular text-[11px] text-blue-600 dark:text-cyan-300">
                  ({liveNotifications.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => headerFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-white bg-slate-100 dark:bg-white/[0.07] hover:bg-slate-200 dark:hover:bg-white/[0.14] border border-slate-200 dark:border-white/15 rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-300" />
                <span>Upload Excel / CSV</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-white/[0.05] hover:bg-slate-50 dark:hover:bg-white/[0.1] border border-slate-300 dark:border-white/15 rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>

              <button
                type="button"
                onClick={handleExportStoryReport}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 rounded-xl shadow-md shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Story Report</span>
              </button>
            </div>
          </div>

          {uploadError && (
            <div className="max-w-7xl mx-auto mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/30 flex items-center gap-2 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>

        {/* Main Workspace */}
        <main className="max-w-7xl mx-auto px-4 sm:px-8 py-6 space-y-6">
          {/* Persistent Interactive Filter Toolbar */}
          <section
            aria-label="Workforce filters"
            className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-4 sm:p-5 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 flex-1">
                <div>
                  <label
                    htmlFor="filter-department"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Department
                  </label>
                  <select
                    id="filter-department"
                    value={filters.department}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, department: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-cyan-400"
                  >
                    <option value="All">All Departments</option>
                    {filterOptions.depts.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="filter-job-level"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Job Level
                  </label>
                  <select
                    id="filter-job-level"
                    value={filters.jobLevel}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, jobLevel: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-cyan-400"
                  >
                    <option value="All">All Job Levels</option>
                    {filterOptions.levels.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="filter-location"
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Location
                  </label>
                  <select
                    id="filter-location"
                    value={filters.location}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, location: e.target.value }))
                    }
                    className="w-full h-10 px-3 text-sm bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-cyan-400"
                  >
                    <option value="All">All Locations</option>
                    {filterOptions.locs.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {filteredRecords.length.toLocaleString()}
                  </span>{' '}
                  of {records.length.toLocaleString()} records
                  <span aria-hidden="true"> · </span>
                  <span>
                    {meta.sourceType === 'built-in' ? 'Sample Data' : 'Uploaded File'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  disabled={!hasActiveFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-cyan-300 bg-blue-50 dark:bg-cyan-500/15 hover:bg-blue-100 dark:hover:bg-cyan-500/25 border border-blue-200 dark:border-cyan-400/25 disabled:opacity-45 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Filters</span>
                </button>
              </div>
            </div>
          </section>

          {/* Animated Multi-Page Content View */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-8"
            >
              {activePage === 'overview' && (
                <>
                  <DashboardCustomizer
                    open={customizerOpen}
                    onToggleOpen={() => setCustomizerOpen((o) => !o)}
                    config={layoutConfig}
                    onChange={handleUpdateLayout}
                    onRestoreDefault={handleRestoreDefaultLayout}
                    savedNotice={layoutSavedNotice}
                  />

                  {layoutConfig.widgetOrder.map((widgetId) => {
                    if (widgetId === 'hero') {
                      return (
                        <HomeHero
                          key="hero"
                          analytics={analytics}
                          meta={meta}
                          onNavigate={navigateToPage}
                        />
                      );
                    }
                    if (widgetId === 'kpis') {
                      return (
                        <section key="kpis" className="space-y-3">
                          <div className="flex items-baseline justify-between gap-2">
                            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                              Executive KPI Snapshot
                            </h2>
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              Floating 3D cards · Animated live figures
                            </span>
                          </div>
                          <KpiGrid
                            analytics={analytics}
                            visibleKpis={layoutConfig.visibleKpis}
                          />
                        </section>
                      );
                    }
                    return (
                      <AttritionCharts
                        key="charts"
                        analytics={analytics}
                        allRecords={records}
                        filteredRecords={filteredRecords}
                        meta={meta}
                        selectedDepartment={filters.department}
                        selectedJobLevel={filters.jobLevel}
                        onSelectDepartment={(dept) =>
                          setFilters((prev) => ({ ...prev, department: dept }))
                        }
                        onSelectJobLevel={(level) =>
                          setFilters((prev) => ({ ...prev, jobLevel: level }))
                        }
                        onResetAllFilters={handleResetFilters}
                        visibleCharts={layoutConfig.visibleCharts}
                        showComparisonPanel={layoutConfig.showComparisonPanel}
                      />
                    );
                  })}
                </>
              )}

              {activePage === 'charts' && (
                <>
                  <KpiGrid analytics={analytics} />
                  <AttritionCharts
                    analytics={analytics}
                    allRecords={records}
                    filteredRecords={filteredRecords}
                    meta={meta}
                    selectedDepartment={filters.department}
                    selectedJobLevel={filters.jobLevel}
                    onSelectDepartment={(dept) =>
                      setFilters((prev) => ({ ...prev, department: dept }))
                    }
                    onSelectJobLevel={(level) =>
                      setFilters((prev) => ({ ...prev, jobLevel: level }))
                    }
                    onResetAllFilters={handleResetFilters}
                  />
                </>
              )}

              {activePage === 'locations' && (
                <GlobalWorkforceIntelligence
                  analytics={analytics}
                  selectedLocation={filters.location}
                  onSelectLocation={(loc) =>
                    setFilters((prev) => ({ ...prev, location: loc }))
                  }
                />
              )}

              {activePage === 'timeline' && (
                <WorkforceTimeline analytics={analytics} />
              )}

              {activePage === 'cohorts' && (
                <CohortIntelligence analytics={analytics} />
              )}

              {activePage === 'benchmarks' && (
                <DepartmentBenchmarkLab analytics={analytics} meta={meta} />
              )}

              {activePage === 'patterns' && (
                <PatternDetector analytics={analytics} />
              )}

              {activePage === 'simulator' && (
                <RetentionSimulator
                  analytics={analytics}
                  filteredRecords={filteredRecords}
                  meta={meta}
                />
              )}

              {activePage === 'story' && (
                <>
                  <InsightExplorer
                    analytics={analytics}
                    filteredRecords={filteredRecords}
                    meta={meta}
                    filters={filters}
                    onNavigate={navigateToPage}
                  />
                  <DriverAnalysis analytics={analytics} meta={meta} />
                  <BusinessStoryDesk
                    analytics={analytics}
                    onDownloadReport={handleExportStoryReport}
                    onLaunchStoryMode={() => setStoryModeOpen(true)}
                  />
                </>
              )}

              {activePage === 'audit' && (
                <AuditCalculationExplorer analytics={analytics} meta={meta} />
              )}

              {activePage === 'dataset' && (
                <DatasetPanel
                  meta={meta}
                  analytics={analytics}
                  onUploadFile={handleFileUpload}
                  onResetToSample={handleResetToSample}
                  onDownloadCsv={handleExportCsv}
                  onDownloadReport={handleExportStoryReport}
                />
              )}
            </motion.div>
          </AnimatePresence>

          {/* Clean Corporate Footer */}
          <footer className="pt-4 pb-8 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <p>
              AttritionLens 3.0 – Next-Generation HR Intelligence Experience · Client-Side Workforce Analytics
            </p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setStoryModeOpen(true)}
                className="text-blue-600 dark:text-cyan-300 hover:underline cursor-pointer"
              >
                Executive Story Mode
              </button>
              <button
                type="button"
                onClick={() => setShowIntro(true)}
                className="text-blue-600 dark:text-cyan-300 hover:underline cursor-pointer"
              >
                Replay Intro
              </button>
              <span>Zero API keys required · Ready for Netlify</span>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
