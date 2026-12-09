import type {
  AnalyticsSummary,
  AuditMetricEntry,
  BusinessQuestionAnswer,
  BusinessStoryData,
  CohortAnalysisData,
  CohortGroupStat,
  DatasetMeta,
  DepartmentBenchmarkStat,
  DepartmentStat,
  DetectedPattern,
  DriverComparison,
  EmployeeRecord,
  ExitReasonStat,
  FilterState,
  JobLevelStat,
  LocationStat,
  ManagementAlert,
  MonthlyExitStat,
  RecommendedActionItem,
  WorkforceHealthMetric,
} from '../types/hr';

function avg(nums: number[]): number | null {
  if (!nums.length) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function pct(part: number, total: number): number {
  if (total <= 0) return 0;
  return (part / total) * 100;
}

function fmtPct(val: number | null, digits = 1): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `${val.toFixed(digits)}%`;
}

function fmtNum(val: number | null, digits = 1): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return val.toFixed(digits);
}

function fmtCurrency(val: number | null, unit: string): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `${unit}${Math.round(val).toLocaleString('en-US')}`;
}

const JOB_LEVEL_ORDER = [
  'entry level',
  'junior',
  'associate',
  'mid level',
  'mid-level',
  'intermediate',
  'senior',
  'lead / manager',
  'lead',
  'manager',
  'director',
  'vp',
  'executive',
];

function getJobLevelOrderIndex(level: string): number {
  const lower = level.toLowerCase();
  const idx = JOB_LEVEL_ORDER.findIndex((item) => lower.includes(item));
  return idx === -1 ? 999 : idx;
}

function buildCohortGroup(label: string, subset: EmployeeRecord[]): CohortGroupStat {
  const employees = subset.length;
  const exits = subset.filter((r) => r.attrition).length;
  const voluntaryExits = subset.filter((r) => r.attrition && r.exitType === 'Voluntary').length;
  const attritionRate = pct(exits, employees);
  return {
    label,
    employees,
    exits,
    voluntaryExits,
    attritionRate,
    retentionRate: employees > 0 ? 100 - attritionRate : 0,
    smallSample: employees > 0 && employees < 30,
  };
}

function computeCohorts(records: EmployeeRecord[], scaleMax: number): CohortAnalysisData {
  const tenureBuckets = [
    { label: '< 1 Year', match: (r: EmployeeRecord) => r.tenureYears !== null && r.tenureYears < 1 },
    { label: '1–2 Years', match: (r: EmployeeRecord) => r.tenureYears !== null && r.tenureYears >= 1 && r.tenureYears < 2 },
    { label: '2–5 Years', match: (r: EmployeeRecord) => r.tenureYears !== null && r.tenureYears >= 2 && r.tenureYears < 5 },
    { label: '5–10 Years', match: (r: EmployeeRecord) => r.tenureYears !== null && r.tenureYears >= 5 && r.tenureYears < 10 },
    { label: '10+ Years', match: (r: EmployeeRecord) => r.tenureYears !== null && r.tenureYears >= 10 },
  ];
  const tenureGroups = tenureBuckets
    .map((b) => buildCohortGroup(b.label, records.filter(b.match)))
    .filter((g) => g.employees > 0);

  const levelMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const arr = levelMap.get(r.jobLevel) ?? [];
    arr.push(r);
    levelMap.set(r.jobLevel, arr);
  }
  const jobLevelGroups = Array.from(levelMap.entries())
    .sort((a, b) => getJobLevelOrderIndex(a[0]) - getJobLevelOrderIndex(b[0]))
    .map(([label, subset]) => buildCohortGroup(label, subset));

  const deptMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const arr = deptMap.get(r.department) ?? [];
    arr.push(r);
    deptMap.set(r.department, arr);
  }
  const departmentGroups = Array.from(deptMap.entries())
    .map(([label, subset]) => buildCohortGroup(label, subset))
    .sort((a, b) => b.retentionRate - a.retentionRate);

  const wmMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const arr = wmMap.get(r.workMode) ?? [];
    arr.push(r);
    wmMap.set(r.workMode, arr);
  }
  const workModeGroups = Array.from(wmMap.entries())
    .map(([label, subset]) => buildCohortGroup(label, subset))
    .sort((a, b) => b.employees - a.employees);

  const promoBuckets = [
    { label: '< 1 Year', match: (r: EmployeeRecord) => r.yearsSincePromotion !== null && r.yearsSincePromotion < 1 },
    { label: '1–3 Years', match: (r: EmployeeRecord) => r.yearsSincePromotion !== null && r.yearsSincePromotion >= 1 && r.yearsSincePromotion < 3 },
    { label: '3–5 Years', match: (r: EmployeeRecord) => r.yearsSincePromotion !== null && r.yearsSincePromotion >= 3 && r.yearsSincePromotion < 5 },
    { label: '5+ Years', match: (r: EmployeeRecord) => r.yearsSincePromotion !== null && r.yearsSincePromotion >= 5 },
  ];
  const promotionGapGroups = promoBuckets
    .map((b) => buildCohortGroup(b.label, records.filter(b.match)))
    .filter((g) => g.employees > 0);

  const lowCut = scaleMax >= 5 ? 2.5 : 2.0;
  const highCut = scaleMax >= 5 ? 4.0 : 3.0;
  const satBuckets = [
    { label: `Low (≤ ${lowCut})`, match: (r: EmployeeRecord) => r.jobSatisfaction !== null && r.jobSatisfaction <= lowCut },
    { label: `Moderate (${lowCut}–${highCut})`, match: (r: EmployeeRecord) => r.jobSatisfaction !== null && r.jobSatisfaction > lowCut && r.jobSatisfaction < highCut },
    { label: `High (${highCut}+)`, match: (r: EmployeeRecord) => r.jobSatisfaction !== null && r.jobSatisfaction >= highCut },
  ];
  const satisfactionGroups = satBuckets
    .map((b) => buildCohortGroup(b.label, records.filter(b.match)))
    .filter((g) => g.employees > 0);

  return {
    tenureGroups,
    jobLevelGroups,
    departmentGroups,
    workModeGroups,
    promotionGapGroups,
    satisfactionGroups,
  };
}

