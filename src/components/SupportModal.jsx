import React, { useEffect, useState } from 'react';
import { X, Coffee, ExternalLink, Sparkles, QrCode, Download } from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';

export const SUPPORT_URL = 'https://buymeacoffee.com/kindaimai';
// Flip to true once public/promptpay-qr.png is added
export const HAS_PROMPTPAY_QR = false;
export const PROMPTPAY_QR_SRC = '/promptpay-qr.png';

export default function SupportModal({ open, accessory = 'none', onClose }) {
  const [channel, setChannel] = useState(HAS_PROMPTPAY_QR ? 'promptpay' : 'bmc');

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setChannel(HAS_PROMPTPAY_QR ? 'promptpay' : 'bmc');
    }
  }, [open]);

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
          aria-label="ปิดหน้าต่างเลี้ยงกาแฟน้องส้ม"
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
          ☕ เลี้ยงกาแฟน้องส้ม
        </h2>

        <p className="auth-modal-subtitle" style={{ marginBottom: 14 }}>
          หาก <strong>กินได้มั้ย?</strong> ช่วยให้คุณวางแผนค่ากินสบายขึ้นและได้กินมื้อพิเศษแบบไม่ช็อตปลายเดือน
          สามารถแวะเลี้ยงกาแฟน้องส้มเป็นกำลังใจพัฒนาเว็บได้เลยนะเหมียว 🧡
        </p>

        {HAS_PROMPTPAY_QR && (
          <div className="segmented-control" style={{ marginBottom: 14 }} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'promptpay'}
              className={`segment-btn ${channel === 'promptpay' ? 'active' : ''}`}
              onClick={() => setChannel('promptpay')}
            >
              <QrCode size={14} />
              พร้อมเพย์ QR
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={channel === 'bmc'}
              className={`segment-btn ${channel === 'bmc' ? 'active' : ''}`}
              onClick={() => setChannel('bmc')}
            >
              <Coffee size={14} />
              Buy Me a Coffee
            </button>
          </div>
        )}

        {HAS_PROMPTPAY_QR && channel === 'promptpay' ? (
          <div className="support-qr-panel">
            <div className="support-qr-frame">
              <img
                src={PROMPTPAY_QR_SRC}
                alt="PromptPay QR สำหรับเลี้ยงกาแฟน้องส้ม"
                className="support-qr-img"
              />
            </div>
            <p className="support-qr-hint">
              สแกนผ่านแอปธนาคารได้ทุกธนาคาร (หรือกดบันทึกรูปด้านล่างเพื่อเปิดสแกนในแอปธนาคารบนมือถือ)
            </p>
            <a
              href={PROMPTPAY_QR_SRC}
              download="kindaimai-promptpay-qr.png"
              className="primary-btn support-bmc-btn"
            >
              <Download size={16} />
              <span>บันทึกรูป QR ไว้สแกนในแอปธนาคาร</span>
            </a>
          </div>
        ) : (
          <a
            href={SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="primary-btn support-bmc-btn"
            onClick={onClose}
          >
            <Coffee size={16} />
            <span>เลี้ยงกาแฟผ่าน Buy Me a Coffee</span>
            <ExternalLink size={14} />
          </a>
        )}

        <p className="auth-modal-footnote" style={{ marginTop: 12 }}>
          buymeacoffee.com/kindaimai • แค่แวะมาใช้งานและแชร์ให้เพื่อน น้องส้มก็ดีใจสุดๆ แล้วนะ! 🐱
        </p>
      </div>
    </div>
  );
}
