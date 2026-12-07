import { AlertTriangle, Check, Info, X } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';

const ICONS = {
  success: <Check size={18} />,
  error: <AlertTriangle size={18} />,
  info: <Info size={18} />,
};

export function ToastHost() {
  const toasts = useAppStore((s) => s.toasts);
  const dismiss = useAppStore((s) => s.dismissToast);
  return (
    <div className="toast-host" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast--${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
          <span className="toast__icon">{ICONS[t.kind]}</span>
          <span className="toast__text">{t.message}</span>
          <button type="button" className="toast__close" aria-label="Dismiss message" onClick={() => dismiss(t.id)}>
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
