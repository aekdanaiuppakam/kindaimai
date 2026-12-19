import React, { useState } from 'react';
import { X, Cloud, ShieldCheck, AlertCircle } from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';
import { isSupabaseConfigured, signInWithGoogle } from '../lib/supabase.js';

function GoogleLogoSvg() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export default function AuthModal({ open, onClose }) {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err?.message || 'ไม่สามารถเชื่อมต่อกับ Google ได้ ลองใหม่อีกครั้งนะ');
      setLoading(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="modal-close-btn"
          onClick={onClose}
          aria-label="ปิดหน้าต่างเข้าสู่ระบบ"
        >
          <X size={18} />
        </button>

        <div className="auth-cat-wrap" aria-hidden="true">
          <OrangeCatSvg mood="happy" />
        </div>

        <h2 id="auth-modal-title" className="auth-modal-title">
          เข้าสู่ระบบ กินได้มั้ย?
        </h2>
        <p className="auth-modal-subtitle">
          ซิงก์งบค่ากิน เป้าภารกิจพิเศษ และประวัติข้ามมือถือกับคอมด้วยบัญชี Google
        </p>

        <div className="auth-perks">
          <div className="auth-perk-item">
            <Cloud size={15} color="#e86f3a" />
            <span>บันทึกข้อมูลอัตโนมัติขึ้น Supabase Cloud</span>
          </div>
          <div className="auth-perk-item">
            <ShieldCheck size={15} color="#2a8565" />
            <span>ข้อมูลส่วนตัวปลอดภัย มีสิทธิ์เข้าถึงเฉพาะบัญชีของคุณ</span>
          </div>
        </div>

        {!isSupabaseConfigured && (
          <div className="auth-setup-note">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>รอใส่ค่าเชื่อมต่อ Supabase:</strong> สร้างไฟล์ <code>.env.local</code> แล้วใส่{' '}
              <code>VITE_SUPABASE_URL</code> กับ <code>VITE_SUPABASE_ANON_KEY</code> จากนั้นรีสตาร์ทเซิร์ฟเวอร์ ปุ่ม Google Login จะพร้อมใช้งานทันที
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="over-reserved-banner" role="alert" style={{ marginTop: 10 }}>
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        <button
          type="button"
          className="google-login-btn"
          disabled={loading || !isSupabaseConfigured}
          onClick={handleGoogleLogin}
        >
          <GoogleLogoSvg />
          <span>{loading ? 'กำลังพาไปหน้าล็อกอิน Google...' : 'ดำเนินการต่อด้วย Google'}</span>
        </button>

        <p className="auth-modal-footnote">
          ถ้าเคยตั้งงบไว้ในโหมด Demo ก่อนล็อกอิน ระบบจะโอนข้อมูลขึ้นบัญชีใหม่ให้อัตโนมัติ
        </p>
      </div>
    </div>
  );
}
