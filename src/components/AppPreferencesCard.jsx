import React, { useState } from 'react';
import {
  Smartphone,
  Download,
  Bell,
  BellOff,
  CheckCircle2,
  HelpCircle,
  CalendarPlus,
  Heart
} from 'lucide-react';

export default function AppPreferencesCard({
  isStandalone,
  canInstallPwa,
  onInstallPwa,
  reminder,
  notificationPermission,
  onToggleReminder,
  onChangeReminderTime,
  onTestReminder,
  onDownloadCalendarReminder,
  onOpenSupport
}) {
  const [showIosGuide, setShowIosGuide] = useState(false);

  const isNotificationsSupported =
    typeof window !== 'undefined' && 'Notification' in window;

  return (
    <section className="card prefs-card" aria-label="ติดตั้งแอปและการแจ้งเตือน">
      <div className="card-header" style={{ marginBottom: 12 }}>
        <div>
          <h2 className="card-title">
            <Smartphone size={17} color="#e86f3a" />
            ใช้งานสะดวกเหมือนแอป
          </h2>
          <p className="card-subtitle">
            ติดตั้งลงหน้าจอมือถือเปิดได้ไวๆ และตั้งเตือนจดรายจ่ายประจำวัน
          </p>
        </div>
      </div>

      {/* PWA Install Section */}
      <div className="pref-block">
        <div className="pref-row">
          <div className="pref-info">
            <strong>ติดตั้ง “กินได้มั้ย?” ลงหน้าจอโฮม (PWA)</strong>
            <span>เปิดใช้งานเต็มจอได้ทันทีเหมือนแอปแท้ ไม่ต้องเข้าผ่านเบราว์เซอร์ทุกครั้ง</span>
          </div>

          {isStandalone ? (
            <span className="pref-status-pill safe">
              <CheckCircle2 size={13} />
              ติดตั้งแล้ว
            </span>
          ) : canInstallPwa ? (
            <button type="button" className="pref-action-btn primary" onClick={onInstallPwa}>
              <Download size={14} />
              ติดตั้งแอป
            </button>
          ) : (
            <button
              type="button"
              className="pref-action-btn"
              onClick={() => setShowIosGuide((prev) => !prev)}
            >
              <HelpCircle size={14} />
              วิธีติดตั้ง
            </button>
          )}
        </div>

        {showIosGuide && !isStandalone && !canInstallPwa && (
          <div className="pwa-guide-box">
            <div>
              <strong>iPhone / Safari:</strong> กดปุ่ม <strong>แชร์ (Share)</strong> ด้านล่าง แล้วเลือก{' '}
              <strong>“เพิ่มไปยังหน้าจอโฮม”</strong>
            </div>
            <div>
              <strong>Android / Chrome:</strong> กดปุ่มเมนู <strong>⋮</strong> มุมขวาบน แล้วเลือก{' '}
              <strong>“ติดตั้งแอป”</strong> หรือ <strong>“เพิ่มลงหน้าจอหลัก”</strong>
            </div>
          </div>
        )}
      </div>

      {/* Daily Logging Reminder Section */}
      <div className="pref-block">
        <div className="pref-row">
          <div className="pref-info">
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              {reminder.enabled ? (
                <Bell size={14} color="#e86f3a" />
              ) : (
                <BellOff size={14} color="var(--text-muted)" />
              )}
              เตือนจดรายจ่ายประจำวัน
            </strong>
            <span>
              เตือนเบาๆ ตอนเปิดเว็บหรือแอป หากวันนี้ยังไม่ได้จดค่ากินสักมื้อ
            </span>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={reminder.enabled}
            aria-label="เปิดหรือปิดการแจ้งเตือนจดรายจ่ายประจำวัน"
            className={`switch ${reminder.enabled ? 'on' : ''}`}
            onClick={onToggleReminder}
          />
        </div>

        {reminder.enabled && (
          <>
            <div className="reminder-controls">
              <label className="reminder-time-label" htmlFor="reminder-time-input">
                <span>เวลาที่อยากให้เตือน:</span>
                <input
                  id="reminder-time-input"
                  type="time"
                  className="reminder-time-input num"
                  value={reminder.time}
                  onChange={(e) => onChangeReminderTime(e.target.value)}
                />
              </label>

              <div className="reminder-btn-group">
                <button
                  type="button"
                  className="pref-action-btn"
                  onClick={onTestReminder}
                >
                  ทดสอบเตือน
                </button>
                <button
                  type="button"
                  className="pref-action-btn primary"
                  onClick={onDownloadCalendarReminder}
                  title="เพิ่มการแจ้งเตือนซ้ำทุกวันลงแอปปฏิทินมือถือ เพื่อแจ้งเตือนตรงเวลาแม้ปิดเว็บอยู่"
                >
                  <CalendarPlus size={14} />
                  เตือนผ่านปฏิทินทุกวัน
                </button>
              </div>
            </div>
            <p className="reminder-note">
              💡 แนะนำกด <strong>“เตือนผ่านปฏิทินทุกวัน”</strong> เพื่อตั้งเตือนซ้ำเวลา{' '}
              <strong className="num">{reminder.time} น.</strong> บน iPhone/Android ให้เด้งตรงเวลาแม้ปิดเว็บอยู่
            </p>
          </>
        )}

        {reminder.enabled && isNotificationsSupported && notificationPermission === 'denied' && (
          <p className="reminder-note warning">
            เบราว์เซอร์ปิดสิทธิ์การแจ้งเตือนอยู่ ระบบจะแสดงแถบเตือนภายในหน้าเว็บให้แทนนะ
          </p>
        )}
      </div>

      {/* Tasteful Support Nong Som Block */}
      {onOpenSupport && (
        <div className="pref-block pref-support-block">
          <div className="pref-row">
            <div className="pref-info">
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Heart size={14} color="#e86f3a" />
                เลี้ยงปลาทูน้องส้ม 🐟
              </strong>
              <span>
                เว็บนี้เปิดให้ใช้ฟรี 100% ไม่มีโฆษณา แวะสนับสนุนค่าเซิร์ฟเวอร์และโดเมนได้นะเหมียว
              </span>
            </div>

            <button
              type="button"
              className="pref-action-btn support"
              onClick={onOpenSupport}
            >
              🐟 เลี้ยงปลาทู
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
