import React from 'react';
import { UtensilsCrossed, Trash2, Check, Target, CalendarRange } from 'lucide-react';
import { formatBaht } from '../utils/calculator';

export default function PlannedTreatsPanel({
  plannedTreats,
  remainingBudget,
  onEatTreat,
  onRemoveTreat,
  onToggleMode,
  onClearAll
}) {
  const totalReserved = plannedTreats.reduce((sum, item) => sum + item.cost, 0);
  const isOverBudget = totalReserved > remainingBudget;

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <UtensilsCrossed size={18} color="#ea580c" />
            ลิสต์มื้อพิเศษที่ล็อกไว้ ({plannedTreats.length})
          </h2>
          <p className="card-subtitle">
            {totalReserved > 0
              ? `กันงบไว้รวม ${formatBaht(totalReserved)} ฿ กด "กินแล้ว!" เมื่อไปกินจริง หรือสลับโหมดได้`
              : 'ยังไม่มีรายการ ลองกดล็อกมื้อพิเศษจากฝั่งจำลองดูนะ'}
          </p>
        </div>

        {plannedTreats.length > 0 && (
          <button
            type="button"
            className="clear-treat-btn"
            onClick={onClearAll}
            title="ล้างมื้อพิเศษที่ล็อกไว้ทั้งหมดและคืนเงินกลับเข้างบรายวัน"
          >
            <Trash2 size={14} />
            ล้างทั้งหมด
          </button>
        )}
      </div>

      {plannedTreats.length === 0 ? (
        <div className="empty-state">
          ยังไม่ได้ล็อกแผนมื้อพิเศษไว้เลย — เลือกเมนูที่อยากกินแล้วกด "ล็อกเป้าภารกิจ" เพื่อกันเงินไว้ล่วงหน้า
        </div>
      ) : (
        <div className="list-stack">
          {plannedTreats.map((item) => {
            const isSpread = item.mode === 'spread';
            const remainingDays = Number.isFinite(item.remainingSavingDays)
              ? item.remainingSavingDays
              : item.daysUntil;
            return (
              <div key={item.id} className="treat-item">
                <div className="treat-info">
                  <span className="treat-name">
                    {item.emoji} {item.name} —{' '}
                    <span className="num" style={{ color: '#ea580c' }}>
                      {formatBaht(item.cost)} ฿
                    </span>
                    <span className={`mini-tag ${isSpread ? 'tag-spread' : 'tag-mission'}`}>
                      {isSpread ? (
                        <>
                          <CalendarRange size={11} /> ถัวทั้งเดือน
                        </>
                      ) : (
                        <>
                          <Target size={11} /> เป้าภารกิจพิเศษ
                        </>
                      )}
                    </span>
                    {item.replaceDayMeal && (
                      <span className="mini-tag">กินแทนงบวันนั้น</span>
                    )}
                  </span>
                  <span className="treat-meta">
                    {isSpread ? (
                      'หักเฉลี่ยกระจายทั้งเดือน (ไม่จำกัดวันกิน)'
                    ) : remainingDays === 0 ? (
                      'ครบกำหนดวันภารกิจแล้ว!'
                    ) : (
                      <>
                        เหลือเก็บอีก <span className="num">{remainingDays} วัน</span> ({item.targetDateLabel})
                        {item.savedSoFar > 0 && (
                          <>
                            {' • '}เก็บแล้ว <span className="num">{formatBaht(item.savedSoFar)} ฿</span>
                          </>
                        )}
                      </>
                    )}
                    {isOverBudget && item.cost > remainingBudget && (
                      <span style={{ color: '#dc2626', fontWeight: 600 }}>
                        {' '}• เกินเงินที่เหลือ
                      </span>
                    )}
                  </span>
                </div>

                <div className="treat-actions">
                  <button
                    type="button"
                    className="btn-switch-mode"
                    onClick={() => onToggleMode(item.id)}
                    title={
                      isSpread
                        ? 'เปลี่ยนเป็นโหมดเป้าภารกิจพิเศษ'
                        : 'เปลี่ยนเป็นโหมดถัวเฉลี่ยทั้งเดือน'
                    }
                  >
                    {isSpread ? (
                      <>
                        <Target size={13} />
                        เป็นภารกิจ
                      </>
                    ) : (
                      <>
                        <CalendarRange size={13} />
                        ถัวทั้งเดือน
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn-eat"
                    onClick={() => onEatTreat(item.id)}
                    title="บันทึกว่ากินแล้วและหักจากเงินคงเหลือ"
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Check size={14} />
                      กินแล้ว!
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-ghost-danger"
                    onClick={() => onRemoveTreat(item.id)}
                    aria-label={`ลบ ${item.name}`}
                    title="ยกเลิกและคืนเงินกลับเข้างบรายวัน"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
