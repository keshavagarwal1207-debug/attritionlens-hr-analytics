import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight } from 'lucide-react';

interface LoadingSplashProps {
  visible: boolean;
  onEnter: () => void;
}

const PARTICLES = [
  { x: 12, y: 22, size: 6, color: 'bg-cyan-400', delay: 0 },
  { x: 24, y: 74, size: 8, color: 'bg-violet-400', delay: 0.4 },
  { x: 38, y: 18, size: 5, color: 'bg-blue-400', delay: 0.9 },
  { x: 54, y: 82, size: 7, color: 'bg-cyan-300', delay: 0.2 },
  { x: 68, y: 28, size: 9, color: 'bg-violet-500', delay: 0.6 },
  { x: 82, y: 66, size: 6, color: 'bg-cyan-400', delay: 1.1 },
  { x: 88, y: 20, size: 5, color: 'bg-blue-300', delay: 0.3 },
  { x: 18, y: 48, size: 4, color: 'bg-violet-300', delay: 0.8 },
  { x: 76, y: 46, size: 5, color: 'bg-cyan-300', delay: 0.5 },
];

export function LoadingSplash({ visible, onEnter }: LoadingSplashProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return;
    setProgress(0);
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setProgress(100);
      return;
    }

    const start = performance.now();
    const duration = 1200;
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(p);
      if (p < 100) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040915] text-white px-6 overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="AttritionLens Introduction"
        >
          {/* Deep Ambient Radial Gradients */}
          <div
            className="pointer-events-none absolute -top-24 left-1/4 w-[420px] h-[420px] rounded-full bg-cyan-500/18 blur-3xl animate-ambient-drift"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 right-1/4 w-[440px] h-[440px] rounded-full bg-violet-600/20 blur-3xl animate-ambient-drift"
            aria-hidden="true"
          />

          {/* Glowing Cyan & Violet Floating Particles */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {PARTICLES.map((p, idx) => (
              <motion.span
                key={idx}
                initial={{ opacity: 0.25, y: 0 }}
                animate={{ opacity: [0.25, 0.85, 0.25], y: [-10, 12, -10] }}
                transition={{
                  duration: 4.5 + (idx % 3),
                  delay: p.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  width: p.size,
                  height: p.size,
                }}
                className={`absolute rounded-full ${p.color} blur-[1px] shadow-[0_0_16px_rgba(34,211,238,0.65)]`}
              />
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex flex-col items-center text-center max-w-xl"
          >
            {/* Animated 3D Prism Logo */}
            <motion.div
              animate={{ rotateY: [-8, 8, -8], rotateX: [4, -4, 4] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
              className="relative w-24 h-24 flex items-center justify-center mb-7 perspective-1000"
            >
              <div
                className="absolute inset-0 rounded-3xl bg-gradient-to-br from-cyan-400/45 via-blue-500/35 to-violet-500/45 blur-xl animate-logo-ring"
                aria-hidden="true"
              />
              <div className="relative w-20 h-20 rounded-3xl bg-[#0A152C]/90 border border-white/20 glass-panel flex items-center justify-center shadow-[0_20px_50px_rgba(34,211,238,0.28)]">
                <svg viewBox="0 0 48 48" className="w-11 h-11" fill="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="introPrism" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#22D3EE" />
                      <stop offset="50%" stopColor="#3B82F6" />
                      <stop offset="100%" stopColor="#8B5CF6" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M24 5L40 14.5V33.5L24 43L8 33.5V14.5L24 5Z"
                    stroke="url(#introPrism)"
                    strokeWidth="2.4"
                    fill="url(#introPrism)"
                    fillOpacity="0.16"
                  />
                  <path
                    d="M24 12L33 17.5V29.5L24 35L15 29.5V17.5L24 12Z"
                    stroke="#E0F2FE"
                    strokeWidth="1.6"
                    fill="#38BDF8"
                    fillOpacity="0.24"
                  />
                  <circle cx="24" cy="23.5" r="3.8" fill="#22D3EE" />
                </svg>
              </div>
            </motion.div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight font-display bg-gradient-to-r from-white via-cyan-100 to-violet-300 bg-clip-text text-transparent">
              ATTRITIONLENS
            </h1>
            <p className="mt-2 text-sm sm:text-base font-medium text-cyan-300">
              The Intelligent HR Attrition Story Desk
            </p>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.45 }}
              className="mt-5 text-lg sm:text-2xl font-semibold text-slate-100 tracking-tight"
            >
              Turning Workforce Data into Business Decisions
            </motion.p>

            {/* Smooth Loading Bar */}
            <div className="mt-7 w-64 space-y-2">
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-tabular">
                <span>Initializing Workforce Intelligence</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-violet-500 rounded-full transition-all duration-150"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="mt-8 flex items-center gap-3">
              <button
                type="button"
                onClick={onEnter}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 via-cyan-500 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-[0_12px_32px_rgba(34,211,238,0.28)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
              >
                <span>Enter Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
