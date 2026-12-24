import { createContext, useCallback, useContext, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, kind: ToastKind = 'info') => {
      const id = nextId++;
      setToasts((prev) => [...prev.slice(-3), { id, kind, message }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4200);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed top-20 right-4 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      >
        {toasts.map((t) => {
          const Icon =
            t.kind === 'success'
              ? CheckCircle2
              : t.kind === 'error'
              ? XCircle
              : t.kind === 'warning'
              ? AlertTriangle
              : Info;
          const colors =
            t.kind === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/95 border-emerald-200 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100'
              : t.kind === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/95 border-rose-200 dark:border-rose-700 text-rose-900 dark:text-rose-100'
              : t.kind === 'warning'
              ? 'bg-amber-50 dark:bg-amber-950/95 border-amber-200 dark:border-amber-700 text-amber-900 dark:text-amber-100'
              : 'bg-white dark:bg-[#0f1b2e] border-[#cce2f2] dark:border-slate-700 text-[#0b1f3a] dark:text-slate-100';

          return (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-[0_12px_30px_-10px_rgba(11,31,58,0.22)] flex items-start gap-2.5 backdrop-blur-md ${colors}`}
            >
              <Icon className="w-4.5 h-4.5 shrink-0 mt-0.5" />
              <p className="text-[13px] font-medium leading-snug flex-1">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="opacity-60 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
