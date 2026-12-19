import React, { useEffect, useState } from 'react';
import { Receipt, Plus, Check } from 'lucide-react';
import { formatBaht, formatBahtFloor } from '../utils/calculator';

export default function DailyCheckInPanel({
  activePlan,
  resetToken,
  historyEditToken,
  onLogExpense,
  onTopUp
}) {
  const [entryMode, setEntryMode] = useState('spend'); // 'spend' | 'topup'
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [lastFeedback, setLastFeedback] = useState(null);

  useEffect(() => {
    setEntryMode('spend');
    setAmount('');
    setNote('');
    setLastFeedback(null);
  }, [resetToken]);

  useEffect(() => {
    setLastFeedback(null);
  }, [historyEditToken]);

  const todayQuota = Math.max(0, activePlan.todaySafeBudget);
  const spentToday = activePlan.spentToday;
  const todayRemaining = activePlan.todayRemaining;
  const isOverToday = todayRemaining < 0;

  const numericInput = Number(amount);
  const isValidAmount =
    amount !== '' && Number.isFinite(numericInput) && numericInput > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!isValidAmount) return;

    if (entryMode === 'topup') {
      onTopUp({
        amount: numericInput,
        note: note.trim() || 'เติมงบเพิ่ม'
      });
      setLastFeedback({
        type: 'positive',
        text: `เติมงบเข้า +${formatBaht(numericInput)} ฿ เรียบร้อยแล้ว ✨`
      });
      setAmount('');
      setNote('');
      return;
    }

    const nextRemainingToday = todayRemaining - numericInput;
    onLogExpense({
      amount: numericInput,
      note: note.trim() || 'รายจ่ายค่ากิน',
      expectedDaily: todayQuota
    });

    if (nextRemainingToday > 0) {
      setLastFeedback({
        type: 'positive',
        text: `บันทึก ${formatBaht(numericInput)} ฿ แล้ว • วันนี้ยังเหลืออีก ${formatBaht(nextRemainingToday)} ฿`
      });
    } else if (nextRemainingToday === 0) {
      setLastFeedback({
        type: 'positive',
        text: `บันทึก ${formatBaht(numericInput)} ฿ แล้ว • ใช้ครบงบวันนี้พอดีเป๊ะ! 👌`
      });
    } else {
      setLastFeedback({
        type: 'warning',
        text: `บันทึก ${formatBaht(numericInput)} ฿ แล้ว • เกินงบวันนี้ไป ${formatBaht(Math.abs(nextRemainingToday))} ฿ (พรุ่งนี้ระบบเฉลี่ยคืนให้อัตโนมัติ)`
      });
    }

    setAmount('');
    setNote('');
  };

  return (
    <section className="card">
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="card-title">
            <Receipt size={17} color="#e86f3a" />
            บันทึกรายจ่ายทีละมื้อ
          </h2>
          <p className="card-subtitle">
            จดง่ายๆ ทีละมื้อได้เลย ไม่ต้องกดจบวัน ระบบทบยอดข้ามเที่ยงคืนให้อัตโนมัติ
          </p>
        </div>
      </div>

      {/* Today Remaining Live Strip */}
      <div className={`today-meter-card ${isOverToday ? 'is-over' : ''}`}>
        <div className="today-meter-top">
          <span>
            {isOverToday ? 'เกินงบวันนี้ไปแล้ว' : 'เหลือใช้วันนี้'}
          </span>
          <span className="num" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            ใช้ไป {formatBaht(spentToday)} / งบ {formatBahtFloor(todayQuota)} ฿
          </span>
        </div>
        <div className={`today-meter-amount num ${isOverToday ? 'over' : ''}`}>
          {isOverToday ? `-${formatBaht(Math.abs(todayRemaining))}` : formatBaht(todayRemaining)}
          <span>฿</span>
        </div>
        <div className="today-meter-track">
          <div
            className={`today-meter-fill ${isOverToday ? 'over' : ''}`}
            style={{ width: `${activePlan.todayProgressPercent}%` }}
          />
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
          จ่ายค่ากิน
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
          <span>{entryMode === 'topup' ? 'เติมเงินเข้ากี่บาท?' : 'มื้อนี้กี่บาท?'}</span>
          <span className="field-helper">บันทึกเวลาปัจจุบันให้อัตโนมัติ</span>
        </label>
        <div className="input-wrap">
          <input
            id="daily-spent"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            className="text-input has-suffix num"
            placeholder={entryMode === 'topup' ? 'เช่น 200' : 'เช่น 45'}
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
              {[35, 50, 60, 80, 100].map((val) => (
                <button
                  key={val}
                  type="button"
                  className="quick-chip num"
                  onClick={() => setAmount(String(val))}
                >
                  {val}฿
                </button>
              ))}
              {todayRemaining > 0 && todayRemaining < todayQuota && (
                <button
                  type="button"
                  className="quick-chip num"
                  onClick={() => setAmount(String(todayRemaining))}
                >
                  พอดีที่เหลือ ({formatBaht(todayRemaining)}฿)
                </button>
              )}
            </>
          )}
        </div>

        <div style={{ marginBottom: 12 }}>
          <input
            type="text"
            className="text-input"
            style={{ fontSize: '0.88rem', fontWeight: 500, padding: '9px 13px' }}
            placeholder={
              entryMode === 'topup'
                ? 'หมายเหตุ (ไม่บังคับ) เช่น เพื่อนโอนคืน, ค่าขนม'
                : 'หมายเหตุ (ไม่บังคับ) เช่น กะเพรา, ชานม'
            }
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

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
              <Check size={16} />
              บันทึกรายจ่ายมื้อนี้
            </>
          )}
        </button>
      </form>

      {lastFeedback && (
        <div className={`feedback-banner ${lastFeedback.type}`}>{lastFeedback.text}</div>
      )}
    </section>
  );
}
