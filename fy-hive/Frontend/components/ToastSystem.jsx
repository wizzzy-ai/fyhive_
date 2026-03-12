import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import './ToastSystem.css';

const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((payload) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const toast = {
      id,
      type: payload.type || 'info',
      title: payload.title || 'Notice',
      message: payload.message || '',
      duration: Number.isFinite(payload.duration) ? payload.duration : 4200
    };

    setToasts((prev) => [toast, ...prev].slice(0, 5));

    if (toast.duration > 0) {
      window.setTimeout(() => removeToast(id), toast.duration);
    }
  }, [removeToast]);

  const api = useMemo(() => ({
    push: pushToast,
    success: (message, title = 'Success') => pushToast({ type: 'success', title, message }),
    error: (message, title = 'Error') => pushToast({ type: 'error', title, message }),
    warning: (message, title = 'Warning') => pushToast({ type: 'warning', title, message }),
    info: (message, title = 'Notice') => pushToast({ type: 'info', title, message }),
    remove: removeToast
  }), [pushToast, removeToast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] || ICONS.info;
          return (
            <div key={toast.id} className={`hive-toast ${toast.type}`} role="alert">
              <div className="hive-toast-icon">
                <Icon size={16} />
              </div>
              <div className="hive-toast-content">
                <div className="hive-toast-title">{toast.title}</div>
                <div className="hive-toast-message">{toast.message}</div>
              </div>
              <button className="hive-toast-close" onClick={() => removeToast(toast.id)} aria-label="Close notification">
                <X size={14} />
              </button>
              <div className="hive-toast-glow" />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};
