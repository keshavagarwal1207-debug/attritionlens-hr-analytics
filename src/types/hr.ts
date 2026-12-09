export interface EmployeeRecord {
  department: string;
  jobLevel: string;
  location: string;
  workMode: string;
  attrition: boolean;
  exitType: 'Voluntary' | 'Involuntary' | 'Not Specified' | 'Active';
  exitReason: string;
  exitMonth: string; // e.g., "2025-01" or "Jan"
  exitMonthLabel: string; // e.g., "Jan"
  exitMonthSortKey: number;
  tenureYears: number | null;
  overtime: boolean | null;
  jobSatisfaction: number | null;
  managerRating: number | null;
  monthlySalary: number | null;
  yearsSincePromotion: number | null;
  performanceRating: number | null;
}

export interface DatasetMeta {
  fileName: string;
  sourceType: 'built-in' | 'uploaded';
  totalRawRows: number;
  loadedAt: string;
  detectedColumns: string[];
  mappedFields: {
    field: string;
    matchedColumn: string | null;
  }[];
  privacyNote: string;
  salaryUnitLabel: string;
  ratingScaleMax: number;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface DepartmentStat {
  department: string;
  employees: number;
  exits: number;
  voluntaryExits: number;
  attritionRate: number;
}

export interface DepartmentBenchmarkStat extends DepartmentStat {
  involuntaryExits: number;
  avgTenureLeavers: number | null;
  avgSatisfaction: number | null;
  overtimeRate: number | null;
  highPerformerExits: number;
  highPerformerTotal: number;
}

export interface LocationStat {
  location: string;
  employees: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  avgTenureLeavers: number | null;
  overtimeRate: number | null;
  highPerformerExits: number;
  topExitReason: string;
}

export interface JobLevelStat {
  jobLevel: string;
  employees: number;
  exits: number;
  shareOfExits: number;
  attritionRate: number;
}

export interface MonthlyExitStat {
  monthKey: string;
  monthLabel: string;
  sortKey: number;
  exits: number;
  voluntaryExits: number;
  involuntaryExits: number;
  reasonsBreakdown: { reason: string; count: number }[];
}

export interface ExitReasonStat {
  reason: string;
  count: number;
  shareOfExits: number;
}

export interface CohortGroupStat {
  label: string;
  employees: number;
  exits: number;
  voluntaryExits: number;
  attritionRate: number;
  retentionRate: number;
  smallSample: boolean;
}

export interface CohortAnalysisData {
  tenureGroups: CohortGroupStat[];
  jobLevelGroups: CohortGroupStat[];
  departmentGroups: CohortGroupStat[];
  workModeGroups: CohortGroupStat[];
  promotionGapGroups: CohortGroupStat[];
  satisfactionGroups: CohortGroupStat[];
}

export interface WorkforceHealthMetric {
  score: number;
  label: 'Strong' | 'Moderate' | 'Attention Needed' | 'Critical Watch';
  components: {
    name: string;
    weightPct: number;
    rawDisplay: string;
    normalizedScore: number;
  }[];
  methodologyNote: string;
}

export interface ManagementAlert {
  id: string;
  severity: 'high' | 'medium' | 'info';
  title: string;
  detail: string;
}

export interface DetectedPattern {
  id: string;
  category:
    | 'Department Concentration'
    | 'Monthly Anomaly'
    | 'High-Performer Risk'
    | 'Workload Association'
    | 'Satisfaction Association'
    | 'Career Progression';
  title: string;
  supportingData: string;
  sampleSize: string;
  calculationMethod: string;
  confidenceLimitations: string;
  recommendedInvestigation: string;
}

export interface AuditMetricEntry {
  metricName: string;
  formula: string;
  numerator: string;
  denominator: string;
  appliedFilters: string;
  sourceColumns: string;
  result: string;
  timestamp: string;
}

export interface AppNotification {
  id: string;
  category: 'upload' | 'validation' | 'finding' | 'export';
  severity: 'info' | 'warning' | 'success';
  title: string;
  message: string;
  timestamp: string;
}

export interface DriverComparison {
  hasOvertimeData: boolean;
  overtimeYesRate: number | null;
  overtimeNoRate: number | null;
  overtimeYesCount: number;
  overtimeNoCount: number;

  hasSatisfactionData: boolean;
  avgSatisfactionLeavers: number | null;
  avgSatisfactionStayers: number | null;
  lowSatisfactionRate: number | null;
  highSatisfactionRate: number | null;

  hasManagerRatingData: boolean;
  avgManagerRatingLeavers: number | null;
  avgManagerRatingStayers: number | null;
  lowManagerRatingRate: number | null;
  highManagerRatingRate: number | null;

  hasSalaryData: boolean;
  avgSalaryLeavers: number | null;
  avgSalaryStayers: number | null;
  salaryGapPct: number | null;

  hasTenureData: boolean;
  avgTenureLeavers: number | null;
  avgTenureStayers: number | null;
  earlyTenureRate: number | null;
  longTenureRate: number | null;

  hasPromotionData: boolean;
  avgPromoGapLeavers: number | null;
  avgPromoGapStayers: number | null;
  stagnantPromoRate: number | null;
  recentPromoRate: number | null;

  hasPerformanceData: boolean;
  highPerformerThreshold: number;
  highPerformerTotal: number;
  highPerformerExits: number;
  highPerformerShareOfExits: number | null;
  highPerformerAttritionRate: number | null;
  standardPerformerAttritionRate: number | null;
}

export interface BusinessQuestionAnswer {
  id: string;
  question: string;
  headlineMetric: string;
  answer: string;
  evidenceNote: string;
}

export interface RecommendedActionItem {
  priority: string;
  title: string;
  targetArea: string;
  rationale: string;
  expectedImpact: string;
}

export interface BusinessStoryData {
  context: string;
  insight: string;
  recommendedActionSummary: string;
  questions: BusinessQuestionAnswer[];
  topThreeActions: RecommendedActionItem[];
  ethicsAndCausationNotice: string;
}

export interface AnalyticsSummary {
  totalEmployees: number;
  totalExits: number;
  activeEmployees: number;
  overallAttritionRate: number;
  avgTenureLeavers: number | null;
  voluntaryExits: number;
  involuntaryExits: number;
  unspecifiedExitTypes: number;
  voluntaryShareOfExits: number | null;
  reportingPeriod: string;
  calculatedAt: string;
  highestAttritionDept: DepartmentStat | null;
  lowestAttritionDept: DepartmentStat | null;
  departmentStats: DepartmentStat[];
  departmentBenchmarks: DepartmentBenchmarkStat[];
  locationStats: LocationStat[];
  jobLevelStats: JobLevelStat[];
  monthlyExits: MonthlyExitStat[];
  exitReasons: ExitReasonStat[];
  cohorts: CohortAnalysisData;
  workforceHealth: WorkforceHealthMetric;
  alerts: ManagementAlert[];
  patterns: DetectedPattern[];
  auditEntries: AuditMetricEntry[];
  validationIssues: string[];
  keyFindings: { title: string; metric: string; detail: string }[];
  drivers: DriverComparison;
  story: BusinessStoryData;
}
