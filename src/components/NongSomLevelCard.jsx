import React from 'react';
import { Award, Coins, Shirt, Check, Gift } from 'lucide-react';
import { formatBaht } from '../utils/calculator';

export default function NongSomLevelCard({ progress, onOpenWardrobe, onClaimDailyCoins }) {
  const coinSummary = progress.coinSummary;
  return (
    <section className="card level-card" aria-label="เลเวลน้องส้มและความสำเร็จ">
      <div className="card-header" style={{ marginBottom: 12 }}>
        <div>
          <h2 className="card-title">
            <Award size={17} color="#e86f3a" />
            เลเวลน้องส้ม &amp; ความสำเร็จ
          </h2>
          <p className="card-subtitle">
            สะสม XP และเหรียญอุ้งเท้าจากการจดรายจ่ายอย่างสม่ำเสมอ เพื่อแลกชุดให้น้องส้ม
          </p>
        </div>

        <button
          type="button"
          className="level-wardrobe-btn"
          onClick={onOpenWardrobe}
        >
          <Shirt size={14} />
          <span>ร้านค้าชุด</span>
        </button>
      </div>

      {/* Level & XP Bar */}
      <div className="level-hero-box">
        <div className="level-hero-top">
          <div className="level-badge-group">
            <span className="level-pill num">
              {progress.levelBadge} Lv.{progress.level}
            </span>
            <strong className="level-title">{progress.levelTitle}</strong>
          </div>

          <button
            type="button"
            className="level-coin-chip num"
            onClick={onOpenWardrobe}
            title="กดเพื่อเปิดร้านค้าเหรียญอุ้งเท้า"
          >
            <Coins size={13} color="#e86f3a" />
            {formatBaht(progress.coinBalance)} 🐾
          </button>
        </div>

        <div className="level-xp-track" aria-label="ความคืบหน้าเลเวลถัดไป">
          <div
            className="level-xp-fill"
            style={{ width: `${progress.progressPercent}%` }}
          />
        </div>

        <div className="level-xp-meta">
          <span className="num">XP สะสม {formatBaht(progress.xp)}</span>
          <span>
            {progress.isMaxLevel
              ? 'เลเวลสูงสุดแล้ว! 🎉'
              : `อีก ${formatBaht(progress.xpToNext)} XP → ${progress.nextLevelTitle}`}
          </span>
        </div>

        {coinSummary && !coinSummary.claimedToday && onClaimDailyCoins && (
          <button
            type="button"
            className="daily-coin-strip"
            style={{ marginTop: 10 }}
            onClick={onClaimDailyCoins}
          >
            <span className="daily-coin-left">
              <Gift size={14} color="#e86f3a" />
              <span>
                เช็กอินรายวัน รับฟรี <strong className="num">+{coinSummary.nextDailyClaimReward} 🐾</strong>
              </span>
            </span>
            <span className="daily-coin-cta">รับเลย</span>
          </button>
        )}
      </div>

      {/* Achievements Grid */}
      <div className="achievements-header">
        <span>เหรียญตราความสม่ำเสมอ</span>
        <span className="num">
          ปลดล็อกแล้ว {progress.unlockedAchievementsCount}/{progress.achievements.length}
        </span>
      </div>

      <div className="achievements-grid" role="list">
        {progress.achievements.map((ach) => (
          <div
            key={ach.id}
            role="listitem"
            className={`achievement-tile ${ach.unlocked ? 'unlocked' : 'locked'}`}
          >
            <div className="achievement-top">
              <span className="achievement-emoji" aria-hidden="true">
                {ach.emoji}
              </span>
              {ach.unlocked ? (
                <span className="achievement-status done">
                  <Check size={11} /> สำเร็จ
                </span>
              ) : (
                <span className="achievement-status reward num">+{ach.rewardCoins} 🐾</span>
              )}
            </div>
            <div className="achievement-name">{ach.title}</div>
            <div className="achievement-desc">{ach.desc}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
