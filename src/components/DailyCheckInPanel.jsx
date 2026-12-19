import React, { useEffect, useState } from 'react';
import { Receipt, Undo2, Send, Plus, CheckCircle2 } from 'lucide-react';
import { formatBaht } from '../utils/calculator';

export default function DailyCheckInPanel({
  activePlan,
  stats,
  dailyLogs,
  resetToken,
  onLogExpense,
  onTopUp,
  onUndoLog
}) {
  const [entryMode, setEntryMode] = useState('spend'); // 'spend' | 'topup'
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [deductDay, setDeductDay] = useState(!stats.checkedInToday);
  const [lastFeedback, setLastFeedback] = useState(null);
  const [showAllLogs, setShowAllLogs] = useState(false);

  useEffect(() => {
    setEntryMode('spend');
    setAmount('');
    setNote('');
    setDeductDay(true);
    setLastFeedback(null);
    setShowAllLogs(false);
  }, [resetToken]);

  useEffect(() => {
    // Automatically uncheck "จบวันนี้แล้ว" if the user already checked in today
    setDeductDay(!stats.checkedInToday);
  }, [stats.checkedInToday]);

  useEffect(() => {
    if (dailyLogs.length === 0) {
      setLastFeedback(null);
    }
  }, [dailyLogs.length]);

  const roundedDaily = Math.max(0, Math.round(activePlan.todayBudget));
  const numericInput = Number(amount);
  const isValidAmount =
    amount !== '' &&
    Number.isFinite(numericInput) &&
    (entryMode === 'topup' ? numericInput > 0 : numericInput >= 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidAmount) return;

    if (entryMode === 'topup') {
      onTopUp({
        amount: numericInput,
        note: note.trim() || 'เติมงบค่ากินเพิ่ม'
      });
      setLastFeedback({
        type: 'positive',
        text: `เติมงบเข้าเรียบร้อย +${formatBaht(numericInput)} ฿ ระบบคำนวณงบต่อวันใหม่ให้แล้ว! ✨`
      });
      setAmount('');
      setNote('');
      return;
    }

    const diff = roundedDaily - numericInput;
    const wasMission = activePlan.hasActiveMission;
    const scheduledSave = activePlan.todaySavePerDay;

    onLogExpense({
      amount: numericInput,
      note:
        note.trim() ||
        (deductDay ? (wasMission ? 'ค่ากินช่วงภารกิจ' : 'ค่ากินประจำวัน') : 'รายจ่ายเพิ่มเติม'),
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
        text: `หักรายจ่าย ${formatBaht(numericInput)} ฿ ออกจากงบคงเหลือแล้ว (จำนวนวันที่เหลือเท่าเดิม)`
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
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="card-title">
            <Receipt size={17} color="#e86f3a" />
            เช็กอิน &amp; เติมงบ
            {stats.checkedInToday && (
              <span className="checked-today-pill">
                <CheckCircle2 size={11} />
                เช็กอินวันนี้แล้ว
              </span>
            )}
          </h2>
          <p className="card-subtitle">
            {entryMode === 'topup'
              ? 'ได้ค่าขนมเพิ่มหรือเพื่อนโอนคืน กดเติมเข้ายอดคงเหลือได้เลย'
              : activePlan.hasActiveMission
                ? 'จบวันแล้วระบบจะหักเงินเข้าภารกิจพิเศษ & ลดจำนวนวันให้เอง'
                : 'ใช้เหลืองบ → ทบไปเพิ่มวันพรุ่งนี้ให้อัตโนมัติ'}
          </p>
        </div>
      </div>

      {/* Mode Switch: Spend vs Top-Up */}
      <div className="segmented-control" role="tablist" aria-label="เลือกประเภทการบันทึก">
        <button
          type="button"
          role="tab"
          aria-selected={entryMode === 'spend'}
          className={`segment-btn ${entryMode === 'spend' ? 'active' : ''}`}
          onClick={() => {
            setEntryMode('spend');
            setAmount('');
            setNote('');
          }}
        >
          จ่ายวันนี้
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={entryMode === 'topup'}
          className={`segment-btn ${entryMode === 'topup' ? 'active segment-topup' : ''}`}
          onClick={() => {
            setEntryMode('topup');
            setAmount('');
            setNote('');
          }}
        >
          <Plus size={14} />
          เติมงบเข้า
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <label className="field-label" htmlFor="daily-spent">
          <span>
            {entryMode === 'topup' ? 'เติมเงินเข้ากี่บาท?' : 'วันนี้ใช้ค่ากินไปกี่บาท?'}
          </span>
          {entryMode === 'spend' && (
            <span className="field-helper num">
              {activePlan.hasActiveMission ? 'เป้าภารกิจวันนี้' : 'งบวันนี้'} ~{formatBaht(roundedDaily)} ฿
            </span>
          )}
        </label>
        <div className="input-wrap">
          <input
            id="daily-spent"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            className="text-input has-suffix num"
            placeholder={entryMode === 'topup' ? 'เช่น 200' : `เช่น ${roundedDaily}`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <span className="input-suffix">บาท</span>
        </div>

        <div className="quick-chips">
          {entryMode === 'topup' ? (
            [100, 200, 500, 1000].map((val) => (
              <button
                key={val}
                type="button"
                className="quick-chip quick-chip-topup num"
                onClick={() => setAmount(String(val))}
              >
                +{formatBaht(val)}฿
              </button>
            ))
          ) : (
            <>
              <button
                type="button"
                className="quick-chip num"
                onClick={() => setAmount(String(roundedDaily))}
              >
                {activePlan.hasActiveMission
                  ? `พอดีเป้า (${formatBaht(roundedDaily)}฿)`
                  : `พอดีงบ (${formatBaht(roundedDaily)}฿)`}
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
            </>
          )}
        </div>

        <div style={{ marginBottom: 10 }}>
          <input
            type="text"
            className="text-input"
            style={{ fontSize: '0.86rem', fontWeight: 500, padding: '8px 12px' }}
            placeholder={
              entryMode === 'topup'
                ? 'โน้ตสั้นๆ (ไม่บังคับ) เช่น เพื่อนโอนคืน, ค่าขนม'
                : 'โน้ตสั้นๆ (ไม่บังคับ) เช่น กะเพรา + กาแฟ'
            }
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {entryMode === 'spend' && (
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
        )}

        <button
          type="submit"
          className={`primary-btn ${entryMode === 'topup' ? 'btn-topup-submit' : ''}`}
          style={{ width: '100%' }}
          disabled={!isValidAmount}
        >
          {entryMode === 'topup' ? (
            <>
              <Plus size={16} />
              เติมงบเข้ายอดคงเหลือ
            </>
          ) : (
            <>
              <Send size={15} />
              บันทึกยอดวันนี้
            </>
          )}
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
                log.deductDay && !log.isTreat && !log.isTopUp
                  ? log.expectedDaily - log.amount
                  : null;
              return (
                <div key={log.id} className="log-item">
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, color: '#241e1a' }}>
                      {log.note} —{' '}
                      <span className={`num ${log.isTopUp ? 'log-diff-pos' : ''}`}>
                        {log.isTopUp ? '+' : ''}
                        {formatBaht(log.amount)} ฿
                      </span>
                    </div>
                    <div style={{ fontSize: '0.73rem', color: '#988e86' }}>
                      {log.timeLabel}
                      {log.isTopUp && (
                        <>
                          {' • '}
                          <span className="log-diff-pos">เติมงบเข้า</span>
                        </>
                      )}
                      {log.isTreat && (
                        <>
                          {' • '}
                          <span style={{ color: '#2a8565', fontWeight: 600 }}>
                            จากงบมื้อพิเศษที่กันไว้
                          </span>
                        </>
                      )}
                      {log.savedForTreat > 0 && (
                        <>
                          {' • '}
                          <span style={{ color: '#e86f3a', fontWeight: 600 }}>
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
