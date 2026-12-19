import { addDaysISO, formatBaht, getTodayISO, isValidISODate } from './calculator.js';

const THAI_WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export const CAT_ACCESSORIES = [
  {
    id: 'none',
    name: 'แบบธรรมชาติ',
    emoji: '🐱',
    unlockHint: 'พร้อมใช้ตั้งแต่เริ่มต้น',
    isUnlocked: () => true
  },
  {
    id: 'bow',
    name: 'โบว์แดงน่ารัก',
    emoji: '🎀',
    unlockHint: 'เช็กอินหรือเติมงบอย่างน้อย 1 ครั้ง',
    isUnlocked: ({ checkInDays, totalTopUp }) => checkInDays >= 1 || totalTopUp > 0
  },
  {
    id: 'sunglasses',
    name: 'แว่นกันแดดสุดคูล',
    emoji: '🕶️',
    unlockHint: 'คุมงบติดกัน 3 วัน หรือประหยัดสะสมครบ 100 ฿',
    isUnlocked: ({ bestStreak, netSaved }) => bestStreak >= 3 || netSaved >= 100
  },
  {
    id: 'chef',
    name: 'หมวกเชฟนักกิน',
    emoji: '👨‍🍳',
    unlockHint: 'จัดมื้อพิเศษสำเร็จอย่างน้อย 1 มื้อ',
    isUnlocked: ({ treatsCompleted }) => treatsCompleted >= 1
  },
  {
    id: 'crown',
    name: 'มงกุฎเจ้าพ่อคุมงบ',
    emoji: '👑',
    unlockHint: 'ประหยัดสะสมครบ 500 ฿ หรือจัดมื้อพิเศษครบ 3 มื้อ',
    isUnlocked: ({ netSaved, treatsCompleted }) => netSaved >= 500 || treatsCompleted >= 3
  }
];

/**
 * Computes current & best budget-keeping streaks plus a 7-day dot calendar
 * from the user's dailyLogs.
 */
export function computeStreakAndCalendar(dailyLogs = [], todayISO = getTodayISO()) {
  const logs = Array.isArray(dailyLogs) ? dailyLogs : [];

  // Group meal-by-meal logs by date ISO
  const dayMap = new Map();
  for (const log of logs) {
    const dateISO = isValidISODate(log.loggedDateISO) ? log.loggedDateISO : null;
    if (!dateISO || log.isTopUp) continue;
    const entry = dayMap.get(dateISO) || {
      hasRegularCheckIn: false,
      totalSpent: 0,
      expectedDaily: 0,
      hasTreat: false
    };
    if (log.isTreat) {
      entry.hasTreat = true;
    } else {
      entry.hasRegularCheckIn = true;
      entry.totalSpent += Number.isFinite(log.amount) ? log.amount : 0;
      if (Number.isFinite(log.expectedDaily) && log.expectedDaily > 0) {
        entry.expectedDaily = Math.max(entry.expectedDaily, log.expectedDaily);
      }
    }
    dayMap.set(dateISO, entry);
  }

  for (const [, entry] of dayMap.entries()) {
    entry.withinBudget =
      entry.expectedDaily > 0 ? entry.totalSpent <= entry.expectedDaily : true;
  }

  // Build 7-day history strip (oldest -> today)
  const last7Days = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const iso = addDaysISO(todayISO, offset);
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const weekday = THAI_WEEKDAYS[dt.getDay()];
    const info = dayMap.get(iso);

    let status = 'none';
    if (info) {
      if (info.hasRegularCheckIn) {
        status = info.withinBudget ? 'saved' : 'over';
      } else if (info.hasTreat) {
        status = 'treat';
      }
    }

    last7Days.push({
      iso,
      dayNum: d,
      weekday,
      isToday: offset === 0,
      status
    });
  }

  // Compute current & best streak across chronological check-in dates
  const checkInDates = Array.from(dayMap.entries())
    .filter(([, info]) => info.hasRegularCheckIn)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

  let bestStreak = 0;
  let running = 0;
  let prevGoodISO = null;

  for (const [iso, info] of checkInDates) {
    if (!info.withinBudget) {
      running = 0;
      prevGoodISO = null;
      continue;
    }
    if (prevGoodISO && addDaysISO(prevGoodISO, 1) === iso) {
      running += 1;
    } else {
      running = 1;
    }
    prevGoodISO = iso;
    if (running > bestStreak) bestStreak = running;
  }

  // Current streak counts backwards from today (or yesterday if user hasn't checked in yet today)
  let currentStreak = 0;
  const todayInfo = dayMap.get(todayISO);
  let cursorISO = todayInfo?.hasRegularCheckIn ? todayISO : addDaysISO(todayISO, -1);

  while (true) {
    const info = dayMap.get(cursorISO);
    if (!info || !info.hasRegularCheckIn || !info.withinBudget) break;
    currentStreak += 1;
    cursorISO = addDaysISO(cursorISO, -1);
  }

  return {
    currentStreak,
    bestStreak,
    last7Days
  };
}

export function getUnlockedAccessories(metrics) {
  return CAT_ACCESSORIES.map((acc) => ({
    ...acc,
    unlocked: acc.isUnlocked(metrics)
  }));
}

export function formatStreakLabel(streak) {
  if (!streak || streak <= 0) return 'เริ่มเช็กอินวันนี้เพื่อสะสมสถิติ';
  return `คุมงบเข้าเป้าติดกัน ${formatBaht(streak)} วัน!`;
}
