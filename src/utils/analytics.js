import { addDaysISO, getTodayISO, isValidISODate } from './calculator.js';

const THAI_WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];
const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.'
];

function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d, date: new Date(y, m - 1, d) };
}

function getMonthKey(iso) {
  return iso.slice(0, 7); // YYYY-MM
}

function getPreviousMonthKey(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const prevDate = new Date(y, m - 2, 1);
  const py = prevDate.getFullYear();
  const pm = String(prevDate.getMonth() + 1).padStart(2, '0');
  return `${py}-${pm}`;
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return `${THAI_MONTHS_SHORT[m - 1]} ${y + 543}`;
}

function formatShortThaiDate(iso) {
  const { m, d } = parseISO(iso);
  return `${d} ${THAI_MONTHS_SHORT[m - 1]}`;
}

function aggregateByDate(dailyLogs = []) {
  const map = new Map();
  const logs = Array.isArray(dailyLogs) ? dailyLogs : [];

  for (const log of logs) {
    if (!log || log.isTopUp) continue;
    const dateISO = isValidISODate(log.loggedDateISO) ? log.loggedDateISO : null;
    if (!dateISO) continue;

    const amount = Number.isFinite(log.amount) ? log.amount : 0;
    const existing = map.get(dateISO) || {
      iso: dateISO,
      regularSpent: 0,
      treatSpent: 0,
      totalSpent: 0,
      mealCount: 0,
      hasTreat: false,
      expectedDaily: 0
    };

    existing.totalSpent += amount;
    existing.mealCount += 1;
    if (log.isTreat) {
      existing.treatSpent += amount;
      existing.hasTreat = true;
    } else {
      existing.regularSpent += amount;
      if (Number.isFinite(log.expectedDaily) && log.expectedDaily > 0) {
        existing.expectedDaily = Math.max(existing.expectedDaily, log.expectedDaily);
      }
    }
    map.set(dateISO, existing);
  }

  return map;
}

/**
 * Builds the 7-day rolling spending series (oldest -> today)
 * with daily budget reference and status classification.
 */
export function computeWeeklyChartData(
  dailyLogs = [],
  fallbackDailyBudget = 100,
  todayISO = getTodayISO()
) {
  const byDate = aggregateByDate(dailyLogs);
  const safeTarget = Math.max(0, Number.isFinite(fallbackDailyBudget) ? fallbackDailyBudget : 0);

  const days = [];
  let weekTotal = 0;
  let activeDays = 0;
  let maxSpent = safeTarget;

  for (let offset = -6; offset <= 0; offset += 1) {
    const iso = addDaysISO(todayISO, offset);
    const { d, date } = parseISO(iso);
    const weekday = THAI_WEEKDAYS[date.getDay()];
    const entry = byDate.get(iso);

    const spent = entry ? entry.totalSpent : 0;
    const regularSpent = entry ? entry.regularSpent : 0;
    const mealCount = entry ? entry.mealCount : 0;
    const hasTreat = entry ? entry.hasTreat : false;
    const target = entry && entry.expectedDaily > 0 ? entry.expectedDaily : safeTarget;

    let status = 'empty';
    if (entry && spent > 0) {
      weekTotal += spent;
      activeDays += 1;
      if (hasTreat && regularSpent === 0) {
        status = 'treat';
      } else if (target > 0 && regularSpent > target) {
        status = 'over';
      } else if (hasTreat) {
        status = 'treat';
      } else {
        status = 'saved';
      }
    }

    if (spent > maxSpent) maxSpent = spent;

    days.push({
      iso,
      weekday,
      dayNum: d,
      dateLabel: formatShortThaiDate(iso),
      spent,
      regularSpent,
      mealCount,
      hasTreat,
      target,
      diffFromTarget: target > 0 ? target - regularSpent : 0,
      status,
      isToday: offset === 0
    });
  }

  const chartMax = Math.max(100, Math.ceil((maxSpent * 1.15) / 10) * 10);

  return {
    days,
    weekTotal,
    activeDays,
    weekAvg: activeDays > 0 ? Math.round(weekTotal / activeDays) : 0,
    referenceTarget: safeTarget,
    chartMax
  };
}

/**
 * Builds current-month weekly breakdown + Month-over-Month comparison.
 */
