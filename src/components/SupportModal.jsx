import React, { useEffect } from 'react';
import { X, Heart, ExternalLink, Sparkles } from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';

export const SUPPORT_URL = 'https://buymeacoffee.com/kindaimai';

export default function SupportModal({ open, accessory = 'none', onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      onClick={onClose}
    >
      <div className="modal-card support-modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="ปิดหน้าต่างเลี้ยงปลาทูน้องส้ม"
        >
          <X size={18} />
        </button>

        <div className="auth-cat-wrap">
          <OrangeCatSvg mood="celebrate" accessory={accessory} />
        </div>

        <span className="support-pill-tag">
          <Sparkles size={12} />
          ใช้ฟรี 100% ไม่มีโฆษณา
        </span>

        <h2 id="support-modal-title" className="auth-modal-title" style={{ marginTop: 8 }}>
          🐟 เลี้ยงปลาทูน้องส้ม
        </h2>

        <p className="auth-modal-subtitle" style={{ marginBottom: 16 }}>
          หาก <strong>กินได้มั้ย?</strong> ช่วยให้คุณวางแผนค่ากินสบายขึ้นและได้กินมื้อพิเศษแบบไม่ช็อตปลายเดือน
          สามารถแวะเลี้ยงปลาทูน้องส้มเป็นค่าดูแลเว็บและโดเมนได้เลยนะเหมียว 🧡
        </p>

        <a
          href={SUPPORT_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="primary-btn support-bmc-btn"
          onClick={onClose}
        >
          <Heart size={16} />
          <span>เลี้ยงปลาทูผ่าน Buy Me a Coffee</span>
          <ExternalLink size={14} />
        </a>

        <p className="auth-modal-footnote" style={{ marginTop: 12 }}>
          buymeacoffee.com/kindaimai • แค่แวะมาใช้งานและแชร์ให้เพื่อน น้องส้มก็ดีใจสุดๆ แล้วนะ! 🐱
        </p>
      </div>
    </div>
  );
}
