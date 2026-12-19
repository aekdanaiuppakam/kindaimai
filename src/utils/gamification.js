import { addDaysISO, formatBaht, getTodayISO, isValidISODate } from './calculator.js';

const THAI_WEEKDAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

export const CAT_LEVELS = [
  { level: 1, minXp: 0, title: 'ลูกแมวหัดจด', badge: '🌱' },
  { level: 2, minXp: 80, title: 'แมวส้มมีวินัย', badge: '🐾' },
  { level: 3, minXp: 200, title: 'นักวางแผนมื้ออร่อย', badge: '🍲' },
  { level: 4, minXp: 400, title: 'เซียนบริหารงบ', badge: '✨' },
  { level: 5, minXp: 700, title: 'เจ้าสัวแมวส้ม', badge: '👑' }
];

export const ACHIEVEMENTS = [
  {
    id: 'first_meal',
    emoji: '✍️',
    title: 'มื้อแรกของน้องส้ม',
    desc: 'บันทึกรายจ่ายค่ากินครั้งแรก',
    rewardCoins: 20,
    isUnlocked: ({ totalMealsLogged }) => totalMealsLogged >= 1
  },
  {
    id: 'consistent_3',
    emoji: '🔥',
    title: 'จดต่อเนื่อง 3 วัน',
    desc: 'จดรายจ่ายสม่ำเสมอ 3 วันติด',
    rewardCoins: 35,
    isUnlocked: ({ bestLoggingStreak, bestStreak }) =>
      bestLoggingStreak >= 3 || bestStreak >= 3
  },
  {
    id: 'treat_planner',
    emoji: '🍲',
    title: 'นักล่ามื้อพิเศษ',
    desc: 'วางแผนและกินมื้อพิเศษสำเร็จ 1 มื้อ',
    rewardCoins: 40,
    isUnlocked: ({ treatsCompleted }) => treatsCompleted >= 1
  },
  {
    id: 'saver_100',
    emoji: '🐷',
    title: 'นักออมมือโปร',
    desc: 'ประหยัดสะสมได้ครบ 100 ฿',
    rewardCoins: 40,
    isUnlocked: ({ netSaved }) => netSaved >= 100
  },
  {
    id: 'consistent_7',
    emoji: '🌟',
    title: 'วินัยครบสัปดาห์',
    desc: 'จดรายจ่ายต่อเนื่องครบ 7 วัน',
    rewardCoins: 60,
    isUnlocked: ({ bestLoggingStreak, bestStreak }) =>
      bestLoggingStreak >= 7 || bestStreak >= 7
  },
  {
    id: 'meal_20',
    emoji: '📒',
    title: 'สมุดจด 20 มื้อ',
    desc: 'บันทึกรายจ่ายสะสมครบ 20 รายการ',
    rewardCoins: 50,
    isUnlocked: ({ totalMealsLogged }) => totalMealsLogged >= 20
  }
];

export const CAT_ACCESSORIES = [
  {
    id: 'none',
    name: 'แบบธรรมชาติ',
    emoji: '🐱',
    coinCost: 0,
    shopExclusive: false,
    unlockHint: 'พร้อมใช้ตั้งแต่เริ่มต้น',
    isUnlocked: () => true
  },
  {
    id: 'bow',
    name: 'โบว์แดงน่ารัก',
    emoji: '🎀',
    coinCost: 20,
    shopExclusive: false,
    unlockHint: 'จดรายจ่ายหรือเติมงบ 1 ครั้ง',
    isUnlocked: ({ checkInDays, totalTopUp }) => checkInDays >= 1 || totalTopUp > 0
  },
  {
    id: 'flower',
    name: 'ดอกซากุระทัดหู',
    emoji: '🌸',
    coinCost: 35,
    shopExclusive: true,
    unlockHint: 'พิเศษเฉพาะร้านเหรียญ • 35 เหรียญ',
    isUnlocked: () => false
  },
  {
    id: 'scarf',
    name: 'ผ้าพันคออบอุ่น',
    emoji: '🧣',
    coinCost: 45,
    shopExclusive: false,
    unlockHint: 'น้องส้มถึง Lv.2 หรือใช้ 45 เหรียญ',
    isUnlocked: ({ level }) => level >= 2
  },
  {
    id: 'sunglasses',
    name: 'แว่นกันแดดสุดคูล',
    emoji: '🕶️',
    coinCost: 60,
    shopExclusive: false,
    unlockHint: 'คุมงบติดกัน 3 วัน หรือประหยัด 100 ฿',
    isUnlocked: ({ bestStreak, netSaved }) => bestStreak >= 3 || netSaved >= 100
  },
  {
    id: 'headphones',
    name: 'หูฟังชิลๆ',
    emoji: '🎧',
    coinCost: 75,
    shopExclusive: true,
    unlockHint: 'พิเศษเฉพาะร้านเหรียญ • 75 เหรียญ',
    isUnlocked: () => false
  },
  {
    id: 'chef',
    name: 'หมวกเชฟนักกิน',
    emoji: '👨‍🍳',
    coinCost: 80,
    shopExclusive: false,
    unlockHint: 'จัดมื้อพิเศษสำเร็จ 1 มื้อ หรือใช้ 80 เหรียญ',
    isUnlocked: ({ treatsCompleted }) => treatsCompleted >= 1
  },
  {
    id: 'crown',
    name: 'มงกุฎเจ้าพ่อคุมงบ',
    emoji: '👑',
    coinCost: 140,
    shopExclusive: false,
    unlockHint: 'ประหยัดครบ 500 ฿ หรือจัดมื้อพิเศษ 3 มื้อ',
    isUnlocked: ({ netSaved, treatsCompleted }) => netSaved >= 500 || treatsCompleted >= 3
  }
];

