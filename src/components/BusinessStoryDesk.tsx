import { Download, Presentation, ShieldCheck, ArrowRight } from 'lucide-react';
import type { AnalyticsSummary } from '../types/hr';
import { TiltCard3D } from './TiltCard3D';

interface BusinessStoryDeskProps {
  analytics: AnalyticsSummary;
  onDownloadReport: () => void;
  onLaunchStoryMode?: () => void;
}

export function BusinessStoryDesk({
  analytics,
  onDownloadReport,
  onLaunchStoryMode,
}: BusinessStoryDeskProps) {
  const { story } = analytics;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Executive Business Story Desk
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Structured narrative linking workforce evidence to actionable HR priorities for the active filter view.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onLaunchStoryMode && (
            <button
              type="button"
              onClick={onLaunchStoryMode}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-blue-700 dark:text-cyan-300 bg-blue-50 dark:bg-cyan-500/15 hover:bg-blue-100 dark:hover:bg-cyan-500/25 border border-blue-200 dark:border-cyan-400/25 rounded-xl transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
            >
              <Presentation className="w-3.5 h-3.5" />
              <span>Launch Story Mode</span>
            </button>
          )}

          <button
            type="button"
            onClick={onDownloadReport}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 rounded-xl shadow-md shadow-blue-600/20 transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Story Report</span>
          </button>
        </div>
      </div>

      {/* Three-Pillar Narrative: Context -> Insight -> Recommended Action */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 perspective-1000">
        <TiltCard3D
          glowColor="blue"
          className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
        >
          <article className="p-5 h-full">
            <p className="text-xs font-semibold text-blue-600 dark:text-cyan-300">
              01. Context · What is happening?
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {story.context}
            </p>
          </article>
        </TiltCard3D>

        <TiltCard3D
          glowColor="cyan"
          className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
        >
          <article className="p-5 h-full">
            <p className="text-xs font-semibold text-blue-600 dark:text-cyan-300">
              02. Insight · Why is it important?
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {story.insight}
            </p>
          </article>
        </TiltCard3D>

        <TiltCard3D
          glowColor="violet"
          className="rounded-2xl border border-blue-900/20 dark:border-cyan-400/25 bg-gradient-to-br from-[#0B1F3A] via-[#10294E] to-[#1A1B4B] glass-panel shadow-md dark:shadow-[0_20px_50px_-20px_rgba(34,211,238,0.25)] text-white"
        >
          <article className="p-5 h-full">
            <p className="text-xs font-semibold text-cyan-300">
              03. Recommended Action · What should HR do next?
            </p>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-100">
              {story.recommendedActionSummary}
            </p>
          </article>
        </TiltCard3D>
      </div>

      {/* Six Key Business Questions Answered Dynamically */}
      <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel overflow-hidden shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Core Business Questions Answered
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every figure below updates automatically from the filtered dataset.
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-cyan-300 font-mono-tabular">
            {story.questions.length} analytical findings
          </span>
        </div>

        {story.questions.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Adjust or reset filters to generate answers from active employee records.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-white/10">
            {story.questions.map((item, idx) => (
              <div
                key={item.id}
                className="p-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-start hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors"
              >
                <div className="md:col-span-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
                    Question {idx + 1}
                  </p>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                    {item.question}
                  </h4>
                  <p className="mt-2 text-base font-bold text-blue-600 dark:text-cyan-300 font-mono-tabular">
                    {item.headlineMetric}
                  </p>
                </div>
                <div className="md:col-span-8">
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {item.answer}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    {item.evidenceNote}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top 3 Prioritized HR Actions */}
      {story.topThreeActions.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            First Three Actions HR Should Take
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 perspective-1000">
            {story.topThreeActions.map((action, idx) => (
              <TiltCard3D
                key={action.priority}
                glowColor={idx === 0 ? 'cyan' : idx === 1 ? 'blue' : 'violet'}
                className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/90 dark:bg-[#0D1A33]/75 glass-panel shadow-sm dark:shadow-[0_18px_40px_-20px_rgba(0,0,0,0.8)]"
              >
                <div className="p-5 flex flex-col justify-between h-full">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-blue-600 dark:text-cyan-300 font-mono-tabular">
                        {action.priority}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 truncate">
                        {action.targetArea}
                      </span>
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                      {action.title}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {action.rationale}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10 flex items-start gap-2 text-xs text-slate-800 dark:text-slate-200">
                    <ArrowRight
                      className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{action.expectedImpact}</span>
                  </div>
                </div>
              </TiltCard3D>
            ))}
          </div>
        </div>
      )}

      {/* Governance, Association vs Causation & Ethics Notice */}
      <div className="rounded-2xl border border-blue-200 dark:border-cyan-500/25 bg-blue-50/80 dark:bg-[#0A1D3B]/80 glass-panel p-4 flex items-start gap-3">
        <ShieldCheck
          className="w-5 h-5 text-blue-600 dark:text-cyan-400 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          {story.ethicsAndCausationNotice}
        </p>
      </div>
    </div>
  );
}
