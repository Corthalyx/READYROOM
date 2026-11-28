import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      className="pointer-events-none fixed bottom-20 left-3 right-3 sm:left-auto sm:right-5 z-50 flex flex-col items-end gap-2 md:bottom-5"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto flex max-w-full items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 shadow-[var(--shadow-elevated)]"
          >
            {toast.tone === 'success' && (
              <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
            )}
            {toast.tone === 'error' && (
              <AlertCircle size={16} className="shrink-0 text-rose-500" />
            )}
            {toast.tone === 'info' && (
              <Info size={16} className="shrink-0 text-[var(--accent)]" />
            )}
            <span className="text-sm font-medium text-[var(--text-primary)]">{toast.title}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label={`Dismiss ${toast.title}`}
              className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
            >
              <X size={13} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
