import type { AnalyticsSummary, DatasetMeta, EmployeeRecord, FilterState } from '../types/hr';

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadFilteredCsv(records: EmployeeRecord[], filters: FilterState): void {
  const headers = [
    'Department',
    'Job_Level',
    'Location',
    'Work_Mode',
    'Attrition',
    'Exit_Type',
    'Exit_Reason',
    'Exit_Month',
    'Tenure_Years',
    'Overtime',
    'Job_Satisfaction',
    'Manager_Rating',
    'Monthly_Salary',
    'Years_Since_Last_Promotion',
    'Performance_Rating',
  ];

  const rows = records.map((r) => [
    r.department,
    r.jobLevel,
    r.location,
    r.workMode,
    r.attrition ? 'Yes' : 'No',
    r.exitType,
    r.exitReason,
    r.exitMonthLabel || '',
    r.tenureYears ?? '',
    r.overtime === null ? '' : r.overtime ? 'Yes' : 'No',
    r.jobSatisfaction ?? '',
    r.managerRating ?? '',
    r.monthlySalary ?? '',
    r.yearsSincePromotion ?? '',
    r.performanceRating ?? '',
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const scopeSlug = [filters.department, filters.jobLevel, filters.location]
    .filter((f) => f !== 'All')
    .join('_')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');

  link.href = url;
  link.download = scopeSlug
    ? `AttritionLens_Filtered_${scopeSlug}.csv`
    : 'AttritionLens_Filtered_Dataset.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadBusinessStoryReport(
  analytics: AnalyticsSummary,
  filters: FilterState,
  meta: DatasetMeta
): void {
  const now = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const filterSummary = `Department: ${filters.department} | Job Level: ${filters.jobLevel} | Location: ${filters.location}`;

  const lines: string[] = [
    '========================================================================',
    'ATTRITIONLENS – HR ATTRITION STORY DESK',
    'Executive Business Storytelling & Workforce Attrition Report',
    '========================================================================',
    `Generated: ${now}`,
    `Source Dataset: ${meta.fileName} (${meta.totalRawRows.toLocaleString()} raw rows)`,
    `Active Filters: ${filterSummary}`,
    '',
    '1. EXECUTIVE KPI SNAPSHOT',
    '------------------------------------------------------------------------',
    `Total Employees (Filtered):   ${analytics.totalEmployees.toLocaleString()}`,
    `Total Employee Exits:         ${analytics.totalExits.toLocaleString()}`,
    `Overall Attrition Rate:       ${analytics.overallAttritionRate.toFixed(1)}%`,
    `Avg Tenure of Leavers:        ${
      analytics.avgTenureLeavers !== null
        ? `${analytics.avgTenureLeavers.toFixed(1)} years`
        : 'N/A'
    }`,
    `Voluntary vs Involuntary:     ${analytics.voluntaryExits} Voluntary / ${analytics.involuntaryExits} Involuntary${
      analytics.unspecifiedExitTypes > 0
        ? ` / ${analytics.unspecifiedExitTypes} Unspecified`
        : ''
    }`,
    '',
    '2. BUSINESS STORYTELLING NARRATIVE',
    '------------------------------------------------------------------------',
    'CONTEXT (What is happening?):',
    analytics.story.context,
    '',
    'INSIGHT (Why is it important?):',
    analytics.story.insight,
    '',
    'RECOMMENDED ACTION (What should HR do next?):',
    analytics.story.recommendedActionSummary,
    '',
    '3. KEY BUSINESS QUESTIONS ANSWERED',
    '------------------------------------------------------------------------',
  ];

  analytics.story.questions.forEach((q, idx) => {
    lines.push(`Q${idx + 1}. ${q.question}`);
    lines.push(`    Key Figure: ${q.headlineMetric}`);
    lines.push(`    Finding:    ${q.answer}`);
    lines.push(`    Note:       ${q.evidenceNote}`);
    lines.push('');
  });

  lines.push('4. DEPARTMENT ATTRITION BREAKDOWN');
  lines.push('------------------------------------------------------------------------');
  analytics.departmentStats.forEach((d) => {
    lines.push(
      `- ${d.department.padEnd(20)} | Headcount: ${String(d.employees).padStart(
        4
      )} | Exits: ${String(d.exits).padStart(3)} | Rate: ${d.attritionRate.toFixed(1)}%`
    );
  });

  lines.push('');
  lines.push('5. PRIORITIZED HR ACTION PLAN');
  lines.push('------------------------------------------------------------------------');
  analytics.story.topThreeActions.forEach((a) => {
    lines.push(`${a.priority}: ${a.title}`);
    lines.push(`  Target Area:     ${a.targetArea}`);
    lines.push(`  Evidence:        ${a.rationale}`);
    lines.push(`  Expected Impact: ${a.expectedImpact}`);
    lines.push('');
  });

  lines.push('6. ANALYTICAL GOVERNANCE & ETHICS NOTICE');
  lines.push('------------------------------------------------------------------------');
  lines.push(analytics.story.ethicsAndCausationNotice);
  lines.push('');

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'AttritionLens_Business_Story_Report.txt';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