export function computeMonthlyAnalytics(
  dailyLogs = [],
  fallbackDailyBudget = 100,
  todayISO = getTodayISO()
) {
  const byDate = aggregateByDate(dailyLogs);
  const currentMonthKey = getMonthKey(todayISO);
  const prevMonthKey = getPreviousMonthKey(currentMonthKey);

  const [year, month] = currentMonthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();

  // 4 or 5 clean week buckets for current month
  const buckets = [
    { id: 'w1', label: 'สัปดาห์ 1', rangeLabel: 'วันที่ 1-7', start: 1, end: 7, spent: 0, daysLogged: 0, mealCount: 0, hasTreat: false },
    { id: 'w2', label: 'สัปดาห์ 2', rangeLabel: 'วันที่ 8-14', start: 8, end: 14, spent: 0, daysLogged: 0, mealCount: 0, hasTreat: false },
    { id: 'w3', label: 'สัปดาห์ 3', rangeLabel: 'วันที่ 15-21', start: 15, end: 21, spent: 0, daysLogged: 0, mealCount: 0, hasTreat: false },
    { id: 'w4', label: 'สัปดาห์ 4', rangeLabel: 'วันที่ 22-28', start: 22, end: 28, spent: 0, daysLogged: 0, mealCount: 0, hasTreat: false }
  ];
  if (daysInMonth > 28) {
    buckets.push({
      id: 'w5',
      label: 'ปลายเดือน',
      rangeLabel: `วันที่ 29-${daysInMonth}`,
      start: 29,
      end: daysInMonth,
      spent: 0,
      daysLogged: 0,
      mealCount: 0,
      hasTreat: false
    });
  }

  let currentMonthTotal = 0;
  let currentMonthDaysLogged = 0;
  let currentMonthMeals = 0;
  let highestDay = null;

  let prevMonthTotal = 0;
  let prevMonthDaysLogged = 0;
  let prevMonthMeals = 0;

  for (const [iso, entry] of byDate.entries()) {
    const key = getMonthKey(iso);
    if (key === currentMonthKey) {
      currentMonthTotal += entry.totalSpent;
      currentMonthDaysLogged += 1;
      currentMonthMeals += entry.mealCount;

      if (!highestDay || entry.totalSpent > highestDay.spent) {
        highestDay = {
          iso,
          dateLabel: formatShortThaiDate(iso),
          spent: entry.totalSpent,
          mealCount: entry.mealCount
        };
      }

      const dayNum = parseISO(iso).d;
      const bucket = buckets.find((b) => dayNum >= b.start && dayNum <= b.end);
      if (bucket) {
        bucket.spent += entry.totalSpent;
        bucket.daysLogged += 1;
        bucket.mealCount += entry.mealCount;
        if (entry.hasTreat) bucket.hasTreat = true;
      }
    } else if (key === prevMonthKey) {
      prevMonthTotal += entry.totalSpent;
      prevMonthDaysLogged += 1;
      prevMonthMeals += entry.mealCount;
    }
  }

  const weeklyTarget = Math.max(0, fallbackDailyBudget * 7);
  let maxBucketSpent = weeklyTarget;
  const weeks = buckets.map((b) => {
    const bucketDays = b.end - b.start + 1;
    const bucketTarget = Math.max(0, fallbackDailyBudget * bucketDays);
    if (b.spent > maxBucketSpent) maxBucketSpent = b.spent;
    let status = 'empty';
    if (b.spent > 0) {
      if (bucketTarget > 0 && b.spent > bucketTarget) {
        status = 'over';
      } else if (b.hasTreat) {
        status = 'treat';
      } else {
        status = 'saved';
      }
    }
    return {
      ...b,
      avgPerDay: b.daysLogged > 0 ? Math.round(b.spent / b.daysLogged) : 0,
      bucketTarget,
      status
    };
  });

  const currentAvgPerDay =
    currentMonthDaysLogged > 0 ? Math.round(currentMonthTotal / currentMonthDaysLogged) : 0;
  const prevAvgPerDay =
    prevMonthDaysLogged > 0 ? Math.round(prevMonthTotal / prevMonthDaysLogged) : 0;

  const hasPrevMonthData = prevMonthDaysLogged > 0 && prevAvgPerDay > 0;
  const deltaAvgBaht = hasPrevMonthData ? currentAvgPerDay - prevAvgPerDay : 0;
  const deltaPercent = hasPrevMonthData
    ? Math.round(((currentAvgPerDay - prevAvgPerDay) / prevAvgPerDay) * 100)
    : null;

  return {
    currentMonthLabel: formatMonthLabel(currentMonthKey),
    prevMonthLabel: formatMonthLabel(prevMonthKey),
    weeks,
    chartMax: Math.max(300, Math.ceil((maxBucketSpent * 1.12) / 50) * 50),
    currentMonthTotal,
    currentMonthDaysLogged,
    currentMonthMeals,
    currentAvgPerDay,
    prevMonthTotal,
    prevMonthDaysLogged,
    prevMonthMeals,
    prevAvgPerDay,
    hasPrevMonthData,
    deltaAvgBaht,
    deltaPercent,
    highestDay
  };
}
