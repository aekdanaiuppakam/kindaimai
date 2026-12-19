import React, { useEffect, useState } from 'react';
import { Receipt, Undo2, Send } from 'lucide-react';
import { formatBaht } from '../utils/calculator';

export default function DailyCheckInPanel({
  activePlan,
  dailyLogs,
  resetToken,
  onLogExpense,
  onUndoLog
}) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [deductDay, setDeductDay] = useState(true);
  const [lastFeedback, setLastFeedback] = useState(null);
  const [showAllLogs, setShowAllLogs] = useState(false);

  useEffect(() => {
    setAmount('');
    setNote('');
    setDeductDay(true);
    setLastFeedback(null);
    setShowAllLogs(false);
  }, [resetToken]);

  useEffect(() => {
    if (dailyLogs.length === 0) {
      setLastFeedback(null);
    }
  }, [dailyLogs.length]);

  const roundedDaily = Math.max(0, Math.round(activePlan.todayBudget));
  const numericInput = Number(amount);
  const isValidAmount = amount !== '' && Number.isFinite(numericInput) && numericInput >= 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidAmount) return;

    const diff = roundedDaily - numericInput;
    const wasMission = activePlan.hasActiveMission;
    const scheduledSave = activePlan.todaySavePerDay;

    onLogExpense({
      amount: numericInput,
      note: note.trim() || (deductDay ? (wasMission ? 'ค่ากินช่วงภารกิจ' : 'ค่ากินประจำวัน') : 'รายจ่ายเพิ่มเติม'),
      deductDay,
      expectedDaily: roundedDaily
    });

    if (deductDay) {
      if (wasMission) {
        if (diff >= 0) {
          const extraText = diff > 0 ? ` และเหลืองบเพิ่มอีก ${formatBaht(diff)} ฿` : '';
          setLastFeedback({
            type: 'positive',
            text: `เข้าเป้าภารกิจวันนี้! หักเก็บให้มื้อพิเศษแล้ว +${formatBaht(scheduledSave)} ฿${extraText} 🎯`
          });
        } else {
          setLastFeedback({
            type: 'warning',
            text: `วันนี้เกินเป้าภารกิจไป ${formatBaht(Math.abs(diff))} ฿ ระบบคำนวณยอดเก็บวันที่เหลือให้ใหม่แล้ว`
          });
        }
      } else if (diff > 0) {
        setLastFeedback({
          type: 'positive',
          text: `เยี่ยมเลย! วันนี้ใช้ต่ำกว่างบไป ${formatBaht(diff)} ฿ ระบบทบเข้าวันถัดไปให้แล้ว 🎉`
        });
      } else if (diff === 0) {
        setLastFeedback({
          type: 'positive',
          text: 'เป๊ะมาก! ใช้พอดีงบประจำวันเลย 👌'
        });
      } else {
        setLastFeedback({
          type: 'warning',
          text: `วันนี้ใช้เกินงบไป ${formatBaht(Math.abs(diff))} ฿ ระบบเฉลี่ยงบวันที่เหลือให้ใหม่แล้ว`
        });
      }
    } else {
      setLastFeedback({
        type: 'warning',
        text: `หักรายจ่าย ${formatBaht(numericInput)} ฿ ออกจากงบคงเหลือแล้ว (จำนวนวันภารกิจและวันที่เหลือเท่าเดิม)`
      });
    }

    setAmount('');
    setNote('');
  };

  const handleUndoClick = (id) => {
    setLastFeedback(null);
    onUndoLog(id);
  };

  const visibleLogs = showAllLogs ? dailyLogs : dailyLogs.slice(0, 5);

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Receipt size={17} color="#e86f3a" />
            เช็กอินค่ากินวันนี้
          </h2>
          <p className="card-subtitle">
            {activePlan.hasActiveMission
              ? 'จบวันแล้วระบบจะหักเงินเข้าภารกิจพิเศษ & ลดจำนวนวันให้เอง'
              : 'ใช้เหลืองบ → ทบไปเพิ่มวันพรุ่งนี้ให้อัตโนมัติ'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <label className="field-label" htmlFor="daily-spent">
          <span>วันนี้ใช้ค่ากินไปกี่บาท?</span>
          <span className="field-helper num">
            {activePlan.hasActiveMission ? 'เป้าภารกิจวันนี้' : 'งบวันนี้'} ~{formatBaht(roundedDaily)} ฿
          </span>
        </label>
        <div className="input-wrap">
          <input
            id="daily-spent"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            className="text-input has-suffix num"
            placeholder={`เช่น ${roundedDaily}`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <span className="input-suffix">บาท</span>
        </div>

        <div className="quick-chips">
          <button
            type="button"
            className="quick-chip num"
            onClick={() => setAmount(String(roundedDaily))}
          >
            {activePlan.hasActiveMission ? `พอดีเป้า (${formatBaht(roundedDaily)}฿)` : `พอดีงบ (${formatBaht(roundedDaily)}฿)`}
          </button>
          {[50, 70, 100, 150].map((val) => (
            <button
              key={val}
              type="button"
              className="quick-chip num"
              onClick={() => setAmount(String(val))}
            >
              {val}฿
            </button>
          ))}
        </div>

        <div style={{ marginBottom: 10 }}>
          <input
            type="text"
            className="text-input"
            style={{ fontSize: '0.86rem', fontWeight: 500, padding: '8px 12px' }}
            placeholder="โน้ตสั้นๆ (ไม่บังคับ) เช่น กะเพรา + กาแฟ"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={deductDay}
            onChange={(e) => setDeductDay(e.target.checked)}
          />
          <span>
            {activePlan.hasActiveMission
              ? 'จบวันนี้แล้ว (ลดจำนวนวันเหลือและวันภารกิจลง 1 วัน)'
              : 'จบวันนี้แล้ว (ลดจำนวนวันเหลือลง 1 วัน)'}
          </span>
        </label>

        <button
          type="submit"
          className="primary-btn"
          style={{ width: '100%' }}
          disabled={!isValidAmount}
        >
          <Send size={16} />
          บันทึกยอดวันนี้
        </button>
      </form>

      {lastFeedback && (
        <div className={`feedback-banner ${lastFeedback.type}`}>{lastFeedback.text}</div>
      )}

      {dailyLogs.length > 0 && (
        <div style={{ marginTop: 16 }}>
          <div className="field-label" style={{ marginBottom: 8 }}>
            <span>บันทึกล่าสุด ({dailyLogs.length})</span>
            <span className="field-helper">กดย้อนกลับได้</span>
          </div>
          <div className="list-stack">
            {visibleLogs.map((log) => {
              const saved =
                log.deductDay && !log.isTreat ? log.expectedDaily - log.amount : null;
              return (
                <div key={log.id} className="log-item">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: '#1c1917' }}>
                      {log.note} — <span className="num">{formatBaht(log.amount)} ฿</span>
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#78716c' }}>
                      {log.timeLabel}
                      {log.isTreat && (
                        <>
                          {' • '}
                          <span style={{ color: '#0f766e', fontWeight: 600 }}>
                            จากงบมื้อพิเศษที่กันไว้
                          </span>
                        </>
                      )}
                      {log.savedForTreat > 0 && (
                        <>
                          {' • '}
                          <span style={{ color: '#ea580c', fontWeight: 600 }}>
                            เก็บเข้าภารกิจ +{formatBaht(log.savedForTreat)} ฿
                          </span>
                        </>
                      )}
                      {saved !== null && (
                        <>
                          {' • '}
                          <span className={saved >= 0 ? 'log-diff-pos' : 'log-diff-neg'}>
                            {saved >= 0
                              ? `ประหยัด +${formatBaht(saved)} ฿`
                              : `เกินงบ ${formatBaht(Math.abs(saved))} ฿`}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-ghost-danger"
                    title="ย้อนกลับรายการนี้"
                    onClick={() => handleUndoClick(log.id)}
                  >
                    <Undo2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>

          {dailyLogs.length > 5 && (
            <button
              type="button"
              className="text-link-btn"
              onClick={() => setShowAllLogs((prev) => !prev)}
            >
              {showAllLogs ? 'ย่อรายการ' : `ดูทั้งหมด (${dailyLogs.length} รายการ)`}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
