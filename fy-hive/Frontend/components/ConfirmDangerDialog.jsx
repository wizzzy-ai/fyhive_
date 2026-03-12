import React from 'react';
import { AlertCircle, X, Trash2 } from 'lucide-react';
import './ConfirmDangerDialog.css';

const ConfirmDangerDialog = ({
  open,
  onClose,
  onConfirm,
  title = 'Warning',
  message = 'Deleting this item is permanent and cannot be undone. Please confirm before proceeding.',
  confirmLabel = 'Confirm'
}) => {
  if (!open) return null;

  return (
    <div className="danger-overlay" onClick={onClose}>
      <div className="danger-dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="danger-header">
          <div className="danger-title">
            <AlertCircle size={20} />
            <span>{title}</span>
          </div>
          <button className="danger-close" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <div className="danger-body">
          <p>{message}</p>
        </div>
        <div className="danger-actions">
          <button className="danger-confirm" onClick={onConfirm}>
            <Trash2 size={14} />
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDangerDialog;