function computeWorkforceHealth(
  records: EmployeeRecord[],
  overallAttritionRate: number,
  drivers: DriverComparison,
  scaleMax: number
): WorkforceHealthMetric {
  if (records.length === 0) {
    return {
      score: 0,
      label: 'Critical Watch',
      components: [],
      methodologyNote:
        'Internal composite indicator derived solely from active dataset metrics — not a validated industry benchmark.',
    };
  }

  const retentionRate = Math.max(0, 100 - overallAttritionRate);
  const rawComponents: {
    name: string;
    baseWeight: number;
    rawDisplay: string;
    normalizedScore: number;
  }[] = [
    {
      name: 'Workforce Retention Rate',
      baseWeight: 40,
      rawDisplay: `${retentionRate.toFixed(1)}% retained`,
      normalizedScore: Math.min(100, Math.max(0, retentionRate)),
    },
  ];

  const allSat = records
    .map((r) => r.jobSatisfaction)
    .filter((v): v is number => v !== null);
  const avgSat = avg(allSat);
  if (avgSat !== null) {
    rawComponents.push({
      name: 'Avg. Job Satisfaction',
      baseWeight: 25,
      rawDisplay: `${avgSat.toFixed(2)} / ${scaleMax}`,
      normalizedScore: Math.min(100, Math.max(0, (avgSat / scaleMax) * 100)),
    });
  }

  const allMgr = records
    .map((r) => r.managerRating)
    .filter((v): v is number => v !== null);
  const avgMgr = avg(allMgr);
  if (avgMgr !== null) {
    rawComponents.push({
      name: 'Avg. Manager Effectiveness',
      baseWeight: 20,
      rawDisplay: `${avgMgr.toFixed(2)} / ${scaleMax}`,
      normalizedScore: Math.min(100, Math.max(0, (avgMgr / scaleMax) * 100)),
    });
  }

  if (drivers.hasPerformanceData && drivers.highPerformerAttritionRate !== null) {
    const hpRetention = Math.max(0, 100 - drivers.highPerformerAttritionRate);
    rawComponents.push({
      name: 'High-Performer Retention',
      baseWeight: 15,
      rawDisplay: `${hpRetention.toFixed(1)}% retained`,
      normalizedScore: Math.min(100, Math.max(0, hpRetention)),
    });
  }

  const totalBaseWeight = rawComponents.reduce((acc, c) => acc + c.baseWeight, 0);
  const components = rawComponents.map((c) => ({
    name: c.name,
    weightPct: Math.round((c.baseWeight / totalBaseWeight) * 100),
    rawDisplay: c.rawDisplay,
    normalizedScore: Math.round(c.normalizedScore),
  }));

  const score = Math.round(
    rawComponents.reduce(
      (acc, c) => acc + c.normalizedScore * (c.baseWeight / totalBaseWeight),
      0
    )
  );

  const label: WorkforceHealthMetric['label'] =
    score >= 82
      ? 'Strong'
      : score >= 70
        ? 'Moderate'
        : score >= 58
          ? 'Attention Needed'
          : 'Critical Watch';

  return {
    score,
    label,
    components,
    methodologyNote:
      'Internal composite indicator calculated directly from weighted dataset metrics (Retention Rate, Job Satisfaction, Manager Rating, High-Performer Retention). It is an organizational summary aid, not a validated industry benchmark.',
  };
}

function detectStatisticalPatterns(params: {
  records: EmployeeRecord[];
  overallAttritionRate: number;
  departmentStats: DepartmentStat[];
  monthlyExits: MonthlyExitStat[];
  drivers: DriverComparison;
  scaleMax: number;
}): DetectedPattern[] {
  const {
    records,
    overallAttritionRate,
    departmentStats,
    monthlyExits,
    drivers,
    scaleMax,
  } = params;
  const patterns: DetectedPattern[] = [];

  if (records.length === 0) return patterns;

  // 1. Department with comparatively high attrition
  const highDepts = departmentStats.filter(
    (d) => d.employees >= 10 && d.attritionRate > overallAttritionRate * 1.15
  );
  if (highDepts.length > 0) {
    const top = highDepts[0];
    const diffPp = top.attritionRate - overallAttritionRate;
    patterns.push({
      id: 'pat-dept',
      category: 'Department Concentration',
      title: `Elevated Attrition Concentration in ${top.department}`,
      supportingData: `${top.department} recorded ${top.attritionRate.toFixed(
        1
      )}% attrition (${top.exits}/${top.employees}), which is +${diffPp.toFixed(
        1
      )} percentage points above the ${overallAttritionRate.toFixed(1)}% overall rate.`,
      sampleSize: `n = ${top.employees.toLocaleString()} employees in ${top.department}`,
      calculationMethod:
        '(Department Exits ÷ Department Headcount) × 100 compared against overall cohort attrition rate (>1.15× threshold).',
      confidenceLimitations:
        top.employees < 30
          ? 'Small department sample (n < 30); rate may reflect localized events.'
          : 'Observed department rate does not isolate role mix, compensation bands, or external market demand.',
      recommendedInvestigation: `Conduct structured stay interviews and exit-theme reviews within ${top.department} teams.`,
    });
  }

  // 2. Unusual monthly exit patterns (mean + standard deviation check)
  if (monthlyExits.length >= 3) {
    const counts = monthlyExits.map((m) => m.exits);
    const mean = counts.reduce((a, b) => a + b, 0) / counts.length;
    const variance =
      counts.reduce((acc, c) => acc + Math.pow(c - mean, 2), 0) / counts.length;
    const stdDev = Math.sqrt(variance);
    const peak = [...monthlyExits].sort((a, b) => b.exits - a.exits)[0];
    const zScore = stdDev > 0 ? (peak.exits - mean) / stdDev : 0;

    if (peak.exits > mean && (zScore >= 1.0 || peak.exits >= mean * 1.3)) {
      patterns.push({
        id: 'pat-month',
        category: 'Monthly Anomaly',
        title: `Seasonal or Spike Exit Pattern in ${peak.monthLabel}`,
        supportingData: `${peak.monthLabel} saw ${peak.exits} exits (${peak.voluntaryExits} voluntary, ${peak.involuntaryExits} involuntary) vs. a monthly mean of ${mean.toFixed(
          1
        )} exits (z-score: ${zScore.toFixed(2)}).`,
        sampleSize: `n = ${monthlyExits.length} reporting months (${counts.reduce(
          (a, b) => a + b,
          0
        )} dated exits)`,
        calculationMethod:
          'Monthly exit counts compared against cohort monthly mean and population standard deviation (z = (x − μ) ÷ σ).',
        confidenceLimitations:
          'Single-year monthly patterns may reflect appraisal/bonus cycles rather than structural changes.',
        recommendedInvestigation: `Audit appraisal timelines, bonus payout dates, and hiring/restructuring events around ${peak.monthLabel}.`,
      });
    }
  }

  // 3. High-performer exit concentration
  if (drivers.hasPerformanceData && drivers.highPerformerTotal > 0) {
    const hpRate = drivers.highPerformerAttritionRate ?? 0;
    const stdRate = drivers.standardPerformerAttritionRate ?? 0;
    patterns.push({
      id: 'pat-hp',
      category: 'High-Performer Risk',
      title:
        hpRate >= stdRate
          ? 'High-Performer Attrition Equals or Exceeds Standard Cohort'
          : 'Notable Volume of Regrettable High-Performer Exits',
      supportingData: `${drivers.highPerformerExits} employees rated ${
        drivers.highPerformerThreshold
      }+/${scaleMax} exited (${hpRate.toFixed(1)}% rate; ${fmtPct(
        drivers.highPerformerShareOfExits
      )} of total exits) vs. ${stdRate.toFixed(1)}% among standard performers.`,
      sampleSize: `n = ${drivers.highPerformerTotal.toLocaleString()} high performers`,
      calculationMethod:
        'High-Performer Exits ÷ Total High Performers, and High-Performer Exits ÷ Total Cohort Exits.',
      confidenceLimitations:
        'Performance ratings may vary across managers and calibration cycles.',
      recommendedInvestigation:
        'Review compensation competitiveness, stretch assignments, and recognition for top-rated contributors.',
    });
  }

  // 4. Overtime and attrition association
  if (
    drivers.hasOvertimeData &&
    drivers.overtimeYesRate !== null &&
    drivers.overtimeNoRate !== null
  ) {
    const ratio =
      drivers.overtimeNoRate > 0
        ? drivers.overtimeYesRate / drivers.overtimeNoRate
        : 0;
    patterns.push({
      id: 'pat-ot',
      category: 'Workload Association',
      title: 'Overtime Exposure Associated with Elevated Exit Rate',
      supportingData: `Overtime staff exited at ${drivers.overtimeYesRate.toFixed(
        1
      )}% compared with ${drivers.overtimeNoRate.toFixed(1)}% for non-overtime staff${
        ratio > 0 ? ` (${ratio.toFixed(2)}× relative rate)` : ''
      }.`,
      sampleSize: `n = ${drivers.overtimeYesCount} overtime · ${drivers.overtimeNoCount} non-overtime`,
      calculationMethod:
        'Cohort-stratified exit rate comparison: Attrition(Overtime=Yes) vs. Attrition(Overtime=No).',
      confidenceLimitations:
        'Observational association only — overtime frequently co-occurs with high-stress roles or staffing shortages.',
      recommendedInvestigation:
        'Evaluate staffing coverage, workload distribution, and shift planning in overtime-heavy units.',
    });
  }

  // 5. Low satisfaction and attrition association
  if (
    drivers.hasSatisfactionData &&
    drivers.lowSatisfactionRate !== null &&
    drivers.highSatisfactionRate !== null
  ) {
    patterns.push({
      id: 'pat-sat',
      category: 'Satisfaction Association',
      title: 'Low Job Satisfaction Strongly Co-Occurs with Exits',
      supportingData: `Employees in the low-satisfaction band exited at ${drivers.lowSatisfactionRate.toFixed(
        1
      )}% compared with ${drivers.highSatisfactionRate.toFixed(
        1
      )}% in the high-satisfaction band.`,
      sampleSize: `n = ${records.filter((r) => r.jobSatisfaction !== null).length} rated records`,
      calculationMethod: `Attrition rate compared across Job Satisfaction bands (Low ≤ ${
        scaleMax >= 5 ? '2.5' : '2.0'
      } vs. High ≥ ${scaleMax >= 5 ? '4.0' : '3.0'}).`,
      confidenceLimitations:
        'Survey scores capture point-in-time sentiment and may lag or precede resignation decisions.',
      recommendedInvestigation:
        'Cross-check low satisfaction cohorts with manager feedback and role clarity diagnostics.',
    });
  }

  // 6. Promotion-gap patterns
  if (
    drivers.hasPromotionData &&
    drivers.stagnantPromoRate !== null &&
    drivers.recentPromoRate !== null
  ) {
    patterns.push({
      id: 'pat-promo',
      category: 'Career Progression',
      title: 'Extended Promotion Gaps Associated with Higher Turnover',
      supportingData: `Staff waiting 3+ years without promotion exited at ${drivers.stagnantPromoRate.toFixed(
        1
      )}% compared with ${drivers.recentPromoRate.toFixed(
        1
      )}% for employees promoted within 1.5 years.`,
      sampleSize: `n = ${records.filter((r) => r.yearsSincePromotion !== null).length} promotion-tracked records`,
      calculationMethod:
        'Attrition rate of Years_Since_Last_Promotion ≥ 3.0 vs. < 1.5 years.',
      confidenceLimitations:
        'Senior roles naturally experience longer intervals between promotions; role level must be considered alongside gap duration.',
      recommendedInvestigation:
        'Implement transparent career-path milestones and lateral growth options for tenured staff.',
    });
  }

  return patterns;
}

