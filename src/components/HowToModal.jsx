import React, { useEffect, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Target,
  CalendarRange,
  ShieldCheck,
  TrendingUp,
  Undo2,
  Plus,
  Cloud
} from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';

const TOTAL_SLIDES = 4;

const MOOD_PREVIEW_LIST = [
  { mood: 'happy', label: 'แฮปปี้' },
  { mood: 'mission', label: 'สู้ภารกิจ' },
  { mood: 'tight', label: 'เริ่มตึง' },
  { mood: 'sad', label: 'ซึมมาม่า' },
  { mood: 'broke', label: 'หมดงบ!' }
];

export default function HowToModal({ open, onClose, onTryShabu }) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (open) {
      setStep(0);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setStep((s) => Math.min(TOTAL_SLIDES - 1, s + 1));
      if (e.key === 'ArrowLeft') setStep((s) => Math.max(0, s - 1));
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
      aria-labelledby="howto-modal-title"
      onClick={onClose}
    >
      <div className="modal-card howto-modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="howto-top-bar">
          <span className="howto-step-pill num">
            คู่มือใช้งาน • {step + 1} / {TOTAL_SLIDES}
          </span>
          <button
            type="button"
            className="modal-close-btn howto-close-inline"
            onClick={onClose}
            aria-label="ปิดคู่มือการใช้งาน"
          >
            <X size={17} />
          </button>
        </div>

        {/* Slide Body */}
        <div className="howto-body" key={step}>
          {step === 0 && (
            <>
              <div className="howto-visual">
                <div className="howto-formula-row">
                  <div className="howto-mini-box">
                    <span className="howto-mini-label">เงินที่เหลือ</span>
                    <strong className="num">3,000 ฿</strong>
                  </div>
                  <span className="howto-op">÷</span>
                  <div className="howto-mini-box">
                    <span className="howto-mini-label">วันที่เหลือ</span>
                    <strong className="num">30 วัน</strong>
                  </div>
                  <span className="howto-op">=</span>
                  <div className="howto-mini-box highlight-safe">
                    <span className="howto-mini-label">งบต่อวัน</span>
                    <strong className="num">100 ฿</strong>
                  </div>
                </div>
                <div className="howto-floor-pill">
                  <ShieldCheck size={14} color="var(--safe)" />
                  <span>
                    <strong>งบกันตาย 60 ฿/วัน</strong> — ต่ำกว่านี้เมื่อไหร่น้องส้มจะเตือนทันที!
                  </span>
                </div>
              </div>

              <h2 id="howto-modal-title" className="howto-title">
                1. ตั้งงบค่ากินใน 10 วินาที
              </h2>
              <ul className="howto-list">
                <li>
                  กรอก <strong>เงินค่ากินที่เหลืออยู่</strong> และ <strong>จำนวนวันที่เหลือ</strong> (หรือเลือก <em>วันเงินเดือนออก</em> ระบบจะนับวันลดลงตามปฏิทินจริงให้อัตโนมัติ)
                </li>
                <li>
                  ตั้ง <strong>งบกันตาย</strong> เป็นขั้นต่ำที่กินอยู่ได้จริงต่อวัน เพื่อช่วยเช็กว่าแผนมื้อพิเศษไหนทำได้จริงหรือตึงเกินไป
                </li>
              </ul>
            </>
          )}

          {step === 1 && (
            <>
              <div className="howto-visual">
                <div className="howto-visual-caption">
                  ตัวอย่าง: งบปกติ 217 ฿/วัน • อยากกิน <strong>🍲 ชาบู 800 ฿</strong>
                </div>
                <div className="howto-compare-grid">
                  <div className="howto-mode-box mission">
                    <div className="howto-mode-head">
                      <Target size={13} color="var(--primary)" />
                      <span>เป้าภารกิจพิเศษ</span>
                    </div>
                    <div className="howto-mode-num num">83 ฿/วัน</div>
                    <div className="howto-mode-sub">
                      ประหยัดแค่ <strong>6 วัน</strong> → หลังกินเสร็จกลับมา <strong>217 ฿/วัน</strong> เหมือนเดิม
                    </div>
                  </div>
                  <div className="howto-mode-box spread">
                    <div className="howto-mode-head">
                      <CalendarRange size={13} color="var(--safe)" />
                      <span>ถัวเฉลี่ยทั้งเดือน</span>
                    </div>
                    <div className="howto-mode-num num">190 ฿/วัน</div>
                    <div className="howto-mode-sub">
                      กินได้เลยไม่ต้องรอ! แค่ลดงบเฉลี่ยลงวันละ <strong>27 ฿</strong> ตลอดรอบ
                    </div>
                  </div>
                </div>
              </div>

              <h2 id="howto-modal-title" className="howto-title">
                2. จำลองมื้อพิเศษก่อนจ่ายจริง
              </h2>
              <ul className="howto-list">
                <li>
                  จิ้มเมนูฮิตหรือลากแถบ <strong>ราคา</strong> และ <strong>อีกกี่วันอยากกิน</strong> เพื่อดูผลลัพธ์สดๆ แล้วกดล็อกโหมดที่ชอบเข้าลิสต์
                </li>
                <li>
                  <strong>ทริค:</strong> เปิดสวิตช์ <em>“มื้อนี้กินแทนงบข้าวของวันนั้น”</em> ถ้านายไม่ได้ซื้อข้าวปกติเพิ่มในวันที่กินชาบู ยอดที่ต้องเก็บจะลดลงทันที!
                </li>
              </ul>
            </>
          )}

          {step === 2 && (
            <>
              <div className="howto-visual">
                <div className="howto-checkin-flow">
                  <div className="howto-flow-step">
                    <span>งบวันนี้</span>
                    <strong className="num">100 ฿</strong>
                  </div>
                  <span className="howto-op">→</span>
                  <div className="howto-flow-step">
                    <span>ใช้จริง</span>
                    <strong className="num">80 ฿</strong>
                  </div>
                  <span className="howto-op">→</span>
                  <div className="howto-flow-step highlight-safe">
                    <span>ทบพรุ่งนี้</span>
                    <strong className="num">+20 ฿</strong>
                  </div>
                </div>
                <div className="howto-mini-tags">
                  <span>
                    <Plus size={12} color="var(--safe)" /> เติมงบเข้าได้ (เพื่อนโอนคืน/ค่าขนม)
                  </span>
                  <span>
                    <Undo2 size={12} color="var(--primary)" /> กดย้อนกลับ (Undo) ได้ทุกเมื่อ
                  </span>
                </div>
              </div>

              <h2 id="howto-modal-title" className="howto-title">
                3. จดรายจ่ายทีละมื้อ แก้ไข &amp; เติมงบได้
              </h2>
              <ul className="howto-list">
                <li>
                  ไปที่เมนู <strong>บันทึก</strong> แล้วกรอกราคาทีละมื้อได้เลย (เช่น เช้า 35฿ → กลางวัน 50฿) หมายเหตุจะใส่หรือไม่ใส่ก็ได้ ระบบจำเวลาให้เองและแสดง <strong>ยอดเหลือของวันนี้</strong> สดๆ
                </li>
                <li>
                  <strong>ไม่ต้องกดจบวัน!</strong> พอข้ามเที่ยงคืนระบบทบยอดและนับความคืบหน้าภารกิจให้อัตโนมัติ แถมกด <strong>แก้ไข/ลบ</strong> รายการย้อนหลังได้ทุกเมื่อ
                </li>
              </ul>
            </>
          )}

          {step === 3 && (
            <>
              <div className="howto-visual">
                <div className="howto-cat-lineup">
                  {MOOD_PREVIEW_LIST.map((item) => (
                    <div key={item.mood} className="howto-cat-mini">
                      <OrangeCatSvg mood={item.mood} />
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
                <div className="howto-mini-tags">
                  <span>
                    <Sparkles size={12} color="var(--primary)" /> ปลดล็อกชุดน้องส้ม + การ์ดแชร์ IG Story
                  </span>
                  <span>
                    <Cloud size={12} color="var(--safe)" /> ล็อกอิน Google ซิงก์ข้ามเครื่องฟรี
                  </span>
                </div>
              </div>

              <h2 id="howto-modal-title" className="howto-title">
                4. น้องส้ม, ของแต่งตัว &amp; ซิงก์คลาวด์
              </h2>
              <ul className="howto-list">
                <li>
                  <strong>น้องส้มเปลี่ยนอารมณ์สดๆ</strong> ตามเงินที่เหลือต่อวัน (จิ้มลูบหัวน้องรับกำลังใจได้นะ!) ยิ่งคุมงบเก่งยิ่งปลดล็อก <strong>โบว์ / แว่น / หมวกเชฟ / มงกุฎ</strong>
                </li>
                <li>
                  กด <strong>เข้าสู่ระบบด้วย Google</strong> มุมขวาบนเพื่อเก็บข้อมูลขึ้นคลาวด์ เปิดใช้งานต่อเนื่องได้ทั้งบนมือถือและคอมพิวเตอร์
                </li>
              </ul>
            </>
          )}
        </div>

        {/* Dots */}
        <div className="howto-dots" role="tablist" aria-label="หน้าคู่มือ">
          {Array.from({ length: TOTAL_SLIDES }, (_, idx) => (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={step === idx}
              aria-label={`ไปหน้าที่ ${idx + 1}`}
              className={`howto-dot ${step === idx ? 'active' : ''}`}
              onClick={() => setStep(idx)}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <div className="howto-footer">
          {step > 0 ? (
            <button
              type="button"
              className="confirm-cancel-btn howto-nav-btn"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ChevronLeft size={16} />
              ย้อนกลับ
            </button>
          ) : (
            <button
              type="button"
              className="confirm-cancel-btn howto-nav-btn"
              onClick={onClose}
            >
              ปิดคู่มือ
            </button>
          )}

          {step < TOTAL_SLIDES - 1 ? (
            <button
              type="button"
              className="primary-btn howto-nav-btn"
              onClick={() => setStep((s) => Math.min(TOTAL_SLIDES - 1, s + 1))}
            >
              ถัดไป
              <ChevronRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              className="primary-btn howto-nav-btn"
              onClick={onTryShabu}
            >
              <TrendingUp size={15} />
              ลองจำลองชาบูเลย!
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