function dailyClaimRewardForStreakDay(dayIndex) {
  if (dayIndex <= 1) return 10;
  if (dayIndex === 2) return 15;
  return 20;
}

/**
 * Computes total coins earned from daily check-in claims, current claim streak,
 * and today's claimable reward.
 */
export function computeDailyCoinBonus(claimedCoinDates = [], todayISO = getTodayISO()) {
  const validSorted = Array.from(
    new Set((Array.isArray(claimedCoinDates) ? claimedCoinDates : []).filter(isValidISODate))
  ).sort();

  let dailyBonusCoins = 0;
  let running = 0;
  let prevISO = null;

  for (const iso of validSorted) {
    if (prevISO && addDaysISO(prevISO, 1) === iso) {
      running += 1;
    } else {
      running = 1;
    }
    dailyBonusCoins += dailyClaimRewardForStreakDay(running);
    prevISO = iso;
  }

  const claimedSet = new Set(validSorted);
  const claimedToday = claimedSet.has(todayISO);

  let claimStreak = 0;
  let cursor = claimedToday ? todayISO : addDaysISO(todayISO, -1);
  while (claimedSet.has(cursor)) {
    claimStreak += 1;
    cursor = addDaysISO(cursor, -1);
  }

  const nextDailyClaimReward = claimedToday
    ? dailyClaimRewardForStreakDay(claimStreak)
    : dailyClaimRewardForStreakDay(claimStreak + 1);

  return {
    dailyBonusCoins,
    claimedToday,
    claimStreak,
    totalClaimedDays: validSorted.length,
    nextDailyClaimReward
  };
}

/**
 * Computes current & best budget-keeping streaks, logging consistency streaks,
 * and a 7-day dot calendar from the user's dailyLogs.
 */
