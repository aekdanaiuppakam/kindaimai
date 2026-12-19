import React from 'react';
import {
  Heart,
  Eye,
  ArrowRight,
  AlertTriangle,
  Shirt,
  Camera,
  Flame,
  Plus,
  Coins,
  Gift
} from 'lucide-react';
import OrangeCatSvg from './OrangeCatSvg.jsx';
import { formatBaht, formatBahtFloor } from '../utils/calculator';

export default function CatMascotCard({
  mascot,
  budget,
  activePlan,
  accessory = 'none',
  unlockedCount = 1,
  totalAccessories = 8,
  currentStreak = 0,
  catLevel = 1,
  catLevelBadge = '🌱',
  coinSummary = null,
  hasSimulatorTreat,
  preferActual,
  compact = false,
  shrunk = false,
  onTogglePreferActual,
  onOpenWardrobe,
  onOpenShareCard,
  onClaimDailyCoins,
  onQuickLog,
  onPetCat
}) {
  const {
    mood,
    meta,
    speech,
    sourceLabel,
    isPreview,
    thoughtEmoji,
    thoughtText,
    dailyAmount
  } = mascot;

  const firstSeg = activePlan.segments[0];
  const normalSeg = activePlan.segments.find((s) => s.type === 'normal');
  const showActualMissionSplit = !isPreview && activePlan.hasActiveMission && firstSeg;

  if (compact) {
    return (
      <section
        className={`card mascot-card mascot-compact mascot-mood-${mood} ${
          shrunk ? 'is-shrunk' : ''
        }`}
        aria-label="น้องส้มสรุปอารมณ์แบบย่อ"
      >
        {shrunk ? (
          <div className="mascot-shrunk-bar">
            <div className="mascot-shrunk-left">
              <span className="mascot-shrunk-emoji" aria-hidden="true">
                {meta.emoji}
              </span>
              <strong className={`mascot-shrunk-num num mood-${mood}`}>
                {formatBahtFloor(dailyAmount)} ฿/วัน
              </strong>
              <span className={`mascot-mood-pill mood-${mood}`}>{meta.label}</span>
            </div>
            {hasSimulatorTreat && (
              <button
                type="button"
                className={`mascot-source-btn ${isPreview ? 'is-preview' : ''}`}
                onClick={onTogglePreferActual}
              >
                <Eye size={11} />
                <span>{isPreview ? 'จำลองสด' : 'งบจริง'}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="mascot-compact-row">
            <button
              type="button"
              className="mascot-compact-avatar"
              onClick={onPetCat}
              aria-label="ลูบหัวน้องส้ม"
            >
              <OrangeCatSvg mood={mood} accessory={accessory} />
            </button>

            <div className="mascot-compact-info">
              <div className="mascot-compact-top">
                <span className={`mascot-mood-pill mood-${mood}`}>
                  <span>{meta.emoji}</span>
                  <span>{meta.label}</span>
                </span>
                {hasSimulatorTreat && (
                  <button
                    type="button"
                    className={`mascot-source-btn ${isPreview ? 'is-preview' : ''}`}
                    onClick={onTogglePreferActual}
                  >
                    <Eye size={11} />
                    <span>{isPreview ? 'จำลองสด' : 'งบจริง'}</span>
                  </button>
                )}
              </div>
              <div className={`mascot-compact-num num mood-${mood}`}>
                {formatBahtFloor(dailyAmount)}
                <span>฿ / วัน</span>
              </div>
              <p className="mascot-compact-speech">{speech}</p>
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      className={`card mascot-card mascot-hero mascot-mood-${mood}`}
      aria-label="น้องส้มและสรุปงบต่อวัน"
    >
      <div className="mascot-header">
        <div className="mascot-title-row">
          <span className="mascot-eyebrow">{sourceLabel}</span>
          <span className={`mascot-mood-pill mood-${mood}`}>
            <span>{meta.emoji}</span>
            <span>{meta.label}</span>
          </span>
          <span className="level-mini-pill num" title="เลเวลน้องส้มจากการจดสม่ำเสมอ">
            {catLevelBadge} Lv.{catLevel}
          </span>
          {coinSummary && (
            <button
              type="button"
              className="coin-mini-pill num"
              onClick={onOpenWardrobe}
              title="เปิดร้านค้าเหรียญอุ้งเท้า & ตู้เสื้อผ้าน้องส้ม"
            >
              <Coins size={11} />
              <span>{formatBaht(coinSummary.coinBalance)} 🐾</span>
              {!coinSummary.claimedToday && <span className="coin-pulse-dot" aria-hidden="true" />}
            </button>
          )}
          {currentStreak > 0 && (
            <span className="streak-mini-pill num" title="คุมงบเข้าเป้าติดต่อกัน">
              <Flame size={11} /> {currentStreak} วัน
            </span>
          )}
        </div>

        {hasSimulatorTreat && (
          <button
            type="button"
            className={`mascot-source-btn ${isPreview ? 'is-preview' : ''}`}
            onClick={onTogglePreferActual}
            title="สลับดูอารมณ์น้องส้มระหว่างช่องจำลองกับงบจริง"
          >
            <Eye size={12} />
            <span>{isPreview ? 'จำลองสด' : 'งบจริง'}</span>
          </button>
        )}
      </div>

      <div className="mascot-hero-grid">
        <div className="mascot-hero-left">
          <div className={`mascot-hero-amount num mood-${mood}`}>
            {!isPreview && activePlan.spentToday > 0 ? (
              <>
                {activePlan.todayRemaining < 0 ? '-' : ''}
                {formatBaht(Math.abs(activePlan.todayRemaining))}
                <span>฿ เหลือวันนี้</span>
              </>
            ) : (
              <>
                {formatBahtFloor(dailyAmount)}
                <span>฿/วัน</span>
              </>
            )}
          </div>

          {!isPreview && activePlan.spentToday > 0 && (
            <div className="hero-today-bar-wrap">
              <div className="hero-today-bar-meta num">
                <span>ใช้ไป {formatBaht(activePlan.spentToday)} ฿</span>
                <span>จากงบวันนี้ {formatBahtFloor(activePlan.todaySafeBudget)} ฿</span>
              </div>
              <div className="today-meter-track">
                <div
                  className={`today-meter-fill ${activePlan.todayRemaining < 0 ? 'over' : ''}`}
                  style={{ width: `${activePlan.todayProgressPercent}%` }}
                />
              </div>
            </div>
          )}

          {showActualMissionSplit ? (
            <div className="mascot-split-pills">
              <span className="split-pill mission num">
                {firstSeg.days} วันนี้ {formatBahtFloor(firstSeg.dailySafe)}฿
              </span>
              {normalSeg && (
                <>
                  <ArrowRight size={12} color="var(--text-muted)" />
                  <span className="split-pill normal num">
                    อีก {normalSeg.days} วัน {formatBahtFloor(normalSeg.dailySafe)}฿
                  </span>
                </>
              )}
            </div>
          ) : (
            <p className="mascot-hero-sub">
              {isPreview
                ? `จำลองจากงบ ${formatBaht(budget.remainingBudget)} ฿ • เหลือ ${budget.daysLeft} วัน`
                : activePlan.totalCost > 0
                  ? activePlan.spreadTotal > 0
                    ? `หักมื้อพิเศษถัวเฉลี่ย ${formatBaht(activePlan.spreadTotal)} ฿ แล้ว`
                    : `เก็บเงินให้มื้อพิเศษครบแล้ว (${formatBaht(activePlan.totalCost)} ฿)`
                  : `เงินคงเหลือ ${formatBaht(budget.remainingBudget)} ฿ • เหลืออีก ${budget.daysLeft} วัน`}
            </p>
          )}
        </div>

        <button
          type="button"
          className="mascot-stage-btn"
          onClick={onPetCat}
          title="จิ้มลูบหัวน้องส้มเพื่อรับกำลังใจ!"
          aria-label="ลูบหัวน้องส้ม"
        >
          {thoughtEmoji && (
            <div className="mascot-thought-bubble" aria-hidden="true">
              <span className="thought-emoji">{thoughtEmoji}</span>
              {thoughtText && <span className="thought-text">{thoughtText}</span>}
            </div>
          )}

          <OrangeCatSvg mood={mood} accessory={accessory} />

          <span className="mascot-pet-hint" aria-hidden="true">
            <Heart size={10} /> ลูบหัวน้องส้ม
          </span>
        </button>
      </div>

      <div className={`mascot-speech mood-${mood}`}>
        <p className="mascot-speech-text">{speech}</p>
      </div>

      <div className="mascot-meter-block">
        <div className="mascot-meter-top">
          <span>อารมณ์กระเป๋าตังค์</span>
          <span className="num" style={{ fontWeight: 700, color: meta.accent }}>
            งบกันตาย {formatBaht(budget.survivalFloor)} ฿/วัน
          </span>
        </div>
        <div className="mascot-meter-track">
          <div
            className={`mascot-meter-fill mood-${mood}`}
            style={{ width: `${meta.meterPercent}%` }}
          />
        </div>
      </div>

      {/* Daily Check-in Free Coin Strip (auto-hides once claimed today!) */}
      {coinSummary && !coinSummary.claimedToday && onClaimDailyCoins && (
        <button
          type="button"
          className="daily-coin-strip"
          onClick={onClaimDailyCoins}
        >
          <span className="daily-coin-left">
            <Gift size={15} color="#e86f3a" />
            <span>
              <strong>เช็กอินรายวัน!</strong> กดรับฟรี{' '}
              <strong className="num">+{coinSummary.nextDailyClaimReward} 🐾</strong>
            </span>
          </span>
          <span className="daily-coin-cta">รับเลย</span>
        </button>
      )}

      {/* Quick Log CTA + Utility Bar */}
      {onQuickLog && (
        <button
          type="button"
          className="primary-btn"
          style={{ width: '100%', marginTop: 12 }}
          onClick={onQuickLog}
        >
          <Plus size={16} />
          บันทึกรายจ่ายมื้อนี้
        </button>
      )}

      <div className="mascot-action-bar">
        <button
          type="button"
          className="mascot-util-btn"
          onClick={onOpenWardrobe}
          title="เปิดร้านค้าเหรียญอุ้งเท้าและตู้เสื้อผ้าน้องส้ม"
        >
          <Shirt size={13} />
          <span>ร้านค้า &amp; ชุด ({unlockedCount}/{totalAccessories})</span>
        </button>
        <button
          type="button"
          className="mascot-util-btn"
          onClick={onOpenShareCard}
          title="สร้างการ์ดสวยๆ สำหรับแชร์ลง IG Story หรือ LINE"
        >
          <Camera size={13} />
          <span>การ์ดแชร์</span>
        </button>
      </div>

      {activePlan.isOverReserved && (
        <div className="over-reserved-banner" role="alert" style={{ marginTop: 12, marginBottom: 0 }}>
          <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            ยอดมื้อพิเศษที่กันไว้เกินเงินที่เหลืออยู่{' '}
            <strong className="num">{formatBaht(activePlan.overReservedAmount)} ฿</strong>
          </span>
        </div>
      )}
    </section>
  );
}