export function computeAnalytics(
  records: EmployeeRecord[],
  meta: DatasetMeta,
  filters: FilterState
): AnalyticsSummary {
  const calculatedAt = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const totalEmployees = records.length;
  const leavers = records.filter((r) => r.attrition);
  const stayers = records.filter((r) => !r.attrition);
  const totalExits = leavers.length;
  const activeEmployees = stayers.length;
  const overallAttritionRate = pct(totalExits, totalEmployees);

  const leaverTenures = leavers
    .map((r) => r.tenureYears)
    .filter((v): v is number => v !== null);
  const stayerTenures = stayers
    .map((r) => r.tenureYears)
    .filter((v): v is number => v !== null);
  const avgTenureLeavers = avg(leaverTenures);
  const avgTenureStayers = avg(stayerTenures);

  const voluntaryExits = leavers.filter((r) => r.exitType === 'Voluntary').length;
  const involuntaryExits = leavers.filter((r) => r.exitType === 'Involuntary').length;
  const unspecifiedExitTypes = leavers.filter((r) => r.exitType === 'Not Specified').length;
  const knownTypeExits = voluntaryExits + involuntaryExits;
  const voluntaryShareOfExits =
    totalExits > 0 && knownTypeExits > 0 ? pct(voluntaryExits, totalExits) : null;

  const hpThreshold = meta.ratingScaleMax >= 5 ? 4 : 3.5;

  // Department Breakdown & Benchmark Stats
  const deptRecordsMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const arr = deptRecordsMap.get(r.department) ?? [];
    arr.push(r);
    deptRecordsMap.set(r.department, arr);
  }

  const departmentBenchmarks: DepartmentBenchmarkStat[] = Array.from(deptRecordsMap.entries())
    .map(([department, sub]) => {
      const deptLeavers = sub.filter((r) => r.attrition);
      const deptVol = deptLeavers.filter((r) => r.exitType === 'Voluntary').length;
      const deptInvol = deptLeavers.filter((r) => r.exitType === 'Involuntary').length;
      const tenures = deptLeavers
        .map((r) => r.tenureYears)
        .filter((v): v is number => v !== null);
      const sats = sub
        .map((r) => r.jobSatisfaction)
        .filter((v): v is number => v !== null);
      const otKnown = sub.filter((r) => r.overtime !== null);
      const hpAll = sub.filter(
        (r) => r.performanceRating !== null && r.performanceRating >= hpThreshold
      );
      const hpExits = hpAll.filter((r) => r.attrition).length;

      return {
        department,
        employees: sub.length,
        exits: deptLeavers.length,
        voluntaryExits: deptVol,
        involuntaryExits: deptInvol,
        attritionRate: pct(deptLeavers.length, sub.length),
        avgTenureLeavers: avg(tenures),
        avgSatisfaction: avg(sats),
        overtimeRate: otKnown.length
          ? pct(otKnown.filter((r) => r.overtime === true).length, otKnown.length)
          : null,
        highPerformerExits: hpExits,
        highPerformerTotal: hpAll.length,
      };
    })
    .sort((a, b) => b.attritionRate - a.attritionRate || b.exits - a.exits);

  const departmentStats: DepartmentStat[] = departmentBenchmarks.map((d) => ({
    department: d.department,
    employees: d.employees,
    exits: d.exits,
    voluntaryExits: d.voluntaryExits,
    attritionRate: d.attritionRate,
  }));

  const highestAttritionDept = departmentStats[0] ?? null;
  const lowestAttritionDept =
    departmentStats.length > 0 ? departmentStats[departmentStats.length - 1] : null;

  // Location Stats (Module 28: Global Workforce Intelligence)
  const locRecordsMap = new Map<string, EmployeeRecord[]>();
  for (const r of records) {
    const arr = locRecordsMap.get(r.location) ?? [];
    arr.push(r);
    locRecordsMap.set(r.location, arr);
  }
  const locationStats: LocationStat[] = Array.from(locRecordsMap.entries())
    .map(([location, sub]) => {
      const locLeavers = sub.filter((r) => r.attrition);
      const tenures = locLeavers
        .map((r) => r.tenureYears)
        .filter((v): v is number => v !== null);
      const otKnown = sub.filter((r) => r.overtime !== null);
      const hpExits = locLeavers.filter(
        (r) => r.performanceRating !== null && r.performanceRating >= hpThreshold
      ).length;

      const rMap = new Map<string, number>();
      for (const l of locLeavers) {
        const reason = l.exitReason || 'Not Specified';
        rMap.set(reason, (rMap.get(reason) ?? 0) + 1);
      }
      const topReason =
        Array.from(rMap.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'N/A';

      return {
        location,
        employees: sub.length,
        exits: locLeavers.length,
        voluntaryExits: locLeavers.filter((r) => r.exitType === 'Voluntary').length,
        involuntaryExits: locLeavers.filter((r) => r.exitType === 'Involuntary').length,
        attritionRate: pct(locLeavers.length, sub.length),
        avgTenureLeavers: avg(tenures),
        overtimeRate: otKnown.length
          ? pct(otKnown.filter((r) => r.overtime === true).length, otKnown.length)
          : null,
        highPerformerExits: hpExits,
        topExitReason: topReason,
      };
    })
    .sort((a, b) => b.attritionRate - a.attritionRate || b.employees - a.employees);

  // Job Level Breakdown
  const levelMap = new Map<string, { employees: number; exits: number }>();
  for (const r of records) {
    const entry = levelMap.get(r.jobLevel) ?? { employees: 0, exits: 0 };
    entry.employees += 1;
    if (r.attrition) entry.exits += 1;
    levelMap.set(r.jobLevel, entry);
  }
  const jobLevelStats: JobLevelStat[] = Array.from(levelMap.entries())
    .map(([jobLevel, l]) => ({
      jobLevel,
      employees: l.employees,
      exits: l.exits,
      shareOfExits: pct(l.exits, totalExits),
      attritionRate: pct(l.exits, l.employees),
    }))
    .sort(
      (a, b) =>
        getJobLevelOrderIndex(a.jobLevel) - getJobLevelOrderIndex(b.jobLevel) ||
        b.exits - a.exits
    );

  // Monthly Exits + Reasons over time (Module 35: Workforce Timeline)
  const monthMap = new Map<
    string,
    {
      monthLabel: string;
      sortKey: number;
      exits: number;
      voluntaryExits: number;
      involuntaryExits: number;
      reasonsMap: Map<string, number>;
    }
  >();
  for (const r of leavers) {
    if (!r.exitMonth) continue;
    const entry = monthMap.get(r.exitMonth) ?? {
      monthLabel: r.exitMonthLabel || r.exitMonth,
      sortKey: r.exitMonthSortKey,
      exits: 0,
      voluntaryExits: 0,
      involuntaryExits: 0,
      reasonsMap: new Map<string, number>(),
    };
    entry.exits += 1;
    if (r.exitType === 'Voluntary') entry.voluntaryExits += 1;
    if (r.exitType === 'Involuntary') entry.involuntaryExits += 1;
    const rName = r.exitReason || 'Not Specified';
    entry.reasonsMap.set(rName, (entry.reasonsMap.get(rName) ?? 0) + 1);
    monthMap.set(r.exitMonth, entry);
  }
  const monthlyExits: MonthlyExitStat[] = Array.from(monthMap.entries())
    .map(([monthKey, m]) => ({
      monthKey,
      monthLabel: m.monthLabel,
      sortKey: m.sortKey,
      exits: m.exits,
      voluntaryExits: m.voluntaryExits,
      involuntaryExits: m.involuntaryExits,
      reasonsBreakdown: Array.from(m.reasonsMap.entries())
        .map(([reason, count]) => ({ reason, count }))
        .sort((a, b) => b.count - a.count),
    }))
    .sort((a, b) => a.sortKey - b.sortKey);

  // Exit Reasons
  const reasonMap = new Map<string, number>();
  for (const r of leavers) {
    const reason = r.exitReason || 'Not Specified';
    reasonMap.set(reason, (reasonMap.get(reason) ?? 0) + 1);
  }
  const exitReasons: ExitReasonStat[] = Array.from(reasonMap.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      shareOfExits: pct(count, totalExits),
    }))
    .sort((a, b) => b.count - a.count);

  // Drivers Analysis
  const overtimeRecords = records.filter((r) => r.overtime !== null);
  const otYes = overtimeRecords.filter((r) => r.overtime === true);
  const otNo = overtimeRecords.filter((r) => r.overtime === false);

  const satThresholdLow = meta.ratingScaleMax >= 5 ? 2.5 : 2.0;
  const satThresholdHigh = meta.ratingScaleMax >= 5 ? 4.0 : 3.0;
  const satRecords = records.filter((r) => r.jobSatisfaction !== null);
  const lowSatRecords = satRecords.filter((r) => (r.jobSatisfaction as number) <= satThresholdLow);
  const highSatRecords = satRecords.filter((r) => (r.jobSatisfaction as number) >= satThresholdHigh);

  const mgrRecords = records.filter((r) => r.managerRating !== null);
  const lowMgrRecords = mgrRecords.filter((r) => (r.managerRating as number) <= satThresholdLow);
  const highMgrRecords = mgrRecords.filter((r) => (r.managerRating as number) >= satThresholdHigh);

  const leaverSalaries = leavers
    .map((r) => r.monthlySalary)
    .filter((v): v is number => v !== null);
  const stayerSalaries = stayers
    .map((r) => r.monthlySalary)
    .filter((v): v is number => v !== null);
  const avgSalaryLeavers = avg(leaverSalaries);
  const avgSalaryStayers = avg(stayerSalaries);
  const salaryGapPct =
    avgSalaryLeavers !== null && avgSalaryStayers !== null && avgSalaryStayers > 0
      ? ((avgSalaryLeavers - avgSalaryStayers) / avgSalaryStayers) * 100
      : null;

  const tenureRecords = records.filter((r) => r.tenureYears !== null);
  const earlyTenureRecords = tenureRecords.filter((r) => (r.tenureYears as number) < 2);
  const longTenureRecords = tenureRecords.filter((r) => (r.tenureYears as number) >= 5);

  const promoRecords = records.filter((r) => r.yearsSincePromotion !== null);
  const leaverPromoGaps = leavers
    .map((r) => r.yearsSincePromotion)
    .filter((v): v is number => v !== null);
  const stayerPromoGaps = stayers
    .map((r) => r.yearsSincePromotion)
    .filter((v): v is number => v !== null);
  const stagnantPromoRecords = promoRecords.filter((r) => (r.yearsSincePromotion as number) >= 3);
  const recentPromoRecords = promoRecords.filter((r) => (r.yearsSincePromotion as number) < 1.5);

  const perfRecords = records.filter((r) => r.performanceRating !== null);
  const highPerfRecords = perfRecords.filter((r) => (r.performanceRating as number) >= hpThreshold);
  const stdPerfRecords = perfRecords.filter((r) => (r.performanceRating as number) < hpThreshold);
  const highPerfExits = highPerfRecords.filter((r) => r.attrition).length;

  const drivers: DriverComparison = {
    hasOvertimeData: overtimeRecords.length > 0,
    overtimeYesRate: otYes.length > 0 ? pct(otYes.filter((r) => r.attrition).length, otYes.length) : null,
    overtimeNoRate: otNo.length > 0 ? pct(otNo.filter((r) => r.attrition).length, otNo.length) : null,
    overtimeYesCount: otYes.length,
    overtimeNoCount: otNo.length,

    hasSatisfactionData: satRecords.length > 0,
    avgSatisfactionLeavers: avg(
      leavers.map((r) => r.jobSatisfaction).filter((v): v is number => v !== null)
    ),
    avgSatisfactionStayers: avg(
      stayers.map((r) => r.jobSatisfaction).filter((v): v is number => v !== null)
    ),
    lowSatisfactionRate:
      lowSatRecords.length > 0
        ? pct(lowSatRecords.filter((r) => r.attrition).length, lowSatRecords.length)
        : null,
    highSatisfactionRate:
      highSatRecords.length > 0
        ? pct(highSatRecords.filter((r) => r.attrition).length, highSatRecords.length)
        : null,

    hasManagerRatingData: mgrRecords.length > 0,
    avgManagerRatingLeavers: avg(
      leavers.map((r) => r.managerRating).filter((v): v is number => v !== null)
    ),
    avgManagerRatingStayers: avg(
      stayers.map((r) => r.managerRating).filter((v): v is number => v !== null)
    ),
    lowManagerRatingRate:
      lowMgrRecords.length > 0
        ? pct(lowMgrRecords.filter((r) => r.attrition).length, lowMgrRecords.length)
        : null,
    highManagerRatingRate:
      highMgrRecords.length > 0
        ? pct(highMgrRecords.filter((r) => r.attrition).length, highMgrRecords.length)
        : null,

    hasSalaryData: leaverSalaries.length > 0 || stayerSalaries.length > 0,
    avgSalaryLeavers,
    avgSalaryStayers,
    salaryGapPct,

    hasTenureData: tenureRecords.length > 0,
    avgTenureLeavers,
    avgTenureStayers,
    earlyTenureRate:
      earlyTenureRecords.length > 0
        ? pct(earlyTenureRecords.filter((r) => r.attrition).length, earlyTenureRecords.length)
        : null,
    longTenureRate:
      longTenureRecords.length > 0
        ? pct(longTenureRecords.filter((r) => r.attrition).length, longTenureRecords.length)
        : null,

    hasPromotionData: promoRecords.length > 0,
    avgPromoGapLeavers: avg(leaverPromoGaps),
    avgPromoGapStayers: avg(stayerPromoGaps),
    stagnantPromoRate:
      stagnantPromoRecords.length > 0
        ? pct(stagnantPromoRecords.filter((r) => r.attrition).length, stagnantPromoRecords.length)
        : null,
    recentPromoRate:
      recentPromoRecords.length > 0
        ? pct(recentPromoRecords.filter((r) => r.attrition).length, recentPromoRecords.length)
        : null,

    hasPerformanceData: perfRecords.length > 0,
    highPerformerThreshold: hpThreshold,
    highPerformerTotal: highPerfRecords.length,
    highPerformerExits: highPerfExits,
    highPerformerShareOfExits: totalExits > 0 && perfRecords.length > 0 ? pct(highPerfExits, totalExits) : null,
    highPerformerAttritionRate:
      highPerfRecords.length > 0 ? pct(highPerfExits, highPerfRecords.length) : null,
    standardPerformerAttritionRate:
      stdPerfRecords.length > 0
        ? pct(stdPerfRecords.filter((r) => r.attrition).length, stdPerfRecords.length)
        : null,
  };

  const cohorts = computeCohorts(records, meta.ratingScaleMax);
  const workforceHealth = computeWorkforceHealth(
    records,
    overallAttritionRate,
    drivers,
    meta.ratingScaleMax
  );
  const patterns = detectStatisticalPatterns({
    records,
    overallAttritionRate,
    departmentStats,
    monthlyExits,
    drivers,
    scaleMax: meta.ratingScaleMax,
  });

  // Validation & Missing Data Checks (for Notification Centre)
  const validationIssues: string[] = [];
  const missingColumns = meta.mappedFields
    .filter((m) => m.matchedColumn === null)
    .map((m) => m.field);
  if (missingColumns.length > 0) {
    validationIssues.push(
      `Missing optional columns in dataset: ${missingColumns.join(', ')}. Dependent metrics display "N/A".`
    );
  }
  if (totalEmployees > 0 && totalEmployees < 30) {
    validationIssues.push(
      `Current filtered scope contains only ${totalEmployees} records (n < 30); percentage fluctuations should be interpreted cautiously.`
    );
  }
  if (totalExits > 0 && monthlyExits.length === 0) {
    validationIssues.push(
      'Exit month/date values were not present for exited employees; monthly timeline visuals are unavailable.'
    );
  }

  // Management Alerts
  const alerts: ManagementAlert[] = [];
  if (highestAttritionDept && highestAttritionDept.attritionRate >= 20) {
    alerts.push({
      id: 'alert-dept',
      severity: 'high',
      title: `Elevated Exit Concentration in ${highestAttritionDept.department}`,
      detail: `${highestAttritionDept.department} shows ${highestAttritionDept.attritionRate.toFixed(
        1
      )}% attrition (${highestAttritionDept.exits} of ${highestAttritionDept.employees} employees), above the ${overallAttritionRate.toFixed(
        1
      )}% cohort average.`,
    });
  }
  if (
    drivers.hasOvertimeData &&
    drivers.overtimeYesRate !== null &&
    drivers.overtimeNoRate !== null &&
    drivers.overtimeYesRate > drivers.overtimeNoRate * 1.4
  ) {
    alerts.push({
      id: 'alert-ot',
      severity: 'high',
      title: 'Overtime Exposure Associated with Higher Exits',
      detail: `Overtime employees exited at ${drivers.overtimeYesRate.toFixed(
        1
      )}% compared with ${drivers.overtimeNoRate.toFixed(1)}% among non-overtime staff.`,
    });
  }
  if (drivers.hasPerformanceData && drivers.highPerformerExits > 0) {
    alerts.push({
      id: 'alert-hp',
      severity: 'medium',
      title: `${drivers.highPerformerExits} High-Performer Exits Recorded`,
      detail: `Top-rated employees (${drivers.highPerformerThreshold}+/${meta.ratingScaleMax}) account for ${fmtPct(
        drivers.highPerformerShareOfExits
      )} of total departures in this scope.`,
    });
  }
  const peakMonth =
    monthlyExits.length > 0
      ? [...monthlyExits].sort((a, b) => b.exits - a.exits)[0]
      : null;
  if (peakMonth && totalExits > 0) {
    alerts.push({
      id: 'alert-peak',
      severity: 'info',
      title: `Seasonal Exit Peak in ${peakMonth.monthLabel}`,
      detail: `${peakMonth.monthLabel} recorded ${peakMonth.exits} separations (${peakMonth.voluntaryExits} voluntary, ${peakMonth.involuntaryExits} involuntary).`,
    });
  }

  // Three Key Business Findings
  const keyFindings: { title: string; metric: string; detail: string }[] = [
    {
      title: 'Voluntary Separation Dominance',
      metric:
        voluntaryShareOfExits !== null ? `${voluntaryShareOfExits.toFixed(1)}%` : `${totalExits} Exits`,
      detail:
        voluntaryShareOfExits !== null
          ? `${voluntaryExits} of ${totalExits} exits were voluntary resignations, indicating addressable workplace retention drivers.`
          : `${totalExits} exits recorded across ${totalEmployees.toLocaleString()} employees.`,
    },
    {
      title: 'Leading Department Hotspot',
      metric: highestAttritionDept
        ? `${highestAttritionDept.department} · ${highestAttritionDept.attritionRate.toFixed(1)}%`
        : 'N/A',
      detail: highestAttritionDept
        ? `${highestAttritionDept.exits} exits out of ${highestAttritionDept.employees} employees — highest turnover rate across departments.`
        : 'No department breakdown available.',
    },
    {
      title: 'Primary Reported Exit Driver',
      metric: exitReasons[0] ? `${exitReasons[0].shareOfExits.toFixed(1)}%` : 'N/A',
      detail: exitReasons[0]
        ? `"${exitReasons[0].reason}" is the #1 reported departure reason (${exitReasons[0].count} exits).`
        : 'No exit reasons recorded in active selection.',
    },
  ];

  // Audit & Calculation Explorer Entries (Module 36)
  const filterLabel = `Dept: ${filters.department} | Level: ${filters.jobLevel} | Location: ${filters.location}`;
  const colName = (field: string) =>
    meta.mappedFields.find((m) => m.field === field)?.matchedColumn ?? 'Unmapped';

  const auditEntries: AuditMetricEntry[] = [
    {
      metricName: 'Total Employees',
      formula: 'COUNT(filtered employee records)',
      numerator: totalEmployees.toLocaleString(),
      denominator: 'N/A (Headcount)',
      appliedFilters: filterLabel,
      sourceColumns: `${colName('Department')}, ${colName('Job Level')}, ${colName('Location')}`,
      result: totalEmployees.toLocaleString(),
      timestamp: calculatedAt,
    },
    {
      metricName: 'Total Employee Exits',
      formula: 'COUNT(records WHERE Attrition = Yes)',
      numerator: totalExits.toLocaleString(),
      denominator: totalEmployees.toLocaleString(),
      appliedFilters: filterLabel,
      sourceColumns: colName('Attrition Status'),
      result: totalExits.toLocaleString(),
      timestamp: calculatedAt,
    },
    {
      metricName: 'Overall Attrition Rate',
      formula: '(Total Employee Exits ÷ Total Employees) × 100',
      numerator: `${totalExits.toLocaleString()} exits`,
      denominator: `${totalEmployees.toLocaleString()} employees`,
      appliedFilters: filterLabel,
      sourceColumns: colName('Attrition Status'),
      result: fmtPct(overallAttritionRate),
      timestamp: calculatedAt,
    },
    {
      metricName: 'Avg. Tenure of Leavers',
      formula: 'SUM(Tenure_Years of Leavers) ÷ COUNT(Leavers with Tenure)',
      numerator:
        leaverTenures.length > 0
          ? `${leaverTenures.reduce((a, b) => a + b, 0).toFixed(1)} total yrs`
          : 'N/A',
      denominator: `${leaverTenures.length.toLocaleString()} leavers`,
      appliedFilters: filterLabel,
      sourceColumns: `${colName('Tenure (Years)')}, ${colName('Attrition Status')}`,
      result: avgTenureLeavers !== null ? `${avgTenureLeavers.toFixed(1)} yrs` : 'N/A',
      timestamp: calculatedAt,
    },
    {
      metricName: 'Voluntary Attrition Share',
      formula: '(Voluntary Exits ÷ Total Exits) × 100',
      numerator: `${voluntaryExits.toLocaleString()} voluntary exits`,
      denominator: `${totalExits.toLocaleString()} total exits`,
      appliedFilters: filterLabel,
      sourceColumns: `${colName('Exit Type (Vol/Invol)')}, ${colName('Exit Reason')}`,
      result: fmtPct(voluntaryShareOfExits),
      timestamp: calculatedAt,
    },
    {
      metricName: 'High-Performer Exit Rate',
      formula: `(Exits with Performance ≥ ${hpThreshold} ÷ Total High Performers) × 100`,
      numerator: `${highPerfExits.toLocaleString()} high-perf exits`,
      denominator: `${highPerfRecords.length.toLocaleString()} high performers`,
      appliedFilters: filterLabel,
      sourceColumns: `${colName('Performance Rating')}, ${colName('Attrition Status')}`,
      result: fmtPct(drivers.highPerformerAttritionRate),
      timestamp: calculatedAt,
    },
    {
      metricName: 'Overtime Attrition Rate',
      formula: '(Exits with Overtime = Yes ÷ Total Overtime Staff) × 100',
      numerator: `${otYes.filter((r) => r.attrition).length.toLocaleString()} overtime exits`,
      denominator: `${otYes.length.toLocaleString()} overtime staff`,
      appliedFilters: filterLabel,
      sourceColumns: `${colName('Overtime')}, ${colName('Attrition Status')}`,
      result: fmtPct(drivers.overtimeYesRate),
      timestamp: calculatedAt,
    },
    {
      metricName: 'Workforce Health Indicator',
      formula: 'Weighted composite of Retention, Satisfaction, Manager Rating & High-Perf Retention',
      numerator: workforceHealth.components
        .map((c) => `${c.name}: ${c.normalizedScore}×${c.weightPct}%`)
        .join(' + '),
      denominator: '100% total available weight',
      appliedFilters: filterLabel,
      sourceColumns: `${colName('Attrition Status')}, ${colName('Job Satisfaction')}, ${colName(
        'Manager Rating'
      )}, ${colName('Performance Rating')}`,
      result: `${workforceHealth.score} / 100 (${workforceHealth.label})`,
      timestamp: calculatedAt,
    },
  ];

  const story = buildBusinessStory({
    totalEmployees,
    totalExits,
    overallAttritionRate,
    avgTenureLeavers,
    voluntaryExits,
    involuntaryExits,
    unspecifiedExitTypes,
    voluntaryShareOfExits,
    highestAttritionDept,
    lowestAttritionDept,
    departmentStats,
    jobLevelStats,
    monthlyExits,
    exitReasons,
    drivers,
    meta,
    filters,
  });

  const formatPeriodEndpoint = (m: MonthlyExitStat) => {
    const yearMatch = m.monthKey.match(/^(\d{4})-/);
    if (yearMatch && !m.monthLabel.includes(yearMatch[1])) {
      return `${m.monthLabel} ${yearMatch[1]}`;
    }
    return m.monthLabel;
  };

  const reportingPeriod =
    monthlyExits.length > 1
      ? `${formatPeriodEndpoint(monthlyExits[0])} – ${formatPeriodEndpoint(
          monthlyExits[monthlyExits.length - 1]
        )}`
      : monthlyExits.length === 1
        ? formatPeriodEndpoint(monthlyExits[0])
        : 'All Active Records';

  return {
    totalEmployees,
    totalExits,
    activeEmployees,
    overallAttritionRate,
    avgTenureLeavers,
    voluntaryExits,
    involuntaryExits,
    unspecifiedExitTypes,
    voluntaryShareOfExits,
    reportingPeriod,
    calculatedAt,
    highestAttritionDept,
    lowestAttritionDept,
    departmentStats,
    departmentBenchmarks,
    locationStats,
    jobLevelStats,
    monthlyExits,
    exitReasons,
    cohorts,
    workforceHealth,
    alerts,
    patterns,
    auditEntries,
    validationIssues,
    keyFindings,
    drivers,
    story,
  };
}