export function computeStreakAndCalendar(dailyLogs = [], todayISO = getTodayISO()) {
  const logs = Array.isArray(dailyLogs) ? dailyLogs : [];

  const dayMap = new Map();
  for (const log of logs) {
    const dateISO = isValidISODate(log.loggedDateISO) ? log.loggedDateISO : null;
    if (!dateISO || log.isTopUp) continue;
    const entry = dayMap.get(dateISO) || {
      hasRegularCheckIn: false,
      totalSpent: 0,
      expectedDaily: 0,
      hasTreat: false,
      mealCount: 0
    };
    entry.mealCount += 1;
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

  let currentStreak = 0;
  const todayInfo = dayMap.get(todayISO);
  let cursorISO = todayInfo?.hasRegularCheckIn ? todayISO : addDaysISO(todayISO, -1);

  while (true) {
    const info = dayMap.get(cursorISO);
    if (!info || !info.hasRegularCheckIn || !info.withinBudget) break;
    currentStreak += 1;
    cursorISO = addDaysISO(cursorISO, -1);
  }

  const allLoggedDates = Array.from(dayMap.keys()).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  let bestLoggingStreak = 0;
  let runningLog = 0;
  let prevLogISO = null;

  for (const iso of allLoggedDates) {
    if (prevLogISO && addDaysISO(prevLogISO, 1) === iso) {
      runningLog += 1;
    } else {
      runningLog = 1;
    }
    prevLogISO = iso;
    if (runningLog > bestLoggingStreak) bestLoggingStreak = runningLog;
  }

  let currentLoggingStreak = 0;
  let logCursorISO = dayMap.has(todayISO) ? todayISO : addDaysISO(todayISO, -1);
  while (dayMap.has(logCursorISO)) {
    currentLoggingStreak += 1;
    logCursorISO = addDaysISO(logCursorISO, -1);
  }

  return {
    currentStreak,
    bestStreak,
    currentLoggingStreak,
    bestLoggingStreak,
    totalLoggedDays: allLoggedDates.length,
    last7Days
  };
}

/**
 * Computes Nong Som's XP, Level, Achievements, and full Paw Coins economy.
 * Rewards consistent logging, daily check-in & responsible planning (never under-eating).
 */
export function computeNongSomProgress({
  dailyLogs = [],
  stats,
  streakInfo,
  purchasedAccessories = [],
  claimedCoinDates = [],
  todayISO = getTodayISO()
}) {
  const logs = Array.isArray(dailyLogs) ? dailyLogs : [];
  const totalMealsLogged = logs.filter((l) => l && !l.isTopUp).length;
  const totalLoggedDays = streakInfo.totalLoggedDays || stats.checkInDays || 0;

  const dailyBonus = computeDailyCoinBonus(claimedCoinDates, todayISO);

  const achievementMetrics = {
    totalMealsLogged,
    bestLoggingStreak: streakInfo.bestLoggingStreak || 0,
    bestStreak: streakInfo.bestStreak || 0,
    treatsCompleted: stats.treatsCompleted || 0,
    netSaved: stats.netSaved || 0
  };

  const achievements = ACHIEVEMENTS.map((ach) => ({
    ...ach,
    unlocked: ach.isUnlocked(achievementMetrics)
  }));

  const unlockedAchievements = achievements.filter((a) => a.unlocked);

  const xp =
    totalLoggedDays * 20 +
    Math.min(totalMealsLogged, 120) * 5 +
    (stats.daysWithinBudget || 0) * 10 +
    (stats.treatsCompleted || 0) * 35 +
    (streakInfo.bestLoggingStreak || 0) * 12 +
    dailyBonus.totalClaimedDays * 5;

  let currentLevelObj = CAT_LEVELS[0];
  let nextLevelObj = CAT_LEVELS[1] || null;
  for (let i = 0; i < CAT_LEVELS.length; i += 1) {
    if (xp >= CAT_LEVELS[i].minXp) {
      currentLevelObj = CAT_LEVELS[i];
      nextLevelObj = CAT_LEVELS[i + 1] || null;
    }
  }

  const isMaxLevel = !nextLevelObj;
  const xpInLevel = xp - currentLevelObj.minXp;
  const xpSpan = nextLevelObj ? nextLevelObj.minXp - currentLevelObj.minXp : 1;
  const progressPercent = isMaxLevel
    ? 100
    : Math.min(100, Math.max(4, Math.round((xpInLevel / xpSpan) * 100)));

  const loggingCoins = totalLoggedDays * 15;
  const treatCoins = (stats.treatsCompleted || 0) * 25;
  const achievementCoins = unlockedAchievements.reduce((sum, a) => sum + a.rewardCoins, 0);
  const totalCoinsEarned =
    dailyBonus.dailyBonusCoins + loggingCoins + treatCoins + achievementCoins;

  const purchasedSet = new Set(Array.isArray(purchasedAccessories) ? purchasedAccessories : []);
  const spentCoins = CAT_ACCESSORIES.reduce(
    (sum, acc) => (purchasedSet.has(acc.id) ? sum + acc.coinCost : sum),
    0
  );
  const coinBalance = Math.max(0, totalCoinsEarned - spentCoins);

  return {
    level: currentLevelObj.level,
    levelTitle: currentLevelObj.title,
    levelBadge: currentLevelObj.badge,
    nextLevelTitle: nextLevelObj?.title || null,
    xp,
    xpToNext: nextLevelObj ? Math.max(0, nextLevelObj.minXp - xp) : 0,
    progressPercent,
    isMaxLevel,
    totalMealsLogged,
    totalLoggedDays,
    loggingStreak: streakInfo.currentLoggingStreak || 0,
    totalCoinsEarned,
    coinBalance,
    coinSummary: {
      dailyBonusCoins: dailyBonus.dailyBonusCoins,
      loggingCoins,
      treatCoins,
      achievementCoins,
      totalCoinsEarned,
      spentCoins,
      coinBalance,
      claimedToday: dailyBonus.claimedToday,
      claimStreak: dailyBonus.claimStreak,
      totalClaimedDays: dailyBonus.totalClaimedDays,
      nextDailyClaimReward: dailyBonus.nextDailyClaimReward
    },
    achievements,
    unlockedAchievementsCount: unlockedAchievements.length
  };
}

export function getUnlockedAccessories(metrics, purchasedAccessories = []) {
  const purchasedSet = new Set(Array.isArray(purchasedAccessories) ? purchasedAccessories : []);
  return CAT_ACCESSORIES.map((acc) => {
    const unlockedByMilestone = acc.isUnlocked(metrics);
    const unlockedByCoins = purchasedSet.has(acc.id);
    return {
      ...acc,
      unlocked: unlockedByMilestone || unlockedByCoins,
      unlockedByCoins
    };
  });
}

export function formatStreakLabel(streak) {
  if (!streak || streak <= 0) return 'เริ่มจดวันนี้เพื่อสะสมสถิติ';
  return `คุมงบเข้าเป้าติดกัน ${formatBaht(streak)} วัน!`;
}
