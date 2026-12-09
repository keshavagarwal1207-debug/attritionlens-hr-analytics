import { useState, type FormEvent } from 'react';
import { ArrowUpRight, Calculator, MessageSquareText, Send, ShieldCheck } from 'lucide-react';
import type { AnalyticsSummary, DatasetMeta, EmployeeRecord, FilterState } from '../types/hr';
import type { NavSectionId } from './HomeHero';

interface InsightExplorerProps {
  analytics: AnalyticsSummary;
  filteredRecords: EmployeeRecord[];
  meta: DatasetMeta;
  filters: FilterState;
  onNavigate: (id: NavSectionId) => void;
}

interface CopilotReply {
  id: string;
  question: string;
  headline: string;
  answer: string;
  calculation: string;
  chartRefLabel: string;
  chartTarget: NavSectionId;
  filterScope: string;
}

const SUGGESTED_QUESTIONS = [
  'Which department has the highest attrition?',
  'What percentage of exits are voluntary?',
  'How many high performers have left?',
  'Which location has the highest attrition?',
  'What is the average tenure of leavers?',
  'How does overtime relate to attrition?',
];

export function InsightExplorer({
  analytics,
  filteredRecords,
  meta,
  filters,
  onNavigate,
}: InsightExplorerProps) {
  const [input, setInput] = useState('');
  const [askedQuestions, setAskedQuestions] = useState<string[]>([
    SUGGESTED_QUESTIONS[0],
  ]);

  const filterScope = `Dept: ${filters.department} · Level: ${filters.jobLevel} · Location: ${filters.location}`;

  // Always compute replies live from the active filtered dataset so changing filters updates every answer!
  const replies: CopilotReply[] = askedQuestions.map((q, idx) => ({
    id: `${idx}-${q}`,
    ...evaluateCopilotQuery(q, analytics, filteredRecords, meta, filterScope),
  }));

  function submitQuestion(qText: string) {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setAskedQuestions((prev) => [...prev.slice(-5), trimmed]);
    setInput('');
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    submitQuestion(input);
  }

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 sm:p-6 shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MessageSquareText className="w-5 h-5 text-blue-600 dark:text-cyan-300 shrink-0" />
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              HR Intelligence Copilot
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Deterministic local query desk — computes answers directly from active filtered records with full calculation transparency
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular text-slate-500 dark:text-cyan-300 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Local JS Calculation · No External AI</span>
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
          Suggested Analytical Questions
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => submitQuestion(q)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-200 hover:bg-blue-600 hover:text-white dark:hover:bg-cyan-500/25 dark:hover:text-cyan-200 transition-colors cursor-pointer text-left"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
        {replies.map((item) => (
          <div
            key={item.id}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-[#071124]/85 p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-blue-700 dark:text-cyan-300">
                Q: {item.question}
              </p>
              <span className="text-xs font-bold font-mono-tabular text-slate-900 dark:text-white">
                {item.headline}
              </span>
            </div>

            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {item.answer}
            </p>

            <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
              <div className="flex items-start gap-1.5 text-slate-600 dark:text-slate-300">
                <Calculator className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5" />
                <span className="font-mono-tabular">
                  <strong>Calculation:</strong> {item.calculation} ({item.filterScope})
                </span>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(item.chartTarget)}
                className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-cyan-300 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>View {item.chartRefLabel}</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Custom Question Form */}
      <form onSubmit={handleFormSubmit} className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ask a dataset question (e.g., "Sales attrition", "Remote vs Hybrid", "Promotion gap")'
          className="flex-1 h-10 px-4 text-xs sm:text-sm bg-slate-50 dark:bg-[#071124] border border-slate-300 dark:border-white/15 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-cyan-400"
        />
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-4 h-10 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Ask Copilot</span>
        </button>
      </form>
    </div>
  );
}

function evaluateCopilotQuery(
  question: string,
  analytics: AnalyticsSummary,
  records: EmployeeRecord[],
  meta: DatasetMeta,
  filterScope: string
): Omit<CopilotReply, 'id'> {
  const q = question.toLowerCase().trim();

  if (records.length === 0) {
    return {
      question,
      headline: '0 Records',
      answer:
        'No records match the current filter selection. Reset or broaden filters to query dataset metrics.',
      calculation: 'COUNT(filtered records) = 0',
      chartRefLabel: 'Command Centre',
      chartTarget: 'overview',
      filterScope,
    };
  }

  if (/\b(age|gender|sex|male|female|woman|man|name|email|phone|ssn|address)\b/.test(q)) {
    return {
      question,
      headline: 'Ethical / PII Guard',
      answer:
        'Personal identifiers, age, and gender are excluded from HR Copilot recommendations and calculations to uphold employee privacy and prevent demographic bias.',
      calculation: 'Restricted column policy enforced',
      chartRefLabel: 'Audit Explorer',
      chartTarget: 'audit',
      filterScope,
    };
  }

  const matchedDept = analytics.departmentStats.find((d) =>
    q.includes(d.department.toLowerCase())
  );
  if (matchedDept) {
    return {
      question,
      headline: `${matchedDept.attritionRate.toFixed(1)}% Attrition`,
      answer: `${matchedDept.department} recorded ${matchedDept.exits.toLocaleString()} exits out of ${matchedDept.employees.toLocaleString()} employees (${matchedDept.attritionRate.toFixed(
        1
      )}% attrition rate, including ${matchedDept.voluntaryExits} voluntary exits).`,
      calculation: `(${matchedDept.exits} ÷ ${matchedDept.employees}) × 100 = ${matchedDept.attritionRate.toFixed(1)}%`,
      chartRefLabel: 'Department Benchmark Lab',
      chartTarget: 'benchmarks',
      filterScope,
    };
  }

  const matchedLevel = analytics.jobLevelStats.find((l) =>
    q.includes(l.jobLevel.toLowerCase())
  );
  if (matchedLevel) {
    return {
      question,
      headline: `${matchedLevel.attritionRate.toFixed(1)}% Rate`,
      answer: `${matchedLevel.jobLevel} has ${matchedLevel.exits.toLocaleString()} exits out of ${matchedLevel.employees.toLocaleString()} employees (${matchedLevel.attritionRate.toFixed(
        1
      )}% exit rate, ${matchedLevel.shareOfExits.toFixed(1)}% share of total exits).`,
      calculation: `(${matchedLevel.exits} ÷ ${matchedLevel.employees}) × 100 = ${matchedLevel.attritionRate.toFixed(1)}%`,
      chartRefLabel: 'Job Level Visuals',
      chartTarget: 'charts',
      filterScope,
    };
  }

  const matchedLoc = analytics.locationStats.find((l) =>
    q.includes(l.location.toLowerCase())
  );
  if (matchedLoc) {
    return {
      question,
      headline: `${matchedLoc.attritionRate.toFixed(1)}% Attrition`,
      answer: `${matchedLoc.location} has ${matchedLoc.employees.toLocaleString()} employees with ${matchedLoc.exits.toLocaleString()} exits (${matchedLoc.attritionRate.toFixed(
        1
      )}% rate). Top reported reason: ${matchedLoc.topExitReason}.`,
      calculation: `(${matchedLoc.exits} ÷ ${matchedLoc.employees}) × 100 = ${matchedLoc.attritionRate.toFixed(1)}%`,
      chartRefLabel: 'Global Workforce Intelligence',
      chartTarget: 'locations',
      filterScope,
    };
  }

  if (/\b(work mode|remote|hybrid|on-site|onsite)\b/.test(q)) {
    const summary = analytics.cohorts.workModeGroups
      .map((g) => `${g.label}: ${g.attritionRate.toFixed(1)}% (${g.exits}/${g.employees})`)
      .join(' · ');
    return {
      question,
      headline: `${analytics.cohorts.workModeGroups.length} Work Modes`,
      answer: summary || 'Work-mode column is not present in the uploaded file.',
      calculation: 'Exits ÷ Cohort Headcount per Work_Mode',
      chartRefLabel: 'Cohort Intelligence',
      chartTarget: 'cohorts',
      filterScope,
    };
  }

  if (q.includes('department') && (q.includes('highest') || q.includes('most') || q.includes('top'))) {
    const top = analytics.highestAttritionDept;
    return {
      question,
      headline: top ? `${top.department} (${top.attritionRate.toFixed(1)}%)` : 'N/A',
      answer: top
        ? `${top.department} has the highest attrition rate at ${top.attritionRate.toFixed(
            1
          )}% (${top.exits} exits out of ${top.employees} employees), compared with an overall rate of ${analytics.overallAttritionRate.toFixed(
            1
          )}%.`
        : 'Department column is unavailable.',
      calculation: top
        ? `(${top.exits} ÷ ${top.employees}) × 100 = ${top.attritionRate.toFixed(1)}%`
        : 'N/A',
      chartRefLabel: 'Department Benchmark Lab',
      chartTarget: 'benchmarks',
      filterScope,
    };
  }

  if (q.includes('voluntary') || q.includes('involuntary')) {
    return {
      question,
      headline:
        analytics.voluntaryShareOfExits !== null
          ? `${analytics.voluntaryShareOfExits.toFixed(1)}% Voluntary`
          : 'Not Specified',
      answer:
        analytics.voluntaryShareOfExits !== null
          ? `${analytics.voluntaryShareOfExits.toFixed(1)}% of exits are voluntary (${analytics.voluntaryExits} voluntary vs. ${analytics.involuntaryExits} involuntary out of ${analytics.totalExits} total exits).`
          : 'Exit_Type (Voluntary/Involuntary) is not available in the uploaded dataset.',
      calculation:
        analytics.voluntaryShareOfExits !== null
          ? `(${analytics.voluntaryExits} ÷ ${analytics.totalExits}) × 100 = ${analytics.voluntaryShareOfExits.toFixed(1)}%`
          : 'Exit_Type column missing',
      chartRefLabel: 'Workforce Timeline',
      chartTarget: 'timeline',
      filterScope,
    };
  }

  if (q.includes('high performer') || q.includes('top performer') || q.includes('performance')) {
    const d = analytics.drivers;
    return {
      question,
      headline: d.hasPerformanceData ? `${d.highPerformerExits} High-Perf Exits` : 'Unavailable',
      answer: d.hasPerformanceData
        ? `${d.highPerformerExits} high performers (rated ${d.highPerformerThreshold}+/${
            meta.ratingScaleMax
          }) left out of ${d.highPerformerTotal} high performers (${
            d.highPerformerAttritionRate?.toFixed(1) ?? '0.0'
          }% attrition rate), representing ${
            d.highPerformerShareOfExits?.toFixed(1) ?? '0.0'
          }% of all departures.`
        : 'This question cannot be answered because no Performance Rating column was found in the uploaded file.',
      calculation: d.hasPerformanceData
        ? `(${d.highPerformerExits} ÷ ${d.highPerformerTotal}) × 100 = ${d.highPerformerAttritionRate?.toFixed(1)}%`
        : 'Performance_Rating column missing',
      chartRefLabel: 'Department Benchmark Lab',
      chartTarget: 'benchmarks',
      filterScope,
    };
  }

  if (q.includes('location') || q.includes('city') || q.includes('office')) {
    const top = analytics.locationStats[0];
    return {
      question,
      headline: top ? `${top.location} (${top.attritionRate.toFixed(1)}%)` : 'N/A',
      answer: top
        ? `${top.location} has the highest location attrition rate at ${top.attritionRate.toFixed(
            1
          )}% (${top.exits} exits out of ${top.employees} employees).`
        : 'Location column is unavailable in the uploaded dataset.',
      calculation: top
        ? `(${top.exits} ÷ ${top.employees}) × 100 = ${top.attritionRate.toFixed(1)}%`
        : 'Location column missing',
      chartRefLabel: 'Global Workforce Intelligence',
      chartTarget: 'locations',
      filterScope,
    };
  }

  if (q.includes('tenure') || q.includes('long') || q.includes('years')) {
    const val = analytics.avgTenureLeavers;
    const leaversWithTenure = records.filter((r) => r.attrition && r.tenureYears !== null).length;
    return {
      question,
      headline: val !== null ? `${val.toFixed(1)} yrs Avg.` : 'Unavailable',
      answer:
        val !== null
          ? `Leavers had an average tenure of ${val.toFixed(1)} years${
              analytics.drivers.avgTenureStayers !== null
                ? ` compared with ${analytics.drivers.avgTenureStayers.toFixed(1)} years for active employees.`
                : '.'
            }`
          : 'This question cannot be answered because no Tenure column was detected in the uploaded file.',
      calculation:
        val !== null
          ? `SUM(Tenure_Years of Leavers) ÷ ${leaversWithTenure} leavers = ${val.toFixed(1)} yrs`
          : 'Tenure_Years column missing',
      chartRefLabel: 'Cohort Intelligence',
      chartTarget: 'cohorts',
      filterScope,
    };
  }

  if (q.includes('overtime') || q.includes('ot') || q.includes('workload')) {
    const d = analytics.drivers;
    return {
      question,
      headline: d.overtimeYesRate !== null ? `${d.overtimeYesRate.toFixed(1)}% OT Rate` : 'Unavailable',
      answer:
        d.hasOvertimeData && d.overtimeYesRate !== null && d.overtimeNoRate !== null
          ? `Overtime staff exhibit a ${d.overtimeYesRate.toFixed(
              1
            )}% attrition rate (n=${d.overtimeYesCount}) vs. ${d.overtimeNoRate.toFixed(
              1
            )}% for non-overtime staff (n=${d.overtimeNoCount}). This is an observed statistical association, not proven causation.`
          : 'This question cannot be answered because no Overtime column was detected in the uploaded file.',
      calculation:
        d.hasOvertimeData && d.overtimeYesRate !== null
          ? `OT Exits ÷ ${d.overtimeYesCount} vs. Non-OT Exits ÷ ${d.overtimeNoCount}`
          : 'Overtime column missing',
      chartRefLabel: 'Pattern Detector',
      chartTarget: 'patterns',
      filterScope,
    };
  }

  if (q.includes('job level') || q.includes('level')) {
    const top = [...analytics.jobLevelStats].sort((a, b) => b.attritionRate - a.attritionRate)[0];
    return {
      question,
      headline: top ? `${top.jobLevel} (${top.attritionRate.toFixed(1)}%)` : 'N/A',
      answer: top
        ? `${top.jobLevel} has the highest exit rate at ${top.attritionRate.toFixed(
            1
          )}% (${top.exits} exits out of ${top.employees} employees).`
        : 'Job Level column is unavailable.',
      calculation: top ? `(${top.exits} ÷ ${top.employees}) × 100` : 'Job_Level missing',
      chartRefLabel: 'Interactive Visuals',
      chartTarget: 'charts',
      filterScope,
    };
  }

  if (q.includes('promotion')) {
    const d = analytics.drivers;
    return {
      question,
      headline: d.stagnantPromoRate !== null ? `${d.stagnantPromoRate.toFixed(1)}%` : 'Unavailable',
      answer:
        d.hasPromotionData && d.stagnantPromoRate !== null && d.recentPromoRate !== null
          ? `Employees 3+ years since promotion exited at ${d.stagnantPromoRate.toFixed(
              1
            )}% vs. ${d.recentPromoRate.toFixed(1)}% for employees promoted within 1.5 years.`
          : 'Promotion gap data is missing in the current dataset.',
      calculation: 'Attrition(Years_Since_Last_Promotion ≥ 3) vs. (< 1.5)',
      chartRefLabel: 'Cohort Intelligence',
      chartTarget: 'cohorts',
      filterScope,
    };
  }

  if (q.includes('month') || q.includes('timeline') || q.includes('trend')) {
    const peak = [...analytics.monthlyExits].sort((a, b) => b.exits - a.exits)[0];
    return {
      question,
      headline: peak ? `${peak.monthLabel} (${peak.exits} Exits)` : 'Unavailable',
      answer: peak
        ? `Exits peaked in ${peak.monthLabel} with ${peak.exits} separations (${peak.voluntaryExits} voluntary, ${peak.involuntaryExits} involuntary) across the ${analytics.reportingPeriod} period.`
        : 'Monthly exit timestamps are unavailable in the active dataset.',
      calculation: 'MAX(Monthly Exit Counts)',
      chartRefLabel: 'Workforce Timeline',
      chartTarget: 'timeline',
      filterScope,
    };
  }

  if (q.includes('overall') || q.includes('total') || q.includes('attrition') || q.includes('rate')) {
    return {
      question,
      headline: `${analytics.overallAttritionRate.toFixed(1)}% Overall`,
      answer: `Across ${analytics.totalEmployees.toLocaleString()} filtered employees, ${analytics.totalExits.toLocaleString()} exited (${analytics.overallAttritionRate.toFixed(
        1
      )}% attrition rate).`,
      calculation: `(${analytics.totalExits} ÷ ${analytics.totalEmployees}) × 100 = ${analytics.overallAttritionRate.toFixed(1)}%`,
      chartRefLabel: 'Command Centre',
      chartTarget: 'overview',
      filterScope,
    };
  }

  return {
    question,
    headline: 'Outside Dataset Scope',
    answer:
      'This question cannot be answered reliably from the columns present in the active dataset. Try asking about overall attrition, voluntary share, departments, job levels, locations, work modes, high performers, overtime, tenure, promotion gaps, or monthly trends.',
    calculation: 'No matching analytical column or entity found',
    chartRefLabel: 'Audit Explorer',
    chartTarget: 'audit',
    filterScope,
  };
}
