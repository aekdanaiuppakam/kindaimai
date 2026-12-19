import React from 'react';
import { TrendingUp, Wallet, Utensils, Flame, CheckCircle2, AlertCircle } from 'lucide-react';
import { formatBaht } from '../utils/calculator';
import { formatStreakLabel } from '../utils/gamification';

export default function MonthlyStatsCard({ stats, streakInfo, alwaysShow = false }) {
  const hasActivity =
    stats.totalSpent > 0 ||
    stats.totalTopUp > 0 ||
    stats.treatsCompleted > 0 ||
    stats.checkInDays > 0;

  if (!alwaysShow && !hasActivity) return null;

  const isPositiveSaved = stats.netSaved >= 0;
  const { currentStreak, last7Days } = streakInfo;

  return (
    <section className="card stats-card" aria-label="สรุปผลงานรอบนี้">
      {alwaysShow && (
        <div className="card-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="card-title">
              <TrendingUp size={17} color="#e86f3a" />
              สถิติ &amp; วินัยการกินรอบนี้
            </h2>
            <p className="card-subtitle">
              สรุปยอดประหยัด จำนวนวันที่อยู่ในงบ และประวัติ 7 วันล่าสุด
            </p>
          </div>
        </div>
      )}

      <div className="stats-bento">
        <div className="stat-tile">
          <div className="stat-label">
            <TrendingUp size={13} color={isPositiveSaved ? '#2a8565' : '#d64550'} />
            <span>{isPositiveSaved ? 'ประหยัดสะสม' : 'เกินงบสะสม'}</span>
          </div>
          <div className={`stat-value num ${isPositiveSaved ? 'val-safe' : 'val-danger'}`}>
            {isPositiveSaved ? '+' : '-'}
            {formatBaht(Math.abs(stats.netSaved))} ฿
          </div>
          <span className="stat-sub">จาก {stats.checkInDays} วันที่จด</span>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <Wallet size={13} color="var(--text-secondary)" />
            <span>ใช้จ่ายไปแล้ว</span>
          </div>
          <div className="stat-value num">{formatBaht(stats.totalSpent)} ฿</div>
          <span className="stat-sub">
            {stats.totalTopUp > 0 ? `เติมงบ +${formatBaht(stats.totalTopUp)} ฿` : 'รวมทุกมื้อที่จดไว้'}
          </span>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <Utensils size={13} color="#e86f3a" />
            <span>จัดมื้อพิเศษ</span>
          </div>
          <div className="stat-value num val-accent">{stats.treatsCompleted} มื้อ</div>
          <span className="stat-sub">ที่กินสำเร็จแล้ว</span>
        </div>
      </div>

      {/* Days Within vs Over Budget Pill Summary */}
      <div className="stats-days-split">
        <span className="days-split-pill safe">
          <CheckCircle2 size={13} />
          อยู่ในงบ <strong className="num">{stats.daysWithinBudget}</strong> วัน
        </span>
        <span className="days-split-pill danger">
          <AlertCircle size={13} />
          เกินงบ <strong className="num">{stats.daysOverBudget}</strong> วัน
        </span>
      </div>

      {/* 7-Day Streak Strip */}
      <div className="streak-strip">
        <div className="streak-strip-top">
          <span className="streak-title">
            <Flame size={14} color={currentStreak > 0 ? '#e86f3a' : 'var(--text-muted)'} />
            {formatStreakLabel(currentStreak)}
          </span>
          <span className="streak-legend">
            <span className="legend-dot saved" /> เข้าเป้า
            <span className="legend-dot over" /> เกินงบ
            <span className="legend-dot treat" /> มื้อพิเศษ
          </span>
        </div>

        <div className="streak-days-row" role="list" aria-label="สถิติ 7 วันล่าสุด">
          {last7Days.map((day) => (
            <div
              key={day.iso}
              role="listitem"
              className={`streak-day-cell ${day.isToday ? 'is-today' : ''}`}
              title={`${day.weekday} ที่ ${day.dayNum}`}
            >
              <span className="streak-weekday">{day.weekday}</span>
              <span className={`streak-dot status-${day.status}`} />
              <span className="streak-daynum num">{day.dayNum}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
