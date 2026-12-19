import React, { useEffect, useState } from 'react';
import { BarChart3, ArrowDownRight, ArrowUpRight, Minus, CalendarDays } from 'lucide-react';
import { formatBaht, formatBahtFloor } from '../utils/calculator';

export default function AnalyticsChartsCard({ weeklyData, monthlyData }) {
  const [rangeMode, setRangeMode] = useState('weekly'); // 'weekly' | 'monthly'
  const [selectedIndex, setSelectedIndex] = useState(weeklyData.days.length - 1);

  useEffect(() => {
    if (rangeMode === 'weekly') {
      const lastActiveIdx = [...weeklyData.days]
        .map((d, i) => (d.spent > 0 ? i : -1))
        .filter((i) => i >= 0)
        .pop();
      setSelectedIndex(lastActiveIdx !== undefined ? lastActiveIdx : weeklyData.days.length - 1);
    } else {
      const lastActiveIdx = [...monthlyData.weeks]
        .map((w, i) => (w.spent > 0 ? i : -1))
        .filter((i) => i >= 0)
        .pop();
      setSelectedIndex(lastActiveIdx !== undefined ? lastActiveIdx : 0);
    }
  }, [rangeMode, weeklyData, monthlyData]);

  const refLineBottomPercent =
    weeklyData.chartMax > 0 && weeklyData.referenceTarget > 0
      ? Math.min(92, Math.max(6, (weeklyData.referenceTarget / weeklyData.chartMax) * 100))
      : 0;

  const activeDay =
    rangeMode === 'weekly'
      ? weeklyData.days[selectedIndex] || weeklyData.days[weeklyData.days.length - 1]
      : null;
  const activeWeek =
    rangeMode === 'monthly'
      ? monthlyData.weeks[selectedIndex] || monthlyData.weeks[0]
      : null;

  const isImproved = monthlyData.hasPrevMonthData && monthlyData.deltaAvgBaht < 0;
  const isHigher = monthlyData.hasPrevMonthData && monthlyData.deltaAvgBaht > 0;

  return (
    <section className="card analytics-card" aria-label="กราฟวิเคราะห์พฤติกรรมการใช้จ่าย">
      <div className="card-header" style={{ marginBottom: 14 }}>
        <div>
          <h2 className="card-title">
            <BarChart3 size={17} color="#e86f3a" />
            กราฟพฤติกรรมการกิน
          </h2>
          <p className="card-subtitle">
            แตะที่แท่งกราฟเพื่อดูยอดจ่ายแต่ละช่วง และเทียบค่าเฉลี่ยกับเดือนก่อน
          </p>
        </div>

        <div className="chart-range-tabs" role="tablist" aria-label="เลือกช่วงเวลากราฟ">
          <button
            type="button"
            role="tab"
            aria-selected={rangeMode === 'weekly'}
            className={`chart-range-btn ${rangeMode === 'weekly' ? 'active' : ''}`}
            onClick={() => setRangeMode('weekly')}
          >
            7 วัน
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={rangeMode === 'monthly'}
            className={`chart-range-btn ${rangeMode === 'monthly' ? 'active' : ''}`}
            onClick={() => setRangeMode('monthly')}
          >
            รายเดือน
          </button>
        </div>
      </div>

      {/* Selected Bar Detail Strip */}
      <div className="chart-focus-strip">
        {rangeMode === 'weekly' && activeDay ? (
          <>
            <div className="chart-focus-left">
              <span className="chart-focus-date">
                {activeDay.isToday ? `วันนี้ (${activeDay.dateLabel})` : `${activeDay.weekday} ${activeDay.dateLabel}`}
              </span>
              <span className="chart-focus-sub">
                {activeDay.mealCount > 0
                  ? `${activeDay.mealCount} รายการ${activeDay.hasTreat ? ' • มีมื้อพิเศษ' : ''}`
                  : 'ยังไม่มีรายการวันนี้'}
              </span>
            </div>
            <div className="chart-focus-right">
              <strong className="num">{formatBaht(activeDay.spent)} ฿</strong>
              {activeDay.spent > 0 && activeDay.target > 0 && (
                <span
                  className={`chart-focus-delta num ${
                    activeDay.diffFromTarget >= 0 ? 'safe' : 'over'
                  }`}
                >
                  {activeDay.diffFromTarget >= 0
                    ? `เหลือ ${formatBaht(activeDay.diffFromTarget)} ฿`
                    : `เกินงบ ${formatBaht(Math.abs(activeDay.diffFromTarget))} ฿`}
                </span>
              )}
            </div>
          </>
        ) : activeWeek ? (
          <>
            <div className="chart-focus-left">
              <span className="chart-focus-date">
                {activeWeek.label} ({activeWeek.rangeLabel})
              </span>
              <span className="chart-focus-sub">
                {activeWeek.daysLogged > 0
                  ? `จด ${activeWeek.daysLogged} วัน (${activeWeek.mealCount} มื้อ) • เฉลี่ย ${formatBaht(activeWeek.avgPerDay)} ฿/วัน`
                  : 'ยังไม่มีรายการในสัปดาห์นี้'}
              </span>
            </div>
            <div className="chart-focus-right">
              <strong className="num">{formatBaht(activeWeek.spent)} ฿</strong>
              <span className="chart-focus-delta num">
                งบช่วง ~{formatBaht(activeWeek.bucketTarget)} ฿
              </span>
            </div>
          </>
        ) : null}
      </div>

      {/* Responsive Bar Chart */}
      <div className="chart-canvas-wrap">
        {rangeMode === 'weekly' && refLineBottomPercent > 0 && (
          <div
            className="chart-ref-line"
            style={{ bottom: `calc(28px + (100% - 36px) * ${refLineBottomPercent / 100})` }}
          >
            <span className="chart-ref-label num">
              งบ {formatBahtFloor(weeklyData.referenceTarget)}฿
            </span>
          </div>
        )}

        <div
          className={`chart-bars-grid ${
            rangeMode === 'monthly' ? `cols-${monthlyData.weeks.length}` : 'cols-7'
          }`}
          role="list"
          aria-label={rangeMode === 'weekly' ? 'กราฟรายจ่าย 7 วันล่าสุด' : 'กราฟรายจ่ายรายสัปดาห์ในเดือนนี้'}
        >
          {rangeMode === 'weekly'
            ? weeklyData.days.map((day, idx) => {
                const heightPct =
                  day.spent > 0
                    ? Math.max(8, Math.min(100, (day.spent / weeklyData.chartMax) * 100))
                    : 4;
                const isSelected = selectedIndex === idx;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    role="listitem"
                    className={`chart-bar-col ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedIndex(idx)}
                    aria-label={`${day.dateLabel} ใช้ไป ${formatBaht(day.spent)} บาท`}
                  >
                    <div className="chart-bar-track">
                      <span
                        className={`chart-bar-val num ${day.spent > 0 ? 'visible' : ''}`}
                      >
                        {day.spent > 0 ? formatBaht(day.spent) : ''}
                      </span>
                      <div
                        className={`chart-bar-fill status-${day.status}`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className={`chart-bar-label ${day.isToday ? 'is-today' : ''}`}>
                      {day.isToday ? 'วันนี้' : day.weekday}
                    </span>
                  </button>
                );
              })
            : monthlyData.weeks.map((week, idx) => {
                const heightPct =
                  week.spent > 0
                    ? Math.max(8, Math.min(100, (week.spent / monthlyData.chartMax) * 100))
                    : 4;
                const isSelected = selectedIndex === idx;
                return (
                  <button
                    key={week.id}
                    type="button"
                    role="listitem"
                    className={`chart-bar-col ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedIndex(idx)}
                    aria-label={`${week.label} ใช้ไป ${formatBaht(week.spent)} บาท`}
                  >
                    <div className="chart-bar-track">
                      <span
                        className={`chart-bar-val num ${week.spent > 0 ? 'visible' : ''}`}
                      >
                        {week.spent > 0 ? formatBaht(week.spent) : ''}
                      </span>
                      <div
                        className={`chart-bar-fill status-${week.status}`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="chart-bar-label">{week.label.replace('สัปดาห์ ', 'ส.')}</span>
                  </button>
                );
              })}
        </div>
      </div>

      {/* Summary Row: Weekly Avg / Month-over-Month Comparison */}
      <div className="mom-compare-box">
        <div className="mom-header">
          <span className="mom-title">
            <CalendarDays size={14} color="#e86f3a" />
            เทียบกับเดือนก่อน ({monthlyData.currentMonthLabel})
          </span>
          {monthlyData.hasPrevMonthData ? (
            <span
              className={`mom-delta-pill num ${
                isImproved ? 'safe' : isHigher ? 'danger' : 'neutral'
              }`}
            >
              {isImproved ? (
                <ArrowDownRight size={13} />
              ) : isHigher ? (
                <ArrowUpRight size={13} />
              ) : (
                <Minus size={13} />
              )}
              {isImproved
                ? `ประหยัดกว่าเดิม ${Math.abs(monthlyData.deltaPercent)}%`
                : isHigher
                  ? `เฉลี่ยสูงกว่าเดิม ${Math.abs(monthlyData.deltaPercent)}%`
                  : 'เฉลี่ยเท่าเดือนก่อน'}
            </span>
          ) : (
            <span className="mom-delta-pill neutral">เดือนแรกที่เริ่มจด</span>
          )}
        </div>

        <div className="mom-grid">
          <div className="mom-metric">
            <span className="mom-metric-label">เดือนนี้ ({monthlyData.currentMonthLabel})</span>
            <strong className="mom-metric-value num">
              {formatBaht(monthlyData.currentAvgPerDay)} <span>฿/วัน</span>
            </strong>
            <span className="mom-metric-sub num">
              รวม {formatBaht(monthlyData.currentMonthTotal)} ฿ ({monthlyData.currentMonthMeals} มื้อ)
            </span>
          </div>

          <div className="mom-metric">
            <span className="mom-metric-label">เดือนก่อน ({monthlyData.prevMonthLabel})</span>
            {monthlyData.hasPrevMonthData ? (
              <>
                <strong className="mom-metric-value num">
                  {formatBaht(monthlyData.prevAvgPerDay)} <span>฿/วัน</span>
                </strong>
                <span className="mom-metric-sub num">
                  รวม {formatBaht(monthlyData.prevMonthTotal)} ฿ ({monthlyData.prevMonthMeals} มื้อ)
                </span>
              </>
            ) : (
              <>
                <strong className="mom-metric-value muted">—</strong>
                <span className="mom-metric-sub">
                  จดต่อเนื่องข้ามเดือน ระบบจะเทียบให้อัตโนมัติ
                </span>
              </>
            )}
          </div>
        </div>

        {monthlyData.highestDay && (
          <div className="mom-footnote">
            <span>
              วันที่จ่ายสูงสุดในเดือนนี้: <strong>{monthlyData.highestDay.dateLabel}</strong> (
              <strong className="num">{formatBaht(monthlyData.highestDay.spent)} ฿</strong> •{' '}
              {monthlyData.highestDay.mealCount} มื้อ)
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
