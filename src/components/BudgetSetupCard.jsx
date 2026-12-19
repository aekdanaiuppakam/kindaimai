import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Calendar, ShieldCheck, Bookmark, CalendarCheck2 } from 'lucide-react';
import {
  addDaysISO,
  diffCalendarDays,
  formatBaht,
  formatThaiDateISO,
  getTodayISO,
  isValidISODate
} from '../utils/calculator';

export default function BudgetSetupCard({
  budget,
  activePlan,
  resetToken,
  onChangeBudget
}) {
  const todayISO = getTodayISO();
  const checkedInToday = budget.lastCheckedInDateISO === todayISO;

  const [paydayDate, setPaydayDate] = useState(
    isValidISODate(budget.targetEndDateISO) ? budget.targetEndDateISO : ''
  );
  const [remainingText, setRemainingText] = useState(String(budget.remainingBudget));
  const [daysText, setDaysText] = useState(String(budget.daysLeft));
  const [floorText, setFloorText] = useState(String(budget.survivalFloor));
  const [focusedField, setFocusedField] = useState(null);

  const { totalCost, isOverReserved, fullReserveAvailable } = activePlan;

  useEffect(() => {
    setPaydayDate(isValidISODate(budget.targetEndDateISO) ? budget.targetEndDateISO : '');
  }, [budget.targetEndDateISO, resetToken]);

  useEffect(() => {
    if (focusedField !== 'remainingBudget') {
      setRemainingText(String(budget.remainingBudget));
    }
  }, [budget.remainingBudget, focusedField]);

  useEffect(() => {
    if (focusedField !== 'daysLeft') {
      setDaysText(String(budget.daysLeft));
    }
  }, [budget.daysLeft, focusedField]);

  useEffect(() => {
    if (focusedField !== 'survivalFloor') {
      setFloorText(String(budget.survivalFloor));
    }
  }, [budget.survivalFloor, focusedField]);

  const handleRemainingChange = (raw) => {
    setRemainingText(raw);
    if (raw === '') {
      onChangeBudget({ ...budget, remainingBudget: 0 });
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onChangeBudget({ ...budget, remainingBudget: parsed });
    }
  };

  const handleDaysChange = (raw) => {
    setDaysText(raw);
    if (raw === '') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 1) {
      const clamped = Math.min(365, Math.floor(parsed));
      const nextEnd = addDaysISO(todayISO, clamped + (checkedInToday ? 1 : 0));
      setPaydayDate(nextEnd);
      onChangeBudget({
        ...budget,
        daysLeft: clamped,
        targetEndDateISO: nextEnd
      });
    }
  };

  const handleDaysBlur = () => {
    setFocusedField(null);
    const parsed = Number(daysText);
    const clamped =
      Number.isFinite(parsed) && parsed >= 1 ? Math.min(365, Math.floor(parsed)) : budget.daysLeft;
    setDaysText(String(clamped));
    if (clamped !== budget.daysLeft) {
      const nextEnd = addDaysISO(todayISO, clamped + (checkedInToday ? 1 : 0));
      setPaydayDate(nextEnd);
      onChangeBudget({
        ...budget,
        daysLeft: clamped,
        targetEndDateISO: nextEnd
      });
    }
  };

  const handleFloorChange = (raw) => {
    setFloorText(raw);
    if (raw === '') {
      onChangeBudget({ ...budget, survivalFloor: 0 });
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onChangeBudget({ ...budget, survivalFloor: parsed });
    }
  };

  const handlePaydayDate = (dateStr) => {
    setPaydayDate(dateStr);
    if (!isValidISODate(dateStr)) return;
    const rawDiff = diffCalendarDays(todayISO, dateStr);
    const diffDays = Math.min(365, Math.max(1, rawDiff - (checkedInToday ? 1 : 0)));
    setDaysText(String(diffDays));
    onChangeBudget({
      ...budget,
      daysLeft: diffDays,
      targetEndDateISO: dateStr
    });
  };

  const endDateLabel = isValidISODate(budget.targetEndDateISO)
    ? formatThaiDateISO(budget.targetEndDateISO)
    : null;

  return (
    <section className="card">
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="card-title">
            <SlidersHorizontal size={17} color="#e86f3a" />
            ตั้งค่างบค่ากิน
          </h2>
          <p className="card-subtitle">
            {endDateLabel ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <CalendarCheck2 size={13} color="#2a8565" />
                สิ้นรอบ {endDateLabel} • นับวันลดลงตามปฏิทินอัตโนมัติ
              </span>
            ) : (
              'ปรับตัวเลขได้ตลอด ระบบเซฟให้อัตโนมัติ'
            )}
          </p>
        </div>
      </div>

      {totalCost > 0 && !isOverReserved && (
        <div className="reserved-summary">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Bookmark size={14} />
            กันไว้ให้มื้อพิเศษ
          </span>
          <span className="num">
            {formatBaht(totalCost)} ฿ (เหลือสุทธิ {formatBaht(fullReserveAvailable)} ฿)
          </span>
        </div>
      )}

      <div className="field-grid">
        <div>
          <label className="field-label" htmlFor="remaining-budget">
            <span>เงินค่ากินที่เหลืออยู่</span>
            <span className="field-helper">ยอดรวมทั้งหมด</span>
          </label>
          <div className="input-wrap">
            <input
              id="remaining-budget"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              className="text-input has-suffix num"
              value={remainingText}
              placeholder="0"
              onFocus={() => setFocusedField('remainingBudget')}
              onBlur={() => {
                setFocusedField(null);
                setRemainingText(String(budget.remainingBudget));
              }}
              onChange={(e) => handleRemainingChange(e.target.value)}
            />
            <span className="input-suffix">บาท</span>
          </div>
        </div>

        <div className="field-row-2">
          <div>
            <label className="field-label" htmlFor="days-left">
              <span>เหลืออีกกี่วัน</span>
            </label>
            <div className="input-wrap">
              <input
                id="days-left"
                type="number"
                inputMode="numeric"
                min="1"
                max="365"
                step="1"
                className="text-input has-suffix num"
                value={daysText}
                onFocus={() => setFocusedField('daysLeft')}
                onBlur={handleDaysBlur}
                onChange={(e) => handleDaysChange(e.target.value)}
              />
              <span className="input-suffix">วัน</span>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="survival-floor">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={14} color="#2a8565" />
                งบกันตาย
              </span>
            </label>
            <div className="input-wrap">
              <input
                id="survival-floor"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                className="text-input has-suffix num"
                value={floorText}
                placeholder="0"
                onFocus={() => setFocusedField('survivalFloor')}
                onBlur={() => {
                  setFocusedField(null);
                  setFloorText(String(budget.survivalFloor));
                }}
                onChange={(e) => handleFloorChange(e.target.value)}
              />
              <span className="input-suffix">฿/วัน</span>
            </div>
          </div>
        </div>

        <div className="date-shortcut">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={14} color="#e86f3a" />
            วันเงินเดือนออก / สิ้นรอบ:
          </span>
          <input
            type="date"
            aria-label="เลือกวันเงินเดือนออก"
            min={addDaysISO(todayISO, 1)}
            value={paydayDate}
            onChange={(e) => handlePaydayDate(e.target.value)}
          />
        </div>
      </div>
    </section>
  );
}
