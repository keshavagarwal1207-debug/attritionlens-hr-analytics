import { useRef, useState } from 'react';
import { Upload, Download, RotateCcw, FileSpreadsheet, AlertCircle } from 'lucide-react';
import type { AnalyticsSummary, DatasetMeta } from '../types/hr';

interface DatasetPanelProps {
  meta: DatasetMeta;
  analytics: AnalyticsSummary;
  onUploadFile: (file: File) => Promise<void>;
  onResetToSample: () => void;
  onDownloadCsv: () => void;
  onDownloadReport: () => void;
}

export function DatasetPanel({
  meta,
  analytics,
  onUploadFile,
  onResetToSample,
  onDownloadCsv,
  onDownloadReport,
}: DatasetPanelProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleFileSelection(file: File | undefined) {
    if (!file) return;
    setErrorMsg(null);
    setIsLoading(true);
    try {
      await onUploadFile(file);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to parse the uploaded spreadsheet.'
      );
    } finally {
      setIsLoading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Dataset Management & Exports
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Upload your own Excel (.xlsx, .xls) or CSV file, inspect mapped fields, and export filtered deliverables.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onDownloadCsv}
            disabled={analytics.totalEmployees === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 bg-white dark:bg-white/[0.06] border border-slate-300 dark:border-white/15 hover:border-blue-500 dark:hover:border-cyan-400 disabled:opacity-50 rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Filtered CSV</span>
          </button>
          <button
            type="button"
            onClick={onDownloadReport}
            disabled={analytics.totalEmployees === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 disabled:opacity-50 rounded-xl shadow-md shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Story Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Upload Dropzone */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 flex flex-col justify-between shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Upload HR Dataset
              </h3>
              {meta.sourceType === 'uploaded' && (
                <button
                  type="button"
                  onClick={onResetToSample}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-cyan-300 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore 1,200-Row Sample</span>
                </button>
              )}
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFileSelection(e.dataTransfer.files[0]);
              }}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-blue-500 dark:border-cyan-400 bg-blue-50/70 dark:bg-cyan-500/10'
                  : 'border-slate-300 dark:border-white/15 hover:border-blue-400 dark:hover:border-cyan-400/50 bg-slate-50/70 dark:bg-white/[0.03]'
              }`}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => void handleFileSelection(e.target.files?.[0])}
              />
              <div className="w-10 h-10 mx-auto rounded-xl bg-blue-50 dark:bg-cyan-500/15 text-blue-600 dark:text-cyan-300 border border-blue-200 dark:border-cyan-400/25 flex items-center justify-center mb-3">
                <Upload className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                {isLoading ? 'Reading workbook...' : 'Drop HR_Attrition_Dataset.xlsx or CSV here'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Supports .xlsx, .xls, and .csv · Processed 100% locally in your browser
              </p>
            </div>

            {errorMsg && (
              <div className="mt-3 p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-500/30 flex items-start gap-2 text-xs text-red-800 dark:text-red-200">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-white/10 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
              <FileSpreadsheet className="w-4 h-4 text-blue-600 dark:text-cyan-400 shrink-0" />
              <span className="truncate">{meta.fileName}</span>
            </div>
            <p className="font-mono-tabular text-slate-500 dark:text-slate-400">
              {meta.totalRawRows.toLocaleString()} records loaded · {meta.loadedAt}
            </p>
            <p className="text-slate-500 dark:text-slate-400">{meta.privacyNote}</p>
          </div>
        </div>

        {/* Aggregated Anonymized Department Cohort Table + Column Detection */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel p-5 flex flex-col justify-between shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Aggregated Department Summary (Anonymized)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No individual employee PII is displayed · Reflects active filters
                </p>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                {analytics.departmentStats.length} groups
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3">Department</th>
                    <th className="py-2.5 px-3 text-right">Headcount</th>
                    <th className="py-2.5 px-3 text-right">Total Exits</th>
                    <th className="py-2.5 px-3 text-right">Voluntary Exits</th>
                    <th className="py-2.5 pl-3 text-right">Attrition Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/10 text-xs">
                  {analytics.departmentStats.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-slate-500 dark:text-slate-400">
                        No records match the current filter selection.
                      </td>
                    </tr>
                  ) : (
                    analytics.departmentStats.map((dept) => (
                      <tr
                        key={dept.department}
                        className="hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors"
                      >
                        <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">
                          {dept.department}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                          {dept.employees.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                          {dept.exits.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-700 dark:text-slate-300">
                          {dept.voluntaryExits.toLocaleString()}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono-tabular font-semibold text-blue-600 dark:text-cyan-300">
                          {dept.attritionRate.toFixed(1)}%
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Dynamic Column Mapping Status
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              {meta.mappedFields.map((m) => (
                <span key={m.field} className="whitespace-nowrap">
                  <strong className="text-slate-800 dark:text-slate-200 font-medium">
                    {m.field}:
                  </strong>{' '}
                  {m.matchedColumn ? (
                    <span className="font-mono-tabular text-blue-600 dark:text-cyan-300">
                      {m.matchedColumn}
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500">Not found</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
