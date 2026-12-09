import { AnimatePresence, motion } from 'motion/react';
import { AlertTriangle, Bell, CheckCircle2, Info, X } from 'lucide-react';
import type { AppNotification } from '../types/hr';

interface NotificationCentreProps {
  open: boolean;
  onClose: () => void;
  notifications: AppNotification[];
}

export function NotificationCentre({
  open,
  onClose,
  notifications,
}: NotificationCentreProps) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-xs"
            aria-hidden="true"
          />

          <motion.aside
            initial={{ opacity: 0, x: 320 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 320 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-[#081226] border-l border-slate-200 dark:border-white/12 shadow-2xl flex flex-col"
            role="dialog"
            aria-modal="true"
            aria-label="Notification and Insight Centre"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-blue-600 dark:text-cyan-300" />
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Notification & Insight Centre
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Live data status, validation warnings, findings & exports
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-8">
                  No notifications recorded yet.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] p-3.5 flex items-start gap-3"
                  >
                    {n.severity === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    ) : n.severity === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 dark:text-cyan-400 shrink-0 mt-0.5" />
                    ) : (
                      <Info className="w-4 h-4 text-blue-600 dark:text-cyan-300 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          {n.title}
                        </p>
                        <span className="text-[10px] font-mono-tabular text-slate-400 shrink-0">
                          {n.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                        {n.message}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
