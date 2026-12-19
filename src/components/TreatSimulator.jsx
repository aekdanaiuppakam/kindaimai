import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Clock,
  CalendarRange,
  ShieldAlert,
  PlusCircle,
  ArrowRight,
  Ban,
  X,
  CheckCircle2,
  Check,
  AlertTriangle
} from 'lucide-react';
import { TREAT_PRESETS, formatBaht, formatBahtCeil, formatBahtFloor } from '../utils/calculator';

export default function TreatSimulator({
  budget,
  reservedTotal,
  treatDraft,
  simulation,
  lockMode,
  lockNotice,
  resetToken,
  onChangeDraft,
  onChangeLockMode,
  onClearTreat,
  onLockTreat
}) {
  const [costText, setCostText] = useState(String(treatDraft.cost));
  const [daysText, setDaysText] = useState(String(simulation.clampedDaysUntil));
  const [focusedField, setFocusedField] = useState(null);
  const [pendingConfirmLock, setPendingConfirmLock] = useState(false);

  useEffect(() => {
    setPendingConfirmLock(false);
  }, [treatDraft.cost, treatDraft.daysUntil, treatDraft.replaceDayMeal, lockMode, resetToken]);

  useEffect(() => {
    if (focusedField !== 'cost') {
      setCostText(String(treatDraft.cost));
    }
  }, [treatDraft.cost, focusedField]);

  useEffect(() => {
    if (focusedField !== 'daysUntil') {
      setDaysText(String(simulation.clampedDaysUntil));
    }
  }, [simulation.clampedDaysUntil, focusedField]);

  useEffect(() => {
    setCostText(String(treatDraft.cost));
    setDaysText(String(simulation.clampedDaysUntil));
  }, [resetToken]); // eslint-disable-line react-hooks/exhaustive-deps

  const displayName = treatDraft.name.trim() || 'มื้อพิเศษ';
  const hasAnyDraft =
    treatDraft.cost > 0 || treatDraft.name.trim() !== '' || Boolean(treatDraft.replaceDayMeal);
  const isNoTreatSelected = !hasAnyDraft;

  const maxSliderPrice = Math.max(
    1000,
    Math.min(5000, Math.ceil(simulation.availableBudget / 100) * 100 || 1000)
  );
  const maxBarScale = Math.max(
    simulation.baseDailyBudget,
    simulation.countdown.dailyBudget,
    simulation.spread.dailyBudget,
    budget.survivalFloor,
    100
  );

  const floorPercent = Math.min(100, (budget.survivalFloor / maxBarScale) * 100);
  const countdownPercent = Math.max(
    0,
    Math.min(100, (simulation.countdown.dailyBudget / maxBarScale) * 100)
  );
  const spreadPercent = Math.max(
    0,
    Math.min(100, (simulation.spread.dailyBudget / maxBarScale) * 100)
  );
  const basePercent = Math.max(
    0,
    Math.min(100, (simulation.baseDailyBudget / maxBarScale) * 100)
  );

  const handleSelectPreset = (preset) => {
    const isAlreadyActive =
      treatDraft.name === preset.name &&
      Number(treatDraft.cost) === preset.price &&
      treatDraft.emoji === preset.emoji;
    if (isAlreadyActive) {
      onClearTreat();
      return;
    }
    onChangeDraft({
      ...treatDraft,
      emoji: preset.emoji,
      name: preset.name,
      cost: preset.price
    });
  };

  const handleCostChange = (raw) => {
    setCostText(raw);
    if (raw === '') {
      onChangeDraft({ ...treatDraft, cost: 0 });
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onChangeDraft({ ...treatDraft, cost: parsed });
    }
  };

  const handleDaysChange = (raw) => {
    setDaysText(raw);
    if (raw === '') return;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 1) {
      const clamped = Math.min(simulation.maxSavingWindow, Math.floor(parsed));
      onChangeDraft({ ...treatDraft, daysUntil: clamped });
    }
  };

  const handleDaysBlur = () => {
    setFocusedField(null);
    const parsed = Number(daysText);
    const clamped =
      Number.isFinite(parsed) && parsed >= 1
        ? Math.min(simulation.maxSavingWindow, Math.floor(parsed))
        : simulation.clampedDaysUntil;
    setDaysText(String(clamped));
    if (clamped !== treatDraft.daysUntil) {
      onChangeDraft({ ...treatDraft, daysUntil: clamped });
    }
  };

  const canAdjustDays = simulation.hasTreat && simulation.maxSavingWindow > 1;
  const isCountdownSelected = lockMode !== 'spread';
  const activeLockGuard = isCountdownSelected
    ? simulation.countdown.lockGuard
    : simulation.spread.lockGuard;
  const activeDailySafe = isCountdownSelected
    ? simulation.countdown.dailySafe
    : simulation.spread.dailySafe;
  const recommendedSafePrice = isCountdownSelected
    ? simulation.maxSafeTreatForDays
    : simulation.maxSafeTreatCycle;
  const isLockBlocked = !simulation.hasTreat || activeLockGuard === 'blocked';
  const requiresConfirm = simulation.hasTreat && activeLockGuard === 'confirm';

  const handlePrimaryLockClick = () => {
    if (isLockBlocked) return;
    if (requiresConfirm && !pendingConfirmLock) {
      setPendingConfirmLock(true);
      return;
    }
    setPendingConfirmLock(false);
    onLockTreat();
  };

  const priceFillPct = Math.min(100, Math.max(0, (Math.min(treatDraft.cost, maxSliderPrice) / maxSliderPrice) * 100));
  const daysMax = Math.max(2, simulation.maxSavingWindow);
  const daysFillPct = canAdjustDays
    ? Math.min(100, Math.max(0, ((simulation.clampedDaysUntil - 1) / (daysMax - 1)) * 100))
    : 0;

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Sparkles size={19} color="#ea580c" />
            จำลองมื้อพิเศษ — "ถ้าอยากกิน จะเหลือวันละเท่าไหร่?"
          </h2>
          <p className="card-subtitle">
            เลือกเมนูฮิตหรือเลื่อนแถบราคาและจำนวนวัน • กดเลือกการ์ดโหมดที่อยากล็อกได้
          </p>
        </div>

        {hasAnyDraft && (
          <button
            type="button"
            className="clear-treat-btn"
            onClick={onClearTreat}
            title="ล้างมื้อพิเศษที่กำลังจำลองอยู่"
          >
            <X size={14} />
            ล้างมื้อพิเศษ
          </button>
        )}
      </div>

      {lockNotice && (
        <div className="feedback-banner positive notice-inline" role="status">
          <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
          <span>{lockNotice}</span>
        </div>
      )}

      {/* Quick Presets */}
      <div className="preset-row" role="group" aria-label="เมนูยอดนิยม">
        <button
          type="button"
          className={`preset-chip preset-chip-none ${isNoTreatSelected ? 'active' : ''}`}
          aria-pressed={isNoTreatSelected}
          onClick={onClearTreat}
        >
          <Ban size={14} />
          <span>ไม่มีมื้อพิเศษ</span>
          <span className="chip-price num">0฿</span>
        </button>

        {TREAT_PRESETS.map((preset) => {
          const isActive =
            treatDraft.name === preset.name &&
            Number(treatDraft.cost) === preset.price &&
            treatDraft.emoji === preset.emoji;
          return (
            <button
              key={preset.id}
              type="button"
              className={`preset-chip ${isActive ? 'active' : ''}`}
              aria-pressed={isActive}
              onClick={() => handleSelectPreset(preset)}
            >
              <span>{preset.emoji}</span>
              <span>{preset.name}</span>
              <span className="chip-price num">{formatBaht(preset.price)}฿</span>
            </button>
          );
        })}
      </div>

      {/* Custom Name Input */}
      <div style={{ marginBottom: 14 }}>
        <label className="field-label" htmlFor="treat-name">
          <span>ชื่อของที่อยากกิน</span>
          <span className="field-helper">พิมพ์แก้เองได้ หรือเว้นว่างถ้าไม่มีมื้อพิเศษ</span>
        </label>
        <input
          id="treat-name"
          type="text"
          className="text-input"
          value={treatDraft.name}
          placeholder="เช่น ชาบู, ปิ้งย่าง, เค้กวันเกิด"
          onChange={(e) => onChangeDraft({ ...treatDraft, name: e.target.value })}
        />
      </div>

      {/* Sliders */}
      <div className="sim-controls">
        <div className="slider-block">
          <div className="slider-top">
            <span className="field-label" style={{ marginBottom: 0 }}>
              ราคามื้อนี้
            </span>
            <div className="slider-value-box">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                aria-label="ราคามื้อพิเศษ"
                className="slider-inline-input num"
                value={costText}
                placeholder="0"
                onFocus={() => setFocusedField('cost')}
                onBlur={() => {
                  setFocusedField(null);
                  setCostText(String(treatDraft.cost));
                }}
                onChange={(e) => handleCostChange(e.target.value)}
              />
              <span style={{ fontSize: '0.8rem', color: '#9a9088', fontWeight: 600 }}>฿</span>
            </div>
          </div>
          <input
            type="range"
            className="range-slider"
            style={{ '--slider-fill': `${priceFillPct}%` }}
            min="0"
            max={maxSliderPrice}
            step="10"
            value={Math.min(treatDraft.cost, maxSliderPrice)}
            onChange={(e) =>
              onChangeDraft({ ...treatDraft, cost: Number(e.target.value) })
            }
          />
          <div className="range-scale num">
            <span>0 ฿ (ไม่มี)</span>
            <span>{formatBaht(maxSliderPrice)} ฿</span>
          </div>
        </div>

        <div className={`slider-block ${!canAdjustDays ? 'slider-disabled' : ''}`}>
          <div className="slider-top">
            <span className="field-label" style={{ marginBottom: 0 }}>
              อีกกี่วันอยากกิน?
            </span>
            <div className="slider-value-box">
              <input
                type="number"
                inputMode="numeric"
                min="1"
                max={simulation.maxSavingWindow}
                step="1"
                disabled={!canAdjustDays}
                aria-label="จำนวนวันก่อนกิน"
                className="slider-inline-input num"
                value={daysText}
                onFocus={() => setFocusedField('daysUntil')}
                onBlur={handleDaysBlur}
                onChange={(e) => handleDaysChange(e.target.value)}
              />
              <span style={{ fontSize: '0.8rem', color: '#9a9088', fontWeight: 600 }}>วัน</span>
            </div>
          </div>
          <input
            type="range"
            className="range-slider"
            style={{ '--slider-fill': `${daysFillPct}%` }}
            min="1"
            max={daysMax}
            step="1"
            disabled={!canAdjustDays}
            value={simulation.clampedDaysUntil}
            onChange={(e) =>
              onChangeDraft({ ...treatDraft, daysUntil: Number(e.target.value) })
            }
          />
          <div className="range-scale">
            {!simulation.hasTreat ? (
              <span>เลือกมื้อพิเศษก่อนเพื่อปรับจำนวนวัน</span>
            ) : simulation.maxSavingWindow <= 1 ? (
              <span>เหลือช่วงเก็บเงินได้ 1 วัน (สูงสุดของรอบนี้)</span>
            ) : (
              <>
                <span>พรุ่งนี้ (1 วัน)</span>
                <span>
                  ตรงกับ {simulation.countdown.targetDateLabel} (สูงสุด {simulation.maxSavingWindow} วัน)
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Replace Day Meal Toggle */}
      <button
        type="button"
        className={`toggle-bar ${!simulation.hasTreat ? 'toggle-bar-disabled' : ''}`}
        role="switch"
        disabled={!simulation.hasTreat}
        aria-checked={simulation.effectiveReplace}
        onClick={() =>
          onChangeDraft({
            ...treatDraft,
            replaceDayMeal: !treatDraft.replaceDayMeal
          })
        }
      >
        <div className="toggle-text">
          <span className="toggle-title">
            มื้อนี้กินแทนงบข้าวของวันนั้นเลย
          </span>
          <span className="toggle-desc">
            {!simulation.hasTreat
              ? 'เปิดใช้ได้เมื่อเลือกเมนูหรือใส่ราคามื้อพิเศษมากกว่า 0 บาท'
              : simulation.effectiveReplace
                ? `หักงบปกติของวันนั้นออก ${formatBaht(simulation.savedByReplacingMeal)} ฿ → ต้องเก็บเพิ่มแค่ ${formatBaht(simulation.effectiveCost)} ฿`
                : `ตอนนี้คิดเต็มราคา ${formatBaht(treatDraft.cost)} ฿ — เปิดปุ่มนี้ถ้าวันที่กิน${displayName}ไม่ต้องซื้อข้าวปกติเพิ่ม`}
          </span>
        </div>
        <div className={`switch ${simulation.effectiveReplace ? 'on' : ''}`}>
          <div className="switch-knob" />
        </div>
      </button>

      {/* No Special Meal State vs 3 Mode Comparison Cards */}
      {!simulation.hasTreat ? (
        <div className="no-treat-panel">
          <div className="no-treat-icon" aria-hidden="true">
            <Ban size={22} />
          </div>
          <div className="no-treat-body">
            <h3 className="no-treat-title">
              {treatDraft.name.trim()
                ? `ใส่ราคาสำหรับ "${treatDraft.name.trim()}" เพื่อเริ่มคำนวณ`
                : 'ตอนนี้ไม่มีมื้อพิเศษที่กำลังจำลองอยู่'}
            </h3>
            <p className="no-treat-desc">
              งบปกติสำหรับคำนวณมื้อพิเศษเพิ่มคือ{' '}
              <strong className="num">{formatBaht(simulation.baseDailyBudget)} ฿/วัน</strong>
              {reservedTotal > 0 && (
                <>
                  {' '}(หลังกันเงินในลิสต์แล้ว{' '}
                  <span className="num">{formatBaht(reservedTotal)} ฿</span>)
                </>
              )}
            </p>
            <p className="no-treat-hint">
              กดเลือกเมนูฮิตด้านบน หรือเลื่อนแถบราคาเพื่อจำลองมื้อพิเศษใหม่
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="modes-grid" role="radiogroup" aria-label="เลือกโหมดที่จะล็อก">
            {/* Mode 1: Countdown (Mission) */}
            <article
              className={`mode-card selectable ${isCountdownSelected ? 'selected' : ''}`}
              role="radio"
              tabIndex={0}
              aria-checked={isCountdownSelected}
              onClick={() => onChangeLockMode('countdown')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onChangeLockMode('countdown');
                }
              }}
            >
              <div>
                <div className="mode-header">
                  <span className="mode-tag">
                    <Clock size={14} color="#0f766e" />
                    เป้าภารกิจพิเศษ
                  </span>
                  <span className={`status-pill ${simulation.countdown.status.level}`}>
                    {simulation.countdown.status.badgeText}
                  </span>
                </div>

                <div
                  className={`mode-big-num num ${simulation.countdown.status.level}`}
                  style={{ marginTop: 10 }}
                >
                  {formatBahtFloor(simulation.countdown.dailySafe)}
                  <span className="mode-unit">฿ / วัน</span>
                </div>

                <p className="mode-detail" style={{ marginTop: 6 }}>
                  {simulation.effectiveReplace && budget.daysLeft === 1 ? (
                    <>
                      มื้อนี้กินแทนงบวันสุดท้ายทั้งหมด →{' '}
                      {simulation.countdown.dailySafe >= 0 ? (
                        <>เหลือเงินทอนกลับ <strong className="num">{formatBahtFloor(simulation.countdown.dailySafe)} ฿</strong></>
                      ) : (
                        <>เกินงบอยู่ <strong className="num">{formatBahtCeil(Math.abs(simulation.countdown.dailyBudget))} ฿</strong></>
                      )}
                    </>
                  ) : (
                    <>
                      ช่วง <strong>{simulation.countdown.savingDays} วันนี้</strong> หักเก็บวันละ{' '}
                      <strong className="num">{formatBahtCeil(simulation.countdown.savePerDay)} ฿</strong>{' '}
                      เพื่อกิน{displayName}วันที่ {simulation.countdown.targetDateLabel}
                    </>
                  )}
                </p>
              </div>

              <div>
                <div className="mode-meta">
                  {simulation.countdown.normalAfterDays > 0
                    ? `หลังกินเสร็จ อีก ${simulation.countdown.normalAfterDays} วันกลับมาใช้วันละ ${formatBahtFloor(simulation.countdown.normalDailySafe)} ฿`
                    : 'ครบกำหนดพอดีกับวันสุดท้ายของรอบงบนี้'}
                </div>

                <div className={`mode-select-pill ${isCountdownSelected ? 'on' : ''}`}>
                  {isCountdownSelected ? (
                    <>
                      <Check size={13} />
                      เลือกโหมดนี้ไว้แล้ว
                    </>
                  ) : (
                    'คลิกเพื่อล็อกเป็นภารกิจพิเศษ'
                  )}
                </div>

                {simulation.countdown.dailyBudget < budget.survivalFloor &&
                  simulation.smart.fitsThisCycle &&
                  simulation.smart.recommendedDays &&
                  simulation.smart.recommendedDays !== simulation.clampedDaysUntil && (
                    <button
                      type="button"
                      className="mini-action-btn"
                      style={{ marginTop: 8 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onChangeLockMode('countdown');
                        onChangeDraft({
                          ...treatDraft,
                          daysUntil: simulation.smart.recommendedDays
                        });
                      }}
                    >
                      ปรับเป็นรอ {simulation.smart.recommendedDays} วัน (ไม่ต่ำกว่างบกันตาย)
                    </button>
                  )}
              </div>
            </article>

            {/* Mode 2: Spread */}
            <article
              className={`mode-card selectable ${!isCountdownSelected ? 'selected' : ''}`}
              role="radio"
              tabIndex={0}
              aria-checked={!isCountdownSelected}
              onClick={() => onChangeLockMode('spread')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onChangeLockMode('spread');
                }
              }}
            >
              <div>
                <div className="mode-header">
                  <span className="mode-tag">
                    <CalendarRange size={14} color="#0f766e" />
                    โหมดถัวทั้งเดือน
                  </span>
                  <span className={`status-pill ${simulation.spread.status.level}`}>
                    {simulation.spread.status.badgeText}
                  </span>
                </div>

                {simulation.spread.noOtherDaysLeft ? (
                  <>
                    <div
                      className={`mode-big-num num ${simulation.spread.status.level}`}
                      style={{ marginTop: 10 }}
                    >
                      {formatBaht(simulation.spread.dailyBudget)}
                      <span className="mode-unit">฿ เหลือ</span>
                    </div>
                    <p className="mode-detail" style={{ marginTop: 6 }}>
                      วันนี้เป็นวันสุดท้ายของรอบและกินแทนงบทั้งวัน จึงไม่มีวันอื่นให้เฉลี่ยเพิ่ม
                    </p>
                  </>
                ) : (
                  <>
                    <div
                      className={`mode-big-num num ${simulation.spread.status.level}`}
                      style={{ marginTop: 10 }}
                    >
                      {formatBahtFloor(simulation.spread.dailySafe)}
                      <span className="mode-unit">฿ / วัน</span>
                    </div>

                    <p className="mode-detail" style={{ marginTop: 6 }}>
                      {simulation.spread.dailySafe < 0 ? (
                        <>
                          ⚠️ มื้อนี้เกินงบคงเหลือทั้งหมด ทำให้ติดลบ{' '}
                          <strong className="num">
                            -{formatBahtCeil(Math.abs(simulation.spread.dailyBudget))} ฿/วัน
                          </strong>{' '}
                          ไม่สามารถถัวเฉลี่ยได้
                        </>
                      ) : simulation.spread.lockGuard === 'confirm' ? (
                        <>
                          ⚠️ มื้อนี้จะทำให้งบเหลือเพียง{' '}
                          <strong className="num">
                            {formatBahtFloor(simulation.spread.dailySafe)} ฿/วัน
                          </strong>{' '}
                          ต่ำกว่างบขั้นต่ำที่ตั้งไว้ ({formatBaht(budget.survivalFloor)} ฿)
                          {simulation.maxSafeTreatCycle > 0
                            ? ` แนะนำลดราคามื้อนี้เหลือไม่เกิน ${formatBaht(simulation.maxSafeTreatCycle)} ฿ นะเหมียว`
                            : ' แนะนำลดราคาหรือรอรอบถัดไปนะเหมียว'}
                        </>
                      ) : simulation.spread.extraPerDay > 0 ? (
                        <>
                          ถูกกว่างบต่อวันปกติ! เหลืองบเพิ่มวันละ{' '}
                          <strong className="num">+{formatBahtFloor(simulation.spread.extraPerDay)} ฿</strong>{' '}
                          ตลอด {simulation.spread.spreadDaysCount} วันที่เหลือ
                        </>
                      ) : (
                        <>
                          กินได้เลยไม่ต้องรอ! เฉลี่ยลดงบลงวันละ{' '}
                          <strong className="num">{formatBahtCeil(simulation.spread.diffPerDay)} ฿</strong>{' '}
                          ตลอด {simulation.spread.spreadDaysCount} วันที่เหลือ
                          {simulation.spread.hasFraction && (
                            <span className="exact-rate-note num">
                              {' '}(ค่าจริง ~{formatBaht(simulation.spread.dailyBudget, true)} ฿ • ปัดลงกันงบขาด)
                            </span>
                          )}
                        </>
                      )}
                    </p>
                  </>
                )}
              </div>

              <div>
                <div className="mode-meta">{simulation.spread.status.hint}</div>
                <div className={`mode-select-pill ${!isCountdownSelected ? 'on' : ''}`}>
                  {!isCountdownSelected ? (
                    <>
                      <Check size={13} />
                      เลือกโหมดนี้ไว้แล้ว
                    </>
                  ) : (
                    'คลิกเพื่อล็อกแบบถัวทั้งเดือน'
                  )}
                </div>
              </div>
            </article>

            {/* Mode 3: Smart Survival */}
            <article className="mode-card">
              <div>
                <div className="mode-header">
                  <span className="mode-tag">
                    <ShieldAlert size={14} color="#ea580c" />
                    แผนงบกันตาย
                  </span>
                  <span
                    className={`status-pill ${
                      simulation.smart.fitsThisCycle ? 'comfortable' : 'danger'
                    }`}
                  >
                    {simulation.smart.fitsThisCycle ? 'ทำได้จริง' : 'เกินรอบนี้'}
                  </span>
                </div>

                {simulation.smart.recommendedDays ? (
                  <div className="mode-big-num num" style={{ marginTop: 10 }}>
                    รอ {simulation.smart.recommendedDays}
                    <span className="mode-unit">วัน</span>
                  </div>
                ) : (
                  <div className="mode-big-num danger" style={{ marginTop: 10, fontSize: '1.35rem' }}>
                    ยังไม่แนะนำ
                  </div>
                )}

                <p className="mode-detail" style={{ marginTop: 6 }}>
                  {simulation.smart.message}
                </p>
              </div>

              <div>
                {simulation.smart.fitsThisCycle && simulation.smart.recommendedDays ? (
                  <button
                    type="button"
                    className="mini-action-btn"
                    onClick={() => {
                      onChangeLockMode('countdown');
                      onChangeDraft({
                        ...treatDraft,
                        daysUntil: simulation.smart.recommendedDays
                      });
                    }}
                  >
                    ใช้แผนนี้ (รอ {simulation.smart.recommendedDays} วัน — {simulation.smart.targetDateLabel})
                  </button>
                ) : (
                  <div className="mode-meta">
                    อ้างอิงจากงบกันตาย {formatBaht(budget.survivalFloor)} ฿/วัน
                  </div>
                )}
              </div>
            </article>
          </div>

          {/* Visual Bar Comparison */}
          <div className="timeline-box">
            <div className="timeline-header">
              <span>เปรียบเทียบงบต่อวันแบบเห็นภาพ</span>
              <span style={{ fontSize: '0.75rem', color: '#78716c' }}>
                {budget.survivalFloor > 0
                  ? `เส้นขีดดำ = งบกันตาย (${formatBaht(budget.survivalFloor)} ฿)`
                  : 'ยังไม่ได้ตั้งงบกันตาย (0 ฿)'}
              </span>
            </div>
            <div className="timeline-bars">
              <div className="bar-row">
                <span className="bar-label">งบปกติตอนนี้</span>
                <div className="bar-track">
                  <div className="bar-fill base" style={{ width: `${basePercent}%` }} />
                  {budget.survivalFloor > 0 && (
                    <div className="bar-floor-marker" style={{ left: `${floorPercent}%` }} />
                  )}
                </div>
                <span className="bar-val num">{formatBahtFloor(simulation.baseDailySafe)} ฿</span>
              </div>

              <div className="bar-row">
                <span className="bar-label">เป้าภารกิจ ({simulation.countdown.savingDays} วัน)</span>
                <div className="bar-track">
                  <div
                    className={`bar-fill ${simulation.countdown.status.level}`}
                    style={{ width: `${countdownPercent}%` }}
                  />
                  {budget.survivalFloor > 0 && (
                    <div className="bar-floor-marker" style={{ left: `${floorPercent}%` }} />
                  )}
                </div>
                <span className="bar-val num">{formatBahtFloor(simulation.countdown.dailySafe)} ฿</span>
              </div>

              {!simulation.spread.noOtherDaysLeft && (
                <div className="bar-row">
                  <span className="bar-label">ถัวเฉลี่ยทั้งเดือน</span>
                  <div className="bar-track">
                    <div
                      className={`bar-fill ${simulation.spread.status.level}`}
                      style={{ width: `${spreadPercent}%` }}
                    />
                    {budget.survivalFloor > 0 && (
                      <div className="bar-floor-marker" style={{ left: `${floorPercent}%` }} />
                    )}
                  </div>
                  <span className="bar-val num">{formatBahtFloor(simulation.spread.dailySafe)} ฿</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Blocked Negative Plan Recovery Box */}
      {simulation.hasTreat && activeLockGuard === 'blocked' && (
        <div className="lock-guard-box is-blocked" role="alert">
          <div className="lock-guard-head">
            <AlertTriangle size={16} />
            <strong>
              {!simulation.canAffordAtAll
                ? `งบคงเหลือไม่พอสำหรับมื้อนี้ (${formatBahtFloor(simulation.availableBudget)} ฿)`
                : `แผนนี้ทำให้งบติดลบ (${formatBahtFloor(activeDailySafe)} ฿/วัน) จึงล็อกไม่ได้`}
            </strong>
          </div>
          <p className="lock-guard-desc">
            เลือกทางเลือกที่ทำได้จริงด้านล่าง เพื่อให้ระบบปรับแผนให้อัตโนมัติทันที:
          </p>
          <div className="lock-guard-actions">
            {simulation.smart.fitsThisCycle && simulation.smart.recommendedDays && (
              <button
                type="button"
                className="guard-fix-btn"
                onClick={() => {
                  onChangeLockMode('countdown');
                  onChangeDraft({ ...treatDraft, daysUntil: simulation.smart.recommendedDays });
                }}
              >
                เลื่อนเป็นรอ {simulation.smart.recommendedDays} วัน (ไม่ต่ำกว่างบกันตาย)
              </button>
            )}
            {simulation.maxSafeTreatCycle > 0 && (
              <button
                type="button"
                className="guard-fix-btn"
                onClick={() => {
                  onChangeLockMode('spread');
                  onChangeDraft({ ...treatDraft, cost: simulation.maxSafeTreatCycle });
                }}
              >
                ลดราคาเป็น {formatBaht(simulation.maxSafeTreatCycle)} ฿ + ถัวทั้งเดือน ({formatBaht(budget.survivalFloor)} ฿/วัน)
              </button>
            )}
            {isCountdownSelected &&
              simulation.maxSafeTreatForDays > 0 &&
              simulation.maxSafeTreatForDays < treatDraft.cost && (
                <button
                  type="button"
                  className="guard-fix-btn"
                  onClick={() => {
                    onChangeLockMode('countdown');
                    onChangeDraft({ ...treatDraft, cost: simulation.maxSafeTreatForDays });
                  }}
                >
                  ลดราคาเป็น {formatBaht(simulation.maxSafeTreatForDays)} ฿ (กินใน {simulation.clampedDaysUntil} วันได้)
                </button>
              )}
            {isCountdownSelected && simulation.spread.dailySafe >= 0 && (
              <button
                type="button"
                className="guard-fix-btn secondary"
                onClick={() => onChangeLockMode('spread')}
              >
                สลับดูโหมดถัวทั้งเดือน ({formatBahtFloor(simulation.spread.dailySafe)} ฿/วัน)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Below-Survival-Floor 2-Step Confirmation Box */}
      {pendingConfirmLock && requiresConfirm && (
        <div className="lock-guard-box is-confirm" role="alertdialog" aria-label="ยืนยันล็อกแผนต่ำกว่างบกันตาย">
          <div className="lock-guard-head">
            <AlertTriangle size={16} />
            <strong>ยืนยันล็อกแผนที่ต่ำกว่างบกันตาย?</strong>
          </div>
          <p className="lock-guard-desc">
            แผนนี้จะทำให้งบเหลือเพียง{' '}
            <strong className="num">{formatBahtFloor(activeDailySafe)} ฿/วัน</strong>{' '}
            ซึ่งต่ำกว่างบกันตายที่คุณตั้งไว้ ({formatBaht(budget.survivalFloor)} ฿/วัน)
            {recommendedSafePrice > 0 && (
              <>
                {' '}แนะนำลดราคามื้อนี้ไม่เกิน{' '}
                <strong className="num">{formatBaht(recommendedSafePrice)} ฿</strong> นะเหมียว
              </>
            )}
          </p>
          <div className="lock-guard-actions">
            {recommendedSafePrice > 0 && (
              <button
                type="button"
                className="guard-fix-btn"
                onClick={() => {
                  setPendingConfirmLock(false);
                  onChangeDraft({ ...treatDraft, cost: recommendedSafePrice });
                }}
              >
                ปรับเป็น {formatBaht(recommendedSafePrice)} ฿ แทน (ปลอดภัย)
              </button>
            )}
            <button
              type="button"
              className="guard-fix-btn secondary"
              onClick={() => setPendingConfirmLock(false)}
            >
              ยกเลิก
            </button>
            <button
              type="button"
              className="guard-fix-btn danger"
              onClick={handlePrimaryLockClick}
            >
              ยืนยันล็อกแผนนี้เลย
            </button>
          </div>
        </div>
      )}

      {/* Lock Treat CTA */}
      <div className="cta-row">
        <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
          {!simulation.hasTreat ? (
            <span>ตอนนี้คำนวณแบบไม่มีมื้อพิเศษ</span>
          ) : activeLockGuard === 'blocked' ? (
            <span style={{ color: 'var(--danger)', fontWeight: 600 }}>
              ไม่สามารถล็อกแผนที่งบติดลบได้ กรุณาปรับราคา เพิ่มวันเก็บ หรือเลือกทางออกด้านบน
            </span>
          ) : activeLockGuard === 'confirm' ? (
            <span style={{ color: 'var(--tight)', fontWeight: 600 }}>
              ⚠️ ต่ำกว่างบกันตาย ({formatBahtFloor(activeDailySafe)} ฿/วัน) — กดปุ่มเพื่อตรวจสอบและยืนยัน
            </span>
          ) : isCountdownSelected ? (
            <span>
              จะแยกเป็นการ์ด <strong>เป้าภารกิจพิเศษ</strong>:{' '}
              <strong className="num">{formatBahtFloor(simulation.countdown.dailySafe)} ฿/วัน</strong>{' '}
              ({simulation.countdown.savingDays} วัน) แล้วกลับมา{' '}
              <strong className="num">{formatBahtFloor(simulation.countdown.normalDailySafe)} ฿/วัน</strong>
            </span>
          ) : (
            <span>
              จะล็อกแบบ <strong>ถัวทั้งเดือน</strong> เหลือเฉลี่ย{' '}
              <strong className="num">{formatBahtFloor(simulation.spread.dailySafe)} ฿/วัน</strong>{' '}
              ตลอดรอบนี้
            </span>
          )}
        </div>

        <button
          type="button"
          className={`primary-btn ${requiresConfirm ? 'btn-warn-lock' : ''}`}
          disabled={isLockBlocked}
          onClick={handlePrimaryLockClick}
        >
          {activeLockGuard === 'blocked' && simulation.hasTreat ? (
            <Ban size={17} />
          ) : requiresConfirm ? (
            <AlertTriangle size={17} />
          ) : (
            <PlusCircle size={18} />
          )}
          {!simulation.hasTreat
            ? 'เลือกมื้อพิเศษเพื่อล็อกเข้าลิสต์'
            : activeLockGuard === 'blocked'
              ? 'ไม่สามารถล็อกแผนที่งบติดลบได้'
              : requiresConfirm
                ? `เตือน! ต่ำกว่างบกันตาย — ล็อก "${displayName}" (${formatBahtFloor(activeDailySafe)} ฿/วัน)`
                : isCountdownSelected
                  ? `ล็อกเป้าภารกิจ "${displayName}" (${formatBahtFloor(simulation.countdown.dailySafe)} ฿ • ${simulation.countdown.savingDays} วัน)`
                  : `ล็อก "${displayName}" ถัวทั้งเดือน (${formatBahtFloor(simulation.spread.dailySafe)} ฿/วัน)`}
          {!isLockBlocked && <ArrowRight size={16} />}
        </button>
      </div>
    </section>
  );
}
