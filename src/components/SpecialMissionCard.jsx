import React from 'react';
import {
  Target,
  ArrowRight,
  Check,
  CalendarRange,
  PartyPopper,
  Trash2
} from 'lucide-react';
import { formatBaht, formatBahtCeil, formatBahtFloor } from '../utils/calculator';

export default function SpecialMissionCard({
  activePlan,
  daysLeft,
  onEatTreat,
  onSwitchToSpread,
  onRemoveTreat
}) {
  const {
    missions,
    activeMissions,
    readyMissions,
    segments,
    hasActiveMission,
    isOverReserved,
    overReservedAmount,
    normalDailyBudget
  } = activePlan;

  if (missions.length === 0) return null;

  return (
    <section className="card mission-card" aria-label="เป้าภารกิจพิเศษ">
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="card-title">
            {hasActiveMission ? (
              <Target size={19} color="#ea580c" />
            ) : (
              <PartyPopper size={19} color="#059669" />
            )}
            เป้าภารกิจพิเศษ
            <span
              className={`mission-header-badge ${
                isOverReserved
                  ? 'danger'
                  : hasActiveMission
                    ? 'active'
                    : 'ready'
              }`}
            >
              {isOverReserved
                ? 'เกินงบ'
                : hasActiveMission
                  ? `กำลังเก็บเงิน (${activeMissions.length})`
                  : `เก็บครบแล้ว (${readyMissions.length})`}
            </span>
          </h2>
          <p className="card-subtitle">
            {hasActiveMission
              ? 'แยกให้เห็นชัดๆ ว่าช่วงภารกิจเหลือใช้วันละเท่าไหร่ และหลังจากนั้นกลับมาเท่าเดิม'
              : 'เก็บเงินครบตามเป้าแล้ว กด "กินแล้ว!" เพื่อหักยอดจริงได้เลย'}
          </p>
        </div>
      </div>

      {isOverReserved && (
        <div className="over-reserved-banner" role="alert">
          <span>
            ยอดมื้อพิเศษที่กันไว้เกินเงินคงเหลืออยู่{' '}
            <strong className="num">{formatBaht(overReservedAmount)} ฿</strong> — ลองปรับงบหรือยกเลิกบางรายการ
          </span>
        </div>
      )}

      {/* Phase Split Timeline Strip */}
      {segments.length > 0 && (
        <div className="mission-timeline">
          {segments.map((seg, idx) => (
            <React.Fragment key={`${seg.type}_${idx}`}>
              <div
                className={`mission-phase ${
                  seg.type === 'normal'
                    ? 'phase-normal'
                    : `phase-mission status-${seg.status.level}`
                }`}
              >
                <div className="phase-top">
                  <span className="phase-label">{seg.label}</span>
                  <span className="phase-days num">{seg.days} วัน</span>
                </div>
                <div className="phase-amount num">
                  {formatBahtFloor(seg.dailySafe)}
                  <span>฿ / วัน</span>
                </div>
                <div className="phase-note">
                  {seg.type === 'normal' ? (
                    'กลับมาใช้งบปกติเหมือนเดิม'
                  ) : (
                    <>
                      หักเก็บ <strong className="num">{formatBahtCeil(seg.savePerDay)} ฿/วัน</strong>
                    </>
                  )}
                </div>
              </div>

              {idx < segments.length - 1 && (
                <div className="phase-arrow" aria-hidden="true">
                  <ArrowRight size={18} />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      {/* When all countdown missions finished saving */}
      {!hasActiveMission && readyMissions.length > 0 && (
        <div className="mission-ready-banner">
          <PartyPopper size={18} color="#059669" style={{ flexShrink: 0 }} />
          <span>
            ยินดีด้วย! งบรายวันของคุณกลับมาที่{' '}
            <strong className="num">{formatBaht(normalDailyBudget)} ฿/วัน</strong>{' '}
            ตลอด {daysLeft} วันที่เหลือแล้ว
          </span>
        </div>
      )}

      {/* Per-Mission Progress List */}
      <div className="mission-list">
        {missions.map((m) => (
          <div
            key={m.id}
            className={`mission-item ${m.isReady ? 'is-ready' : ''}`}
          >
            <div className="mission-item-top">
              <div className="mission-item-title">
                <span>{m.emoji}</span>
                <strong>{m.name}</strong>
                <span className="mission-cost num">{formatBaht(m.cost)} ฿</span>
                {m.replaceDayMeal && (
                  <span className="mini-tag">กินแทนงบวันนั้น</span>
                )}
                {m.isReady && (
                  <span className="status-pill comfortable">พร้อมกินแล้ว!</span>
                )}
              </div>

              <div className="treat-actions">
                <button
                  type="button"
                  className="btn-eat"
                  onClick={() => onEatTreat(m.id)}
                  title="บันทึกว่ากินแล้วและหักจากเงินคงเหลือ"
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Check size={14} />
                    กินแล้ว!
                  </span>
                </button>
                <button
                  type="button"
                  className="btn-switch-mode"
                  onClick={() => onSwitchToSpread(m.id)}
                  title="เปลี่ยนเป็นถัวเฉลี่ยทั้งเดือนแทน"
                >
                  <CalendarRange size={13} />
                  ถัวทั้งเดือน
                </button>
                <button
                  type="button"
                  className="btn-ghost-danger"
                  onClick={() => onRemoveTreat(m.id)}
                  aria-label={`ยกเลิกภารกิจ ${m.name}`}
                  title="ยกเลิกภารกิจและคืนเงินกลับเข้างบรายวัน"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>

            <div className="mission-progress-track" aria-label={`ความคืบหน้า ${m.name}`}>
              <div
                className={`mission-progress-fill ${m.isReady ? 'ready' : ''}`}
                style={{ width: `${Math.round(m.progressPercent)}%` }}
              />
            </div>

            <div className="mission-item-meta">
              <span>
                {m.isReady ? (
                  'เก็บครบตามเป้าแล้ว!'
                ) : (
                  <>
                    เก็บแล้ว <strong className="num">{formatBaht(m.savedSoFar)}</strong> /{' '}
                    <span className="num">
                      {formatBaht(Math.max(0, m.cost - m.maxReplaceAllowance))} ฿
                    </span>
                    {m.replaceDayMeal && (
                      <span>
                        {' '}
                        (รวมงบวันกิน <span className="num">{formatBaht(m.maxReplaceAllowance)} ฿</span>)
                      </span>
                    )}
                  </>
                )}
              </span>

              <span>
                {m.isReady ? (
                  'กด "กินแล้ว!" เมื่อไปกินจริง'
                ) : (
                  <>
                    เหลือ <strong className="num">{m.remainingSavingDays} วัน</strong> (เป้า{' '}
                    {m.targetDateLabel}) • เก็บวันละ{' '}
                    <strong className="num">{formatBahtCeil(m.savePerDay)} ฿</strong>
                  </>
                )}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
