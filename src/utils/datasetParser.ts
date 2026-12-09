import * as XLSX from 'xlsx';
import type { DatasetMeta, EmployeeRecord } from '../types/hr';

function normalizeKey(key: string): string {
  return key
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]/g, '');
}

function findColumn(headers: string[], aliases: string[]): string | null {
  const normalizedMap = new Map<string, string>();
  for (const h of headers) {
    normalizedMap.set(normalizeKey(h), h);
  }
  for (const alias of aliases) {
    const match = normalizedMap.get(normalizeKey(alias));
    if (match) return match;
  }
  // Partial fallback
  for (const alias of aliases) {
    const normAlias = normalizeKey(alias);
    for (const [normHeader, original] of normalizedMap.entries()) {
      if (normHeader.includes(normAlias) || normAlias.includes(normHeader)) {
        return original;
      }
    }
  }
  return null;
}

function parseBooleanFlag(value: unknown): boolean | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1 ? true : value === 0 ? false : null;
  const s = String(value).trim().toLowerCase();
  if (['yes', 'y', 'true', '1', 'exited', 'left', 'attrited', 'resigned', 'terminated', 'separated'].includes(s)) {
    return true;
  }
  if (['no', 'n', 'false', '0', 'active', 'stayed', 'retained', 'current'].includes(s)) {
    return false;
  }
  return null;
}

function parseNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const cleaned = String(value).replace(/[$₹€£,\s%]/g, '').trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function parseMonthInfo(value: unknown): { key: string; label: string; sortKey: number } {
  if (value === null || value === undefined || value === '') {
    return { key: '', label: '', sortKey: 0 };
  }

  // Excel serial number date
  if (typeof value === 'number' && value > 25000 && value < 70000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && parsed.y && parsed.m) {
      const mStr = String(parsed.m).padStart(2, '0');
      const label = `${MONTH_NAMES[parsed.m - 1]} ${parsed.y}`;
      return {
        key: `${parsed.y}-${mStr}`,
        label,
        sortKey: parsed.y * 100 + parsed.m,
      };
    }
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = value.getMonth() + 1;
    return {
      key: `${y}-${String(m).padStart(2, '0')}`,
      label: `${MONTH_NAMES[m - 1]} ${y}`,
      sortKey: y * 100 + m,
    };
  }

  const str = String(value).trim();
  if (!str || str.toLowerCase() === 'n/a' || str.toLowerCase() === 'na' || str.toLowerCase() === 'none') {
    return { key: '', label: '', sortKey: 0 };
  }

  // Match YYYY-MM or YYYY/MM or YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})(?:[-/]\d{1,2})?/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    if (m >= 1 && m <= 12) {
      return {
        key: `${y}-${String(m).padStart(2, '0')}`,
        label: `${MONTH_NAMES[m - 1]} ${y}`,
        sortKey: y * 100 + m,
      };
    }
  }

  // Match MM/DD/YYYY or DD/MM/YYYY with 4-digit year
  const slashMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const y = Number(slashMatch[3]);
    const m = first > 12 ? second : first;
    if (m >= 1 && m <= 12) {
      return {
        key: `${y}-${String(m).padStart(2, '0')}`,
        label: `${MONTH_NAMES[m - 1]} ${y}`,
        sortKey: y * 100 + m,
      };
    }
  }

  // Match Month name (e.g. "Jan", "January", "Jan 2025", "Apr-2024")
  const lower = str.toLowerCase();
  for (let i = 0; i < MONTH_NAMES.length; i++) {
    if (lower.includes(MONTH_NAMES[i].toLowerCase())) {
      const yearMatch = str.match(/(\d{4})/);
      const y = yearMatch ? Number(yearMatch[1]) : 0;
      const m = i + 1;
      return {
        key: y ? `${y}-${String(m).padStart(2, '0')}` : MONTH_NAMES[i],
        label: y ? `${MONTH_NAMES[i]} ${y}` : MONTH_NAMES[i],
        sortKey: y ? y * 100 + m : m,
      };
    }
  }

  // Fallback generic Date.parse
  const dt = new Date(str);
  if (!Number.isNaN(dt.getTime())) {
    const y = dt.getFullYear();
    const m = dt.getMonth() + 1;
    return {
      key: `${y}-${String(m).padStart(2, '0')}`,
      label: `${MONTH_NAMES[m - 1]} ${y}`,
      sortKey: y * 100 + m,
    };
  }

  return { key: str, label: str, sortKey: 999999 };
}

