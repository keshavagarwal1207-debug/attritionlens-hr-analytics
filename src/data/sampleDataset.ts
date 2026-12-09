import type { DatasetMeta, EmployeeRecord } from '../types/hr';

function createSeededRandom(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEPARTMENTS = [
  { name: 'Sales', weight: 0.23, baseAttrition: 0.255 },
  { name: 'Engineering', weight: 0.26, baseAttrition: 0.145 },
  { name: 'Customer Support', weight: 0.17, baseAttrition: 0.225 },
  { name: 'Operations', weight: 0.16, baseAttrition: 0.165 },
  { name: 'Finance', weight: 0.1, baseAttrition: 0.105 },
  { name: 'Human Resources', weight: 0.08, baseAttrition: 0.115 },
];

const JOB_LEVELS = [
  { name: 'Entry Level', weight: 0.3, riskMult: 1.38, salaryBase: 3600 },
  { name: 'Mid Level', weight: 0.34, riskMult: 1.08, salaryBase: 5400 },
  { name: 'Senior', weight: 0.21, riskMult: 0.78, salaryBase: 7900 },
  { name: 'Lead / Manager', weight: 0.11, riskMult: 0.62, salaryBase: 10600 },
  { name: 'Director', weight: 0.04, riskMult: 0.42, salaryBase: 14800 },
];

const LOCATIONS = [
  { name: 'Bengaluru', weight: 0.28, riskMult: 1.12 },
  { name: 'Mumbai', weight: 0.24, riskMult: 1.05 },
  { name: 'Delhi NCR', weight: 0.2, riskMult: 1.02 },
  { name: 'Hyderabad', weight: 0.16, riskMult: 0.9 },
  { name: 'Pune', weight: 0.12, riskMult: 0.86 },
];

const MONTHS = [
  { key: '2025-01', label: 'Jan', sort: 202501, weight: 0.075 },
  { key: '2025-02', label: 'Feb', sort: 202502, weight: 0.068 },
  { key: '2025-03', label: 'Mar', sort: 202503, weight: 0.095 },
  { key: '2025-04', label: 'Apr', sort: 202504, weight: 0.125 },
  { key: '2025-05', label: 'May', sort: 202505, weight: 0.115 },
  { key: '2025-06', label: 'Jun', sort: 202506, weight: 0.082 },
  { key: '2025-07', label: 'Jul', sort: 202507, weight: 0.072 },
  { key: '2025-08', label: 'Aug', sort: 202508, weight: 0.078 },
  { key: '2025-09', label: 'Sep', sort: 202509, weight: 0.098 },
  { key: '2025-10', label: 'Oct', sort: 202510, weight: 0.088 },
  { key: '2025-11', label: 'Nov', sort: 202511, weight: 0.062 },
  { key: '2025-12', label: 'Dec', sort: 202512, weight: 0.042 },
];

function pickWeighted<T extends { weight: number }>(items: T[], rand: () => number): T {
  const r = rand();
  let acc = 0;
  for (const item of items) {
    acc += item.weight;
    if (r <= acc) return item;
  }
  return items[items.length - 1];
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function buildSampleDataset(): {
  records: EmployeeRecord[];
  meta: DatasetMeta;
} {
  const rand = createSeededRandom(20251209);
  const records: EmployeeRecord[] = [];
  const totalCount = 1200;

  for (let i = 0; i < totalCount; i++) {
    const dept = pickWeighted(DEPARTMENTS, rand);
    const level = pickWeighted(JOB_LEVELS, rand);
    const loc = pickWeighted(LOCATIONS, rand);

    // Work Mode assignment by department context
    const wmRoll = rand();
    let workMode = 'Hybrid';
    if (dept.name === 'Engineering') {
      workMode = wmRoll < 0.36 ? 'Remote' : wmRoll < 0.85 ? 'Hybrid' : 'On-site';
    } else if (dept.name === 'Operations' || dept.name === 'Customer Support') {
      workMode = wmRoll < 0.56 ? 'On-site' : wmRoll < 0.88 ? 'Hybrid' : 'Remote';
    } else {
      workMode = wmRoll < 0.48 ? 'Hybrid' : wmRoll < 0.82 ? 'On-site' : 'Remote';
    }

    const overtimeProb =
      dept.name === 'Sales'
        ? 0.42
        : dept.name === 'Customer Support'
          ? 0.39
          : dept.name === 'Engineering'
            ? 0.31
            : 0.22;
    const overtime = rand() < overtimeProb;

    const rawSatisfaction = 2.1 + rand() * 2.8 - (overtime ? 0.45 : 0);
    const jobSatisfaction = Math.round(clamp(rawSatisfaction, 1, 5) * 10) / 10;

    const rawManager = 2.2 + rand() * 2.7;
    const managerRating = Math.round(clamp(rawManager, 1, 5) * 10) / 10;

    const levelTenureBonus =
      level.name === 'Director'
        ? 6.5
        : level.name === 'Lead / Manager'
          ? 4.2
          : level.name === 'Senior'
            ? 2.8
            : level.name === 'Mid Level'
              ? 1.4
              : 0.4;
    const tenureYears =
      Math.round(clamp(0.3 + rand() * 5.8 + levelTenureBonus * (0.4 + rand() * 0.7), 0.2, 16) * 10) / 10;

    const yearsSincePromotion =
      Math.round(clamp(rand() * Math.min(tenureYears, 6.2), 0, 7) * 10) / 10;

    const perfRoll = rand();
    const performanceRating =
      perfRoll < 0.08 ? 2 : perfRoll < 0.46 ? 3 : perfRoll < 0.83 ? 4 : 5;

    const deptPayMult =
      dept.name === 'Engineering'
        ? 1.18
        : dept.name === 'Finance'
          ? 1.08
          : dept.name === 'Sales'
            ? 1.02
            : dept.name === 'Customer Support'
              ? 0.86
              : 0.96;

    const salaryNoise = 0.84 + rand() * 0.34;
    const monthlySalary = Math.round(level.salaryBase * deptPayMult * salaryNoise);

    // Workplace driver weights (never age or gender)
    let exitProb = dept.baseAttrition * level.riskMult * loc.riskMult;
    if (workMode === 'On-site') exitProb *= 1.16;
    else if (workMode === 'Hybrid') exitProb *= 0.88;

    if (overtime) exitProb *= 1.68;
    else exitProb *= 0.72;

    if (jobSatisfaction <= 2.4) exitProb *= 1.75;
    else if (jobSatisfaction >= 4.0) exitProb *= 0.58;

    if (managerRating <= 2.5) exitProb *= 1.48;
    else if (managerRating >= 4.0) exitProb *= 0.74;

    if (yearsSincePromotion >= 3.0) exitProb *= 1.32;
    if (tenureYears < 2.0) exitProb *= 1.25;
    if (salaryNoise < 0.94) exitProb *= 1.22;

    const attrition = rand() < clamp(exitProb, 0.02, 0.72);

    let exitType: EmployeeRecord['exitType'] = 'Active';
    let exitReason = 'Active Employee';
    let exitMonth = '';
    let exitMonthLabel = '';
    let exitMonthSortKey = 0;

    if (attrition) {
      const isInvoluntary = rand() < (performanceRating <= 2 ? 0.55 : 0.16);
      exitType = isInvoluntary ? 'Involuntary' : 'Voluntary';

      const m = pickWeighted(MONTHS, rand);
      exitMonth = m.key;
      exitMonthLabel = m.label;
      exitMonthSortKey = m.sort;

      if (isInvoluntary) {
        exitReason = rand() < 0.58 ? 'Role Restructuring' : 'Performance Separation';
      } else {
        const reasonRoll = rand();
        if (salaryNoise < 0.95 && reasonRoll < 0.45) {
          exitReason = 'Better Compensation';
        } else if (overtime && reasonRoll < 0.55) {
          exitReason = 'Work-Life Balance';
        } else if (yearsSincePromotion >= 2.8 && reasonRoll < 0.62) {
          exitReason = 'Limited Career Growth';
        } else if (managerRating <= 2.7 && reasonRoll < 0.65) {
          exitReason = 'Manager Relationship';
        } else if (reasonRoll < 0.3) {
          exitReason = 'Better Compensation';
        } else if (reasonRoll < 0.58) {
          exitReason = 'Limited Career Growth';
        } else if (reasonRoll < 0.78) {
          exitReason = 'Work-Life Balance';
        } else if (reasonRoll < 0.91) {
          exitReason = 'Manager Relationship';
        } else {
          exitReason = 'Relocation & Personal';
        }
      }
    }

    records.push({
      department: dept.name,
      jobLevel: level.name,
      location: loc.name,
      workMode,
      attrition,
      exitType,
      exitReason,
      exitMonth,
      exitMonthLabel,
      exitMonthSortKey,
      tenureYears,
      overtime,
      jobSatisfaction,
      managerRating,
      monthlySalary,
      yearsSincePromotion,
      performanceRating,
    });
  }

  return {
    records,
    meta: {
      fileName: 'HR_Attrition_Dataset.xlsx (Built-in 1,200-Record Sample)',
      sourceType: 'built-in',
      totalRawRows: records.length,
      loadedAt: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      detectedColumns: [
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
      ],
      mappedFields: [
        { field: 'Department', matchedColumn: 'Department' },
        { field: 'Job Level', matchedColumn: 'Job_Level' },
        { field: 'Location', matchedColumn: 'Location' },
        { field: 'Work Mode', matchedColumn: 'Work_Mode' },
        { field: 'Attrition Status', matchedColumn: 'Attrition' },
        { field: 'Exit Type (Vol/Invol)', matchedColumn: 'Exit_Type' },
        { field: 'Exit Reason', matchedColumn: 'Exit_Reason' },
        { field: 'Exit Month', matchedColumn: 'Exit_Month' },
        { field: 'Tenure (Years)', matchedColumn: 'Tenure_Years' },
        { field: 'Overtime', matchedColumn: 'Overtime' },
        { field: 'Job Satisfaction', matchedColumn: 'Job_Satisfaction' },
        { field: 'Manager Rating', matchedColumn: 'Manager_Rating' },
        { field: 'Monthly Salary', matchedColumn: 'Monthly_Salary' },
        { field: 'Promotion Gap (Years)', matchedColumn: 'Years_Since_Last_Promotion' },
        { field: 'Performance Rating', matchedColumn: 'Performance_Rating' },
      ],
      privacyNote:
        'Personal identifiers (names, emails, employee IDs) are excluded. Age and gender are excluded from actionable recommendations.',
      salaryUnitLabel: '$',
      ratingScaleMax: 5,
    },
  };
}
