import React from 'react';
import { TrendingUp, Wallet, Utensils } from 'lucide-react';
import { formatBaht } from '../utils/calculator';

export default function MonthlyStatsCard({ stats }) {
  const hasActivity =
    stats.totalSpent > 0 || stats.totalTopUp > 0 || stats.treatsCompleted > 0 || stats.checkInDays > 0;

  if (!hasActivity) return null;

  const isPositiveSaved = stats.netSaved >= 0;

  return (
    <section className="card stats-card" aria-label="สรุปผลงานรอบนี้">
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
          <span className="stat-sub">จาก {stats.checkInDays} วันที่เช็กอิน</span>
        </div>

        <div className="stat-tile">
          <div className="stat-label">
            <Wallet size={13} color="#685f58" />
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
    </section>
  );
}