function normalizeExitType(
  rawType: unknown,
  attrition: boolean,
  exitReason: string
): EmployeeRecord['exitType'] {
  if (!attrition) return 'Active';
  const s = String(rawType ?? '').trim().toLowerCase();
  if (s.includes('involuntary') || s.includes('terminated') || s.includes('layoff') || s.includes('fired')) {
    return 'Involuntary';
  }
  if (s.includes('voluntary') || s.includes('resign') || s.includes('quit')) {
    return 'Voluntary';
  }
  const r = exitReason.toLowerCase();
  if (
    r.includes('layoff') ||
    r.includes('restructur') ||
    r.includes('terminat') ||
    r.includes('redundan') ||
    r.includes('performance separation') ||
    r.includes('dismiss')
  ) {
    return 'Involuntary';
  }
  return 'Not Specified';
}

export async function parseHrDatasetFile(file: File): Promise<{
  records: EmployeeRecord[];
  meta: DatasetMeta;
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('The uploaded workbook contains no readable sheets.');
  }

  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });

  if (!rawRows.length) {
    throw new Error('The uploaded file is empty or has no data rows.');
  }

  const headers = Object.keys(rawRows[0]);

  const colDepartment = findColumn(headers, ['Department', 'Dept', 'Division', 'BusinessUnit', 'Team']);
  const colJobLevel = findColumn(headers, ['Job_Level', 'JobLevel', 'Role_Level', 'Level', 'Job_Role', 'Grade', 'Seniority']);
  const colLocation = findColumn(headers, ['Location', 'Office', 'City', 'Region', 'Site', 'Work_Location']);
  const colWorkMode = findColumn(headers, ['Work_Mode', 'WorkMode', 'Work_Arrangement', 'Remote_Work', 'Mode']);
  const colAttrition = findColumn(headers, ['Attrition', 'Exited', 'Left', 'Status', 'Is_Attrition', 'Turnover', 'Attrition_Flag']);
  const colExitType = findColumn(headers, ['Exit_Type', 'Attrition_Type', 'Separation_Type', 'Termination_Type', 'Voluntary_Involuntary']);
  const colExitReason = findColumn(headers, ['Exit_Reason', 'Attrition_Reason', 'Leaving_Reason', 'Reason_for_Leaving', 'Reason']);
  const colExitMonth = findColumn(headers, ['Exit_Month', 'Attrition_Month', 'Exit_Date', 'Separation_Date', 'Month', 'Date']);
  const colTenure = findColumn(headers, ['Tenure_Years', 'Tenure', 'Years_At_Company', 'YearsAtCompany', 'Service_Years']);
  const colOvertime = findColumn(headers, ['Overtime', 'OverTime', 'Works_Overtime', 'OT']);
  const colSatisfaction = findColumn(headers, ['Job_Satisfaction', 'JobSatisfaction', 'Satisfaction', 'Satisfaction_Score', 'Employee_Satisfaction']);
  const colManager = findColumn(headers, ['Manager_Rating', 'ManagerRating', 'Supervisor_Rating', 'Manager_Score']);
  const colSalary = findColumn(headers, ['Monthly_Salary', 'MonthlySalary', 'MonthlyIncome', 'Monthly_Income', 'Salary', 'Compensation']);
  const colPromo = findColumn(headers, ['Years_Since_Last_Promotion', 'YearsSinceLastPromotion', 'Years_Since_Promotion', 'Promotion_Gap']);
  const colPerf = findColumn(headers, ['Performance_Rating', 'PerformanceRating', 'Perf_Rating', 'Performance_Score']);

  if (!colAttrition && !colDepartment) {
    throw new Error(
      'Could not find recognizable HR columns (such as Department or Attrition). Please verify your Excel/CSV headers.'
    );
  }

  // Detect salary unit and rating scale from sample values
  let maxRatingObserved = 4;
  let hasInrSymbol = false;

  for (const row of rawRows.slice(0, 100)) {
    if (colSalary) {
      const sVal = String(row[colSalary] ?? '');
      if (sVal.includes('₹') || sVal.toLowerCase().includes('inr')) {
        hasInrSymbol = true;
      }
    }
    for (const c of [colSatisfaction, colManager, colPerf]) {
      if (c) {
        const num = parseNumber(row[c]);
        if (num !== null && num > maxRatingObserved) {
          maxRatingObserved = Math.ceil(num);
        }
      }
    }
  }

  const ratingScaleMax = maxRatingObserved >= 5 ? (maxRatingObserved > 5 ? 10 : 5) : 4;

  const records: EmployeeRecord[] = rawRows.map((row) => {
    const department = colDepartment && String(row[colDepartment]).trim()
      ? String(row[colDepartment]).trim()
      : 'Unassigned';

    const jobLevel = colJobLevel && String(row[colJobLevel]).trim()
      ? String(row[colJobLevel]).trim()
      : 'Unspecified';

    const location = colLocation && String(row[colLocation]).trim()
      ? String(row[colLocation]).trim()
      : 'Unspecified';

    const workMode = colWorkMode && String(row[colWorkMode]).trim()
      ? String(row[colWorkMode]).trim()
      : 'Not Specified';

    const rawAttrition = colAttrition ? parseBooleanFlag(row[colAttrition]) : null;
    const rawReasonStr = colExitReason ? String(row[colExitReason] ?? '').trim() : '';
    const rawMonth = colExitMonth ? parseMonthInfo(row[colExitMonth]) : { key: '', label: '', sortKey: 0 };

    const attrition =
      rawAttrition !== null
        ? rawAttrition
        : Boolean(
            rawReasonStr &&
              !['none', 'n/a', 'na', 'active', '-'].includes(rawReasonStr.toLowerCase())
          );

    const exitReason = attrition
      ? rawReasonStr && !['none', 'n/a', 'na', '-'].includes(rawReasonStr.toLowerCase())
        ? rawReasonStr
        : 'Not Specified'
      : 'Active Employee';

    const exitType = normalizeExitType(
      colExitType ? row[colExitType] : '',
      attrition,
      exitReason
    );

    const tenureYears = colTenure ? parseNumber(row[colTenure]) : null;
    const overtime = colOvertime ? parseBooleanFlag(row[colOvertime]) : null;
    const jobSatisfaction = colSatisfaction ? parseNumber(row[colSatisfaction]) : null;
    const managerRating = colManager ? parseNumber(row[colManager]) : null;
    const monthlySalary = colSalary ? parseNumber(row[colSalary]) : null;
    const yearsSincePromotion = colPromo ? parseNumber(row[colPromo]) : null;
    const performanceRating = colPerf ? parseNumber(row[colPerf]) : null;

    return {
      department,
      jobLevel,
      location,
      workMode,
      attrition,
      exitType,
      exitReason,
      exitMonth: attrition ? rawMonth.key : '',
      exitMonthLabel: attrition ? rawMonth.label : '',
      exitMonthSortKey: attrition ? rawMonth.sortKey : 0,
      tenureYears,
      overtime,
      jobSatisfaction,
      managerRating,
      monthlySalary,
      yearsSincePromotion,
      performanceRating,
    };
  });

  // Redact PII columns from visible column list note while reporting mapped analytical fields
  const piiKeywords = ['name', 'email', 'phone', 'mobile', 'ssn', 'aadhaar', 'pan', 'address', 'dob', 'birthdate'];
  const sanitizedHeaders = headers.filter((h) => {
    const low = h.toLowerCase();
    return !piiKeywords.some((p) => low.includes(p));
  });

  return {
    records,
    meta: {
      fileName: file.name,
      sourceType: 'uploaded',
      totalRawRows: records.length,
      loadedAt: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      detectedColumns: sanitizedHeaders,
      mappedFields: [
        { field: 'Department', matchedColumn: colDepartment },
        { field: 'Job Level', matchedColumn: colJobLevel },
        { field: 'Location', matchedColumn: colLocation },
        { field: 'Work Mode', matchedColumn: colWorkMode },
        { field: 'Attrition Status', matchedColumn: colAttrition },
        { field: 'Exit Type (Vol/Invol)', matchedColumn: colExitType },
        { field: 'Exit Reason', matchedColumn: colExitReason },
        { field: 'Exit Month', matchedColumn: colExitMonth },
        { field: 'Tenure (Years)', matchedColumn: colTenure },
        { field: 'Overtime', matchedColumn: colOvertime },
        { field: 'Job Satisfaction', matchedColumn: colSatisfaction },
        { field: 'Manager Rating', matchedColumn: colManager },
        { field: 'Monthly Salary', matchedColumn: colSalary },
        { field: 'Promotion Gap (Years)', matchedColumn: colPromo },
        { field: 'Performance Rating', matchedColumn: colPerf },
      ],
      privacyNote:
        'Any personal identifier columns (names, emails, phones, addresses) are stripped during import. Age and gender are excluded from HR recommendations.',
      salaryUnitLabel: hasInrSymbol ? '₹' : '$',
      ratingScaleMax,
    },
  };
}
