import React, { useEffect } from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';

export default function ConfirmResetModal({ open, isLoggedIn, onCancel, onConfirm }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
      onClick={onCancel}
    >
      <div className="modal-card confirm-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onCancel}
          aria-label="ปิดหน้าต่างยืนยัน"
        >
          <X size={18} />
        </button>

        <div className="confirm-icon-wrap" aria-hidden="true">
          <AlertTriangle size={26} color="#d64550" />
        </div>

        <h2 id="reset-modal-title" className="auth-modal-title">
          เริ่มรอบใหม่ / รีเซ็ตข้อมูล?
        </h2>
        <p className="auth-modal-subtitle" style={{ marginBottom: 18 }}>
          ยอดงบคงเหลือ ลิสต์มื้อพิเศษ และประวัติเช็กอินทั้งหมดจะถูกล้างกลับเป็นค่าเริ่มต้น (3,000 ฿ / 30 วัน)
          {isLoggedIn && (
            <>
              <br />
              <strong>ข้อมูลที่ซิงก์บน Supabase ของบัญชีนี้จะถูกรีเซ็ตด้วย</strong>
            </>
          )}
        </p>

        <div className="confirm-actions">
          <button type="button" className="confirm-cancel-btn" onClick={onCancel}>
            ยกเลิก
          </button>
          <button type="button" className="confirm-danger-btn" onClick={onConfirm}>
            <RotateCcw size={15} />
            ยืนยันรีเซ็ต
          </button>
        </div>
      </div>
    </div>
  );
}