function buildBusinessStory(params: {
  totalEmployees: number;
  totalExits: number;
  overallAttritionRate: number;
  avgTenureLeavers: number | null;
  voluntaryExits: number;
  involuntaryExits: number;
  unspecifiedExitTypes: number;
  voluntaryShareOfExits: number | null;
  highestAttritionDept: DepartmentStat | null;
  lowestAttritionDept: DepartmentStat | null;
  departmentStats: DepartmentStat[];
  jobLevelStats: JobLevelStat[];
  monthlyExits: MonthlyExitStat[];
  exitReasons: ExitReasonStat[];
  drivers: DriverComparison;
  meta: DatasetMeta;
  filters: FilterState;
}): BusinessStoryData {
  const {
    totalEmployees,
    totalExits,
    overallAttritionRate,
    avgTenureLeavers,
    voluntaryExits,
    involuntaryExits,
    unspecifiedExitTypes,
    voluntaryShareOfExits,
    highestAttritionDept,
    lowestAttritionDept,
    jobLevelStats,
    monthlyExits,
    exitReasons,
    drivers,
    meta,
    filters,
  } = params;

  const activeScopeParts: string[] = [];
  if (filters.department !== 'All') activeScopeParts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') activeScopeParts.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') activeScopeParts.push(`Location: ${filters.location}`);
  const scopeLabel = activeScopeParts.length
    ? `Filtered cohort (${activeScopeParts.join(', ')})`
    : 'Full workforce cohort';

  if (totalEmployees === 0) {
    return {
      context:
        'No employee records match the current filter combination. Clear or broaden one or more filters to evaluate attrition patterns.',
      insight: 'Insufficient records in the selected slice to identify retention insights.',
      recommendedActionSummary: 'Reset filters to restore the active workforce view.',
      questions: [],
      topThreeActions: [],
      ethicsAndCausationNotice:
        'All findings reflect statistical associations only and never imply direct causation. Personal identifiers, age, and gender are excluded from all recommendations.',
    };
  }

  const topReason = exitReasons[0] ?? null;
  const peakMonth =
    monthlyExits.length > 0
      ? [...monthlyExits].sort((a, b) => b.exits - a.exits)[0]
      : null;
  const topLevel =
    jobLevelStats.length > 0
      ? [...jobLevelStats].sort((a, b) => b.attritionRate - a.attritionRate)[0]
      : null;

  const context = `${scopeLabel} comprises ${totalEmployees.toLocaleString()} employees, of whom ${totalExits.toLocaleString()} exited (${fmtPct(
    overallAttritionRate
  )} overall attrition rate). ${
    voluntaryShareOfExits !== null
      ? `Voluntary departures represent ${fmtPct(
          voluntaryShareOfExits
        )} of all exits (${voluntaryExits} voluntary vs. ${involuntaryExits} involuntary${
          unspecifiedExitTypes > 0 ? `, ${unspecifiedExitTypes} unspecified` : ''
        }).`
      : 'Exit type breakdown is not specified in this dataset.'
  } ${
    highestAttritionDept
      ? `Across departments, ${highestAttritionDept.department} recorded the highest turnover at ${fmtPct(
          highestAttritionDept.attritionRate
        )} (${highestAttritionDept.exits} of ${highestAttritionDept.employees} employees).`
      : ''
  }${
    peakMonth
      ? ` Monthly exits peaked in ${peakMonth.monthLabel} with ${peakMonth.exits} departures.`
      : ''
  }`;

  const insightParts: string[] = [];
  if (topReason) {
    insightParts.push(
      `The leading reported exit driver is "${topReason.reason}" (${fmtPct(
        topReason.shareOfExits
      )} of exits)`
    );
  }
  if (drivers.hasOvertimeData && drivers.overtimeYesRate !== null && drivers.overtimeNoRate !== null) {
    insightParts.push(
      `overtime employees show a ${fmtPct(
        drivers.overtimeYesRate
      )} attrition rate compared with ${fmtPct(
        drivers.overtimeNoRate
      )} among non-overtime staff`
    );
  }
  if (
    drivers.hasPerformanceData &&
    drivers.highPerformerShareOfExits !== null &&
    drivers.highPerformerExits > 0
  ) {
    insightParts.push(
      `high performers account for ${fmtPct(
        drivers.highPerformerShareOfExits
      )} of total departures (${drivers.highPerformerExits} exits)`
    );
  }
  const insight =
    totalExits === 0
      ? `Zero exits appear in this filtered slice, indicating strong retention within the selected cohort.`
      : `Attrition is heavily concentrated in preventable, employee-initiated exits rather than involuntary restructuring. ${
          insightParts.length ? `Specifically, ${insightParts.join('; ')}.` : ''
        } ${
          avgTenureLeavers !== null
            ? `With leavers averaging ${fmtNum(
                avgTenureLeavers
              )} years of tenure, early-to-mid career disengagement risks losing institutional knowledge before employees reach peak productivity.`
            : ''
        } Note: these patterns reflect observed statistical associations in the workforce data rather than isolated causal proof.`;

  const candidateActions: (RecommendedActionItem & { score: number })[] = [];

  if (
    drivers.hasOvertimeData &&
    drivers.overtimeYesRate !== null &&
    drivers.overtimeNoRate !== null
  ) {
    const gap = drivers.overtimeYesRate - drivers.overtimeNoRate;
    candidateActions.push({
      score: Math.max(gap, 5) + 15,
      priority: 'Priority 1',
      title: 'Rebalance Workload & Audit Overtime Hotspots',
      targetArea: highestAttritionDept
        ? `${highestAttritionDept.department} & high-overtime teams`
        : 'High-overtime teams',
      rationale: `Employees logging overtime exhibit a ${fmtPct(
        drivers.overtimeYesRate
      )} attrition rate versus ${fmtPct(
        drivers.overtimeNoRate
      )} for non-overtime peers, signaling sustained burnout risk.`,
      expectedImpact:
        'Reduces fatigue-driven voluntary exits through capacity planning, shift rotation, and workload redistribution.',
    });
  }

  if (
    drivers.hasSalaryData &&
    drivers.salaryGapPct !== null &&
    drivers.avgSalaryLeavers !== null &&
    drivers.avgSalaryStayers !== null
  ) {
    const absGap = Math.abs(drivers.salaryGapPct);
    candidateActions.push({
      score: absGap + (topReason?.reason.toLowerCase().includes('comp') ? 22 : 10),
      priority: 'Priority 2',
      title: 'Conduct Targeted Compensation Benchmarking',
      targetArea: topLevel ? `${topLevel.jobLevel} & market-exposed roles` : 'Market-exposed roles',
      rationale: `Leavers earned an average monthly salary of ${fmtCurrency(
        drivers.avgSalaryLeavers,
        meta.salaryUnitLabel
      )} compared with ${fmtCurrency(
        drivers.avgSalaryStayers,
        meta.salaryUnitLabel
      )} for active peers (${fmtNum(drivers.salaryGapPct)}% differential).`,
      expectedImpact:
        'Closes pay compression gaps for critical-skill and high-performing staff before counter-offer negotiations arise.',
    });
  }

  if (
    drivers.hasPromotionData &&
    drivers.stagnantPromoRate !== null &&
    drivers.recentPromoRate !== null
  ) {
    const promoGap = drivers.stagnantPromoRate - drivers.recentPromoRate;
    candidateActions.push({
      score: Math.max(promoGap, 4) + 12,
      priority: 'Priority 3',
      title: 'Establish Transparent Career Progression & Stay Interviews',
      targetArea: 'Employees with 3+ years without promotion',
      rationale: `Staff with 3+ years since their last promotion show a ${fmtPct(
        drivers.stagnantPromoRate
      )} exit rate versus ${fmtPct(
        drivers.recentPromoRate
      )} among recently promoted peers.`,
      expectedImpact:
        'Clarifies growth milestones, lateral mobility paths, and retention check-ins prior to post-appraisal attrition spikes.',
    });
  }

  if (
    drivers.hasManagerRatingData &&
    drivers.lowManagerRatingRate !== null &&
    drivers.highManagerRatingRate !== null
  ) {
    const mgrGap = drivers.lowManagerRatingRate - drivers.highManagerRatingRate;
    candidateActions.push({
      score: Math.max(mgrGap, 4) + 11,
      priority: 'Priority 3',
      title: 'Launch Frontline Manager Coaching & Feedback Cadence',
      targetArea: 'Teams with low manager effectiveness ratings',
      rationale: `Low manager ratings are associated with a ${fmtPct(
        drivers.lowManagerRatingRate
      )} attrition rate compared with ${fmtPct(
        drivers.highManagerRatingRate
      )} where manager ratings are strong.`,
      expectedImpact:
        'Strengthens people leadership, recognition frequency, and psychological safety across high-turnover departments.',
    });
  }

  if (
    drivers.hasTenureData &&
    drivers.earlyTenureRate !== null &&
    drivers.longTenureRate !== null
  ) {
    const tenureGap = drivers.earlyTenureRate - drivers.longTenureRate;
    candidateActions.push({
      score: Math.max(tenureGap, 3) + 8,
      priority: 'Priority 3',
      title: 'Strengthen 90-Day to 24-Month Onboarding & Mentorship',
      targetArea: 'Early-tenure cohorts (<2 years)',
      rationale: `Employees with under 2 years of tenure leave at ${fmtPct(
        drivers.earlyTenureRate
      )} compared with ${fmtPct(drivers.longTenureRate)} for 5+ year veterans.`,
      expectedImpact:
        'Accelerates role clarity, peer integration, and early-career retention.',
    });
  }

  const topThreeActions = candidateActions
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item, idx) => ({
      priority: `Action ${idx + 1}`,
      title: item.title,
      targetArea: item.targetArea,
      rationale: item.rationale,
      expectedImpact: item.expectedImpact,
    }));

  const recommendedActionSummary =
    topThreeActions.length > 0
      ? `HR should prioritize three evidence-led interventions: (1) ${topThreeActions[0].title}${
          topThreeActions[1] ? `, (2) ${topThreeActions[1].title}` : ''
        }${
          topThreeActions[2] ? `, and (3) ${topThreeActions[2].title}` : ''
        }. Focus initial pilot efforts on ${
          highestAttritionDept ? highestAttritionDept.department : 'highest-risk departments'
        } while validating root causes via structured exit and stay interviews.`
      : 'Continue regular stay interviews and monitor department turnover trends as additional records are captured.';

  const questions: BusinessQuestionAnswer[] = [
    {
      id: 'q1-overall-rate',
      question: 'What is the overall attrition rate?',
      headlineMetric: fmtPct(overallAttritionRate),
      answer: `In this ${scopeLabel.toLowerCase()}, ${totalExits.toLocaleString()} out of ${totalEmployees.toLocaleString()} employees exited, resulting in an overall attrition rate of ${fmtPct(
        overallAttritionRate
      )} (${totalEmployees - totalExits} active employees retained).`,
      evidenceNote:
        avgTenureLeavers !== null
          ? `Leavers departed after an average tenure of ${fmtNum(avgTenureLeavers)} years.`
          : 'Calculated directly from filtered attrition records.',
    },
    {
      id: 'q2-voluntary-share',
      question: 'How much attrition is voluntary?',
      headlineMetric:
        voluntaryShareOfExits !== null
          ? `${fmtPct(voluntaryShareOfExits)} Voluntary`
          : 'Not Specified',
      answer:
        voluntaryShareOfExits !== null
          ? `Out of ${totalExits.toLocaleString()} total exits, ${voluntaryExits.toLocaleString()} (${fmtPct(
              voluntaryShareOfExits
            )}) are voluntary resignations and ${involuntaryExits.toLocaleString()} (${fmtPct(
              pct(involuntaryExits, totalExits)
            )}) are involuntary separations${
              unspecifiedExitTypes > 0 ? ` (${unspecifiedExitTypes} unspecified)` : ''
            }.`
          : `The active dataset does not specify Voluntary vs. Involuntary separation categories for these ${totalExits} exits.`,
      evidenceNote:
        voluntaryShareOfExits !== null && voluntaryShareOfExits >= 65
          ? 'High voluntary share indicates attrition is largely addressable through workplace and retention interventions.'
          : 'Balanced split between employee-initiated exits and organizational separations.',
    },
    {
      id: 'q3-highest-dept',
      question: 'Which department has the highest attrition?',
      headlineMetric: highestAttritionDept
        ? `${highestAttritionDept.department} (${fmtPct(highestAttritionDept.attritionRate)})`
        : 'N/A',
      answer: highestAttritionDept
        ? `${highestAttritionDept.department} exhibits the highest attrition rate at ${fmtPct(
            highestAttritionDept.attritionRate
          )} (${highestAttritionDept.exits} exits across ${highestAttritionDept.employees} employees)${
            lowestAttritionDept && lowestAttritionDept.department !== highestAttritionDept.department
              ? `, compared with ${lowestAttritionDept.department} at ${fmtPct(
                  lowestAttritionDept.attritionRate
                )}.`
              : '.'
          }`
        : 'Department breakdown is unavailable for this selection.',
      evidenceNote: topLevel
        ? `By job level, ${topLevel.jobLevel} has the highest exit rate at ${fmtPct(topLevel.attritionRate)}.`
        : 'Calculated across all active departments in the current filter scope.',
    },
    {
      id: 'q4-drivers',
      question:
        'How are overtime, satisfaction, manager rating, salary, tenure and promotion gaps associated with attrition?',
      headlineMetric:
        drivers.hasOvertimeData && drivers.overtimeYesRate !== null
          ? `${fmtPct(drivers.overtimeYesRate)} OT Exit Rate`
          : 'Multi-Factor Profile',
      answer: [
        drivers.hasOvertimeData && drivers.overtimeYesRate !== null && drivers.overtimeNoRate !== null
          ? `Overtime: ${fmtPct(drivers.overtimeYesRate)} attrition with overtime vs. ${fmtPct(
              drivers.overtimeNoRate
            )} without.`
          : null,
        drivers.hasSatisfactionData &&
        drivers.avgSatisfactionLeavers !== null &&
        drivers.avgSatisfactionStayers !== null
          ? `Satisfaction: Leavers average ${fmtNum(drivers.avgSatisfactionLeavers)}/${
              meta.ratingScaleMax
            } vs. ${fmtNum(drivers.avgSatisfactionStayers)}/${meta.ratingScaleMax} for stayers.`
          : null,
        drivers.hasManagerRatingData &&
        drivers.avgManagerRatingLeavers !== null &&
        drivers.avgManagerRatingStayers !== null
          ? `Manager Rating: Leavers average ${fmtNum(drivers.avgManagerRatingLeavers)}/${
              meta.ratingScaleMax
            } vs. ${fmtNum(drivers.avgManagerRatingStayers)}/${meta.ratingScaleMax} for stayers.`
          : null,
        drivers.hasSalaryData &&
        drivers.avgSalaryLeavers !== null &&
        drivers.avgSalaryStayers !== null
          ? `Salary: Leavers average ${fmtCurrency(
              drivers.avgSalaryLeavers,
              meta.salaryUnitLabel
            )}/mo vs. ${fmtCurrency(drivers.avgSalaryStayers, meta.salaryUnitLabel)}/mo (${fmtNum(
              drivers.salaryGapPct
            )}% gap).`
          : null,
        drivers.hasTenureData &&
        drivers.avgTenureLeavers !== null &&
        drivers.avgTenureStayers !== null
          ? `Tenure: Leavers average ${fmtNum(
              drivers.avgTenureLeavers
            )} yrs vs. ${fmtNum(drivers.avgTenureStayers)} yrs for stayers.`
          : null,
        drivers.hasPromotionData &&
        drivers.avgPromoGapLeavers !== null &&
        drivers.avgPromoGapStayers !== null
          ? `Promotion Gap: Leavers waited ${fmtNum(
              drivers.avgPromoGapLeavers
            )} yrs since last promotion vs. ${fmtNum(drivers.avgPromoGapStayers)} yrs for stayers.`
          : null,
      ]
        .filter(Boolean)
        .join(' '),
      evidenceNote:
        'Statistical association only: these metrics show co-occurring risk patterns, not proven single-factor causation.',
    },
    {
      id: 'q5-high-performers',
      question: 'Are high performers leaving?',
      headlineMetric:
        drivers.hasPerformanceData && drivers.highPerformerExits !== null
          ? `${drivers.highPerformerExits} High-Perf Exits`
          : 'Not Available',
      answer: drivers.hasPerformanceData
        ? `Yes — ${drivers.highPerformerExits} employees rated ${
            drivers.highPerformerThreshold
          }+/${meta.ratingScaleMax} (high performers) left the organization, representing ${fmtPct(
            drivers.highPerformerShareOfExits
          )} of all exits. The attrition rate among high performers is ${fmtPct(
            drivers.highPerformerAttritionRate
          )} compared with ${fmtPct(
            drivers.standardPerformerAttritionRate
          )} for standard performers.`
        : 'Performance rating data is not present in the uploaded dataset.',
      evidenceNote:
        'High-performer departures represent regrettable turnover with outsized operational and mentoring costs.',
    },
    {
      id: 'q6-top-three-actions',
      question: 'What three actions should HR take first?',
      headlineMetric: `${topThreeActions.length} Priority Actions`,
      answer:
        topThreeActions.length > 0
          ? topThreeActions.map((a, i) => `${i + 1}. ${a.title} (${a.targetArea})`).join(' · ')
          : 'Insufficient exit data in the current slice to rank corrective HR actions.',
      evidenceNote:
        'Actions are prioritized strictly by workplace factors (workload, pay equity, progression, leadership) — never by age or gender.',
    },
  ];

  return {
    context,
    insight,
    recommendedActionSummary,
    questions,
    topThreeActions,
    ethicsAndCausationNotice:
      'Analytical Governance: All rates and comparisons reflect observed statistical associations within the active dataset rather than guaranteed causation. Employee personal identifiers are omitted, and protected attributes such as age or gender are never used to target or recommend workforce actions.',
  };
}
