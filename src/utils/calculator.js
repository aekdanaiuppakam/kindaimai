/**
 * Core budget calculation engine for "กินได้มั้ย?" (KinDaiMai)
 * Uses safe financial rounding:
 *  - Daily spendable budgets are floored (Math.floor) so you never overshoot your balance.
 *  - Daily saving targets are ceiled (Math.ceil) so you always meet your treat goal.
 */

const EPS = 1e-6;

export const TREAT_PRESETS = [
  { id: 'shabu', emoji: '🍲', name: 'ชาบู', price: 400 },
  { id: 'mookata', emoji: '🥓', name: 'หมูกระทะ', price: 250 },
  { id: 'boba', emoji: '🧋', name: 'ชานมไข่มุก', price: 65 },
  { id: 'cafe', emoji: '☕', name: 'คาเฟ่ + เค้ก', price: 180 },
  { id: 'sushi', emoji: '🍣', name: 'บุฟเฟต์/ซูชิ', price: 599 },
  { id: 'chicken', emoji: '🍗', name: 'ไก่ทอดชุดใหญ่', price: 169 }
];

/** Safe integer floor for spendable daily budgets (prevents overshooting total money). */
export function floorBaht(amount) {
  if (!Number.isFinite(amount)) return 0;
  const floored = Math.floor(amount + EPS);
  return Object.is(floored, -0) ? 0 : floored;
}

/** Safe integer ceil for required daily savings (prevents falling short of target). */
export function ceilBaht(amount) {
  if (!Number.isFinite(amount)) return 0;
  const ceiled = Math.ceil(amount - EPS);
  return Object.is(ceiled, -0) ? 0 : ceiled;
}

export function formatBaht(amount, showDecimals = false) {
  if (!Number.isFinite(amount)) return '0';
  const val = showDecimals ? amount : Math.round(amount);
  const normalized = Object.is(val, -0) ? 0 : val;
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  }).format(normalized);
}

export function formatBahtFloor(amount) {
  return formatBaht(floorBaht(amount), false);
}

export function formatBahtCeil(amount) {
  return formatBaht(ceilBaht(amount), false);
}

export function addDaysFormatted(daysToAdd) {
  const date = new Date();
  date.setDate(date.getDate() + Math.max(0, Math.round(daysToAdd)));
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short'
  }).format(date);
}

/** Returns local calendar date as YYYY-MM-DD (GMT+7 safe). */
export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isValidISODate(iso) {
  return typeof iso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(iso);
}

export function addDaysISO(baseISO, daysToAdd) {
  const safeBase = isValidISODate(baseISO) ? baseISO : getTodayISO();
  const [y, m, d] = safeBase.split('-').map(Number);
  const dt = new Date(y, m - 1, d + Math.round(Number(daysToAdd) || 0));
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function diffCalendarDays(fromISO, toISO) {
  if (!isValidISODate(fromISO) || !isValidISODate(toISO)) return 0;
  const [y1, m1, d1] = fromISO.split('-').map(Number);
  const [y2, m2, d2] = toISO.split('-').map(Number);
  const utc1 = Date.UTC(y1, m1 - 1, d1);
  const utc2 = Date.UTC(y2, m2 - 1, d2);
  return Math.round((utc2 - utc1) / 86400000);
}

export function formatThaiDateISO(iso) {
  if (!isValidISODate(iso)) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short'
  }).format(dt);
}

export function getRealityStatus(dailyAmount, survivalFloor) {
  const safeFloor = Math.max(0, Number.isFinite(survivalFloor) ? survivalFloor : 0);

  if (dailyAmount < -EPS) {
    return {
      level: 'impossible',
      label: 'งบติดลบ!',
      hint: 'เงินไม่พอสำหรับแผนนี้ ลองเพิ่มจำนวนวันเก็บเงินหรือลดราคามื้อพิเศษดูนะ',
      badgeText: 'เกินงบ'
    };
  }
  if (dailyAmount <= EPS) {
    return {
      level: 'danger',
      label: 'งบหมดแล้ว!',
      hint: 'ไม่เหลืองบค่ากินต่อวันแล้ว ลองปรับยอดเงินคงเหลือหรือลดมื้อพิเศษดูนะ',
      badgeText: 'หมดงบ'
    };
  }
  if (dailyAmount + EPS < safeFloor) {
    return {
      level: 'danger',
      label: 'โหมดมาม่า',
      hint: `ต่ำกว่างบกันตายที่ตั้งไว้ (${formatBaht(safeFloor)} ฿/วัน) อาจตึงเกินไปในชีวิตจริง`,
      badgeText: 'ตึงมาก'
    };
  }
  const comfortableThreshold = Math.max(safeFloor + 30, safeFloor * 1.45);
  if (dailyAmount + EPS < comfortableThreshold) {
    return {
      level: 'tight',
      label: 'เริ่มตึงมือ',
      hint: 'ยังอยู่รอดได้ แต่อาจต้องงดของจุกจิกหรือชานมช่วงนี้หน่อยนะ',
      badgeText: 'พอไหว'
    };
  }
  return {
    level: 'comfortable',
    label: 'สบายๆ กินได้!',
    hint: 'งบต่อวันยังเหลือเฟือ จัดมื้อพิเศษได้แบบไม่เครียดเลย',
    badgeText: 'สบายๆ'
  };
}

/**
 * Sums all regular meal expenses logged on a specific calendar date (excludes top-ups and planned treats).
 */
export function computeSpentOnDate(dailyLogs = [], dateISO = getTodayISO()) {
  if (!Array.isArray(dailyLogs)) return 0;
  return dailyLogs.reduce((sum, log) => {
    if (!log || log.isTopUp || log.isTreat) return sum;
    if (log.loggedDateISO === dateISO) {
      return sum + (Number.isFinite(log.amount) ? log.amount : 0);
    }
    return sum;
  }, 0);
}

/**
 * Calculates all three planning modes for a potential treat.
 */
export function simulateTreat({
  remainingBudget,
  daysLeft,
  reservedTotal = 0,
  survivalFloor = 60,
  treatCost = 0,
  daysUntilTreat = 8,
  replaceDayMeal = false
}) {
  const safeDays = Math.min(365, Math.max(1, Math.floor(Number(daysLeft) || 1)));
  const safeRemaining = Math.max(0, Number.isFinite(Number(remainingBudget)) ? Number(remainingBudget) : 0);
  const safeReserved = Math.max(0, Number.isFinite(Number(reservedTotal)) ? Number(reservedTotal) : 0);
  const isOverReserved = safeReserved > safeRemaining + EPS;
  const availableBudget = Math.max(0, safeRemaining - safeReserved);
  const baseDailyBudget = availableBudget / safeDays;
  const baseDailySafe = floorBaht(baseDailyBudget);

  const safeTreatCost = Math.max(0, Number.isFinite(Number(treatCost)) ? Number(treatCost) : 0);
  const safeFloor = Math.max(0, Number.isFinite(Number(survivalFloor)) ? Number(survivalFloor) : 0);
  const hasTreat = safeTreatCost > 0;
  const effectiveReplace = hasTreat && Boolean(replaceDayMeal);

  const effectiveCost = effectiveReplace
    ? Math.max(0, safeTreatCost - baseDailyBudget)
    : safeTreatCost;

  const maxSavingWindow = effectiveReplace ? Math.max(1, safeDays - 1) : safeDays;
  const clampedDaysUntil = Math.min(Math.max(1, Math.floor(Number(daysUntilTreat) || 1)), maxSavingWindow);

  // Mode 1: Countdown / Mission Mode
  const canAffordAtAll = safeTreatCost <= availableBudget + EPS;
  let savePerDay;
  let countdownDaily;
  let countdownAfterDays;

  if (!hasTreat) {
    savePerDay = 0;
    countdownDaily = baseDailyBudget;
    countdownAfterDays = safeDays;
  } else if (effectiveReplace && safeDays === 1) {
    savePerDay = effectiveCost;
    countdownDaily = availableBudget - safeTreatCost;
    countdownAfterDays = 0;
  } else {
    savePerDay = effectiveCost / clampedDaysUntil;
    countdownDaily = baseDailyBudget - savePerDay;
    countdownAfterDays = Math.max(0, safeDays - clampedDaysUntil - (effectiveReplace ? 1 : 0));
  }

  const countdownSafe = floorBaht(countdownDaily);
  const countdownStatus = !canAffordAtAll
    ? {
        level: 'impossible',
        label: 'เกินงบ!',
        hint: 'ราคามื้อพิเศษสูงกว่าเงินที่เหลือใช้ได้ในรอบนี้',
        badgeText: 'เกินงบ'
      }
    : getRealityStatus(countdownSafe, safeFloor);

  // Mode 2: Spread Across Cycle Mode
  let spreadDaily;
  let spreadDaysCount;
  let noOtherDaysLeft = false;
  let spreadStatus;

  if (!hasTreat) {
    spreadDaysCount = safeDays;
    spreadDaily = baseDailyBudget;
    spreadStatus = getRealityStatus(floorBaht(spreadDaily), safeFloor);
  } else if (effectiveReplace && safeDays === 1) {
    noOtherDaysLeft = true;
    spreadDaysCount = 0;
    spreadDaily = availableBudget - safeTreatCost;
    spreadStatus = !canAffordAtAll
      ? {
          level: 'impossible',
          label: 'เกินงบ!',
          hint: 'เงินไม่พอสำหรับมื้อนี้ในวันสุดท้ายของรอบ',
          badgeText: 'เกินงบ'
        }
      : {
          level: 'comfortable',
          label: 'พอดีวันสุดท้าย',
          hint:
            spreadDaily > EPS
              ? `กินได้วันนี้เลย เหลือเงินทอนกลับ ${formatBahtFloor(spreadDaily)} ฿`
              : 'ใช้ครบงบวันสุดท้ายพอดีเป๊ะ!',
          badgeText: 'กินได้เลย'
        };
  } else if (effectiveReplace && safeDays > 1) {
    spreadDaysCount = safeDays - 1;
    spreadDaily = (availableBudget - safeTreatCost) / spreadDaysCount;
    spreadStatus = getRealityStatus(floorBaht(spreadDaily), safeFloor);
  } else {
    spreadDaysCount = safeDays;
    spreadDaily = (availableBudget - safeTreatCost) / spreadDaysCount;
    spreadStatus = getRealityStatus(floorBaht(spreadDaily), safeFloor);
  }

  const spreadSafe = floorBaht(spreadDaily);
  const spreadDiffPerDay = baseDailyBudget - spreadDaily;
  const spreadHasFraction = Math.abs(spreadDaily - spreadSafe) > 0.01 && spreadDaily > 0;

  // Mode 3: Smart Survival Mode
  const maxSavePerDay = baseDailyBudget - safeFloor;
  const maxSafeTreatCycle = Math.max(
    0,
    Math.floor(Math.max(0, maxSavePerDay) * maxSavingWindow + (effectiveReplace ? baseDailyBudget : 0))
  );
  const maxSafeTreatForDays = Math.max(
    0,
    Math.floor(Math.max(0, maxSavePerDay) * clampedDaysUntil + (effectiveReplace ? baseDailyBudget : 0))
  );
  const minNonNegativeDays =
    hasTreat && baseDailyBudget > EPS
      ? Math.max(1, Math.ceil(effectiveCost / baseDailyBudget - EPS))
      : null;
  let smartPlan;

  if (!hasTreat) {
    smartPlan = {
      feasible: true,
      fitsThisCycle: true,
      recommendedDays: null,
      dailyDuringSaving: baseDailyBudget,
      savePerDay: 0,
      targetDateLabel: null,
      maxAffordableTreat: maxSafeTreatCycle,
      message: 'ยังไม่ได้เลือกมื้อพิเศษ เลือกเมนูด้านบนเพื่อคำนวณจำนวนวันที่ต้องเก็บเงิน'
    };
  } else if (!canAffordAtAll) {
    smartPlan = {
      feasible: false,
      fitsThisCycle: false,
      recommendedDays: null,
      dailyDuringSaving: baseDailyBudget,
      savePerDay: 0,
      targetDateLabel: null,
      maxAffordableTreat: maxSafeTreatCycle,
      message: `ราคามื้อนี้เกินงบที่เหลืออยู่ (${formatBahtFloor(availableBudget)} ฿) แนะนำลดราคามื้อพิเศษลง`
    };
  } else if (effectiveCost <= EPS) {
    smartPlan = {
      feasible: true,
      fitsThisCycle: true,
      recommendedDays: 1,
      dailyDuringSaving: baseDailyBudget,
      savePerDay: 0,
      targetDateLabel: addDaysFormatted(0),
      maxAffordableTreat: maxSafeTreatCycle,
      message: 'มื้อนี้ราคาไม่เกินงบปกติต่อวัน กินวันนี้ได้เลยไม่ต้องเก็บเพิ่ม!'
    };
  } else if (maxSavePerDay <= EPS) {
    smartPlan = {
      feasible: false,
      fitsThisCycle: false,
      recommendedDays: null,
      dailyDuringSaving: baseDailyBudget,
      savePerDay: 0,
      targetDateLabel: null,
      maxAffordableTreat: 0,
      message: `งบปกติตอนนี้ (${formatBahtFloor(baseDailyBudget)} ฿/วัน) อยู่ที่ระดับงบกันตายแล้ว แนะนำลดงบกันตายหรือรอรอบเดือนหน้า`
    };
  } else {
    const recommendedDays = Math.max(1, Math.ceil(effectiveCost / maxSavePerDay - EPS));
    const fitsThisCycle = recommendedDays <= maxSavingWindow && canAffordAtAll;
    const actualSavePerDay = effectiveCost / recommendedDays;
    const dailyDuringSaving = baseDailyBudget - actualSavePerDay;

    smartPlan = {
      feasible: true,
      fitsThisCycle,
      recommendedDays,
      dailyDuringSaving,
      savePerDay: actualSavePerDay,
      targetDateLabel: addDaysFormatted(recommendedDays),
      maxAffordableTreat: maxSafeTreatCycle,
      message: fitsThisCycle
        ? `เก็บวันละ ${formatBahtCeil(actualSavePerDay)} ฿ เป็นเวลา ${recommendedDays} วัน จะยังเหลือใช้วันละ ${formatBahtFloor(dailyDuringSaving)} ฿`
        : `ต้องใช้เวลาเก็บ ${recommendedDays} วัน (เกินรอบ ${safeDays} วันที่เหลือ) ถ้างบไม่ต่ำกว่ากันตาย แนะนำราคามื้อนี้ไม่เกิน ${formatBahtFloor(maxSafeTreatCycle)} ฿`
    };
  }

  const resolveLockGuard = (dailyVal) => {
    if (!hasTreat || !canAffordAtAll || dailyVal < 0) return 'blocked';
    if (safeFloor > 0 && dailyVal < safeFloor) return 'confirm';
    return 'allowed';
  };

  const countdownLockGuard = resolveLockGuard(countdownSafe);
  const spreadLockGuard = resolveLockGuard(spreadSafe);

  return {
    hasTreat,
    availableBudget,
    isOverReserved,
    overReservedAmount: Math.max(0, safeReserved - safeRemaining),
    baseDailyBudget,
    baseDailySafe,
    effectiveCost,
    effectiveReplace,
    savedByReplacingMeal: effectiveReplace ? Math.min(safeTreatCost, baseDailyBudget) : 0,
    canAffordAtAll,
    maxSavingWindow,
    clampedDaysUntil,
    maxSafeTreatCycle,
    maxSafeTreatForDays,
    minNonNegativeDays:
      minNonNegativeDays && minNonNegativeDays <= maxSavingWindow ? minNonNegativeDays : null,
    countdown: {
      savingDays: clampedDaysUntil,
      savePerDay,
      savePerDaySafe: ceilBaht(savePerDay),
      dailyBudget: countdownDaily,
      dailySafe: countdownSafe,
      normalAfterDays: countdownAfterDays,
      normalDailyBudget: baseDailyBudget,
      normalDailySafe: baseDailySafe,
      targetDateLabel: addDaysFormatted(effectiveReplace && safeDays === 1 ? 0 : clampedDaysUntil),
      status: countdownStatus,
      lockGuard: countdownLockGuard
    },
    spread: {
      dailyBudget: spreadDaily,
      dailySafe: spreadSafe,
      hasFraction: spreadHasFraction,
      spreadDaysCount,
      noOtherDaysLeft,
      diffPerDay: Math.max(0, spreadDiffPerDay),
      extraPerDay: Math.max(0, -spreadDiffPerDay),
      status: spreadStatus,
      lockGuard: spreadLockGuard
    },
    smart: smartPlan
  };
}

/**
 * Computes the real active budget schedule from start-of-day balance and all locked treats.
 * Supports meal-by-meal tracking: pass `spentToday` so today's allowance stays stable
 * while `todayRemaining = todaySafeBudget - spentToday` updates live with every meal!
 */
export function computeActivePlan({
  remainingBudget,
  daysLeft,
  survivalFloor = 60,
  plannedTreats = [],
  spentToday = 0
}) {
  const safeDays = Math.min(365, Math.max(1, Math.floor(Number(daysLeft) || 1)));
  const safeRemaining = Math.max(0, Number.isFinite(Number(remainingBudget)) ? Number(remainingBudget) : 0);
  const safeSpentToday = Math.max(0, Number.isFinite(Number(spentToday)) ? Number(spentToday) : 0);
  const startOfDayBudget = safeRemaining + safeSpentToday;
  const safeFloor = Math.max(0, Number.isFinite(Number(survivalFloor)) ? Number(survivalFloor) : 0);
  const treats = Array.isArray(plannedTreats) ? plannedTreats : [];

  const spreadTreats = treats.filter((t) => t.mode === 'spread');
  const countdownTreats = treats.filter((t) => t.mode !== 'spread');

  const totalCost = treats.reduce((sum, t) => sum + (Number(t.cost) || 0), 0);
  const spreadTotal = spreadTreats.reduce((sum, t) => sum + (Number(t.cost) || 0), 0);
  const isOverReserved = totalCost > safeRemaining + EPS;
  const overReservedAmount = Math.max(0, totalCost - safeRemaining);

  const totalSavedForCountdowns = countdownTreats.reduce((sum, t) => {
    const cost = Math.max(0, Number(t.cost) || 0);
    const saved = Math.max(0, Math.min(cost, Number(t.savedSoFar) || 0));
    return sum + saved;
  }, 0);

  // Pool at the START of today available for regular daily food
  const unreservedPool = Math.max(0, startOfDayBudget - spreadTotal - totalSavedForCountdowns);
  const normalDailyBudget = unreservedPool / safeDays;
  const normalDailySafe = floorBaht(normalDailyBudget);
  const fullReserveAvailable = Math.max(0, safeRemaining - totalCost);

  const missions = countdownTreats.map((t) => {
    const cost = Math.max(0, Number(t.cost) || 0);
    const replaceDayMeal = Boolean(t.replaceDayMeal);
    const maxReplaceAllowance = replaceDayMeal ? Math.min(cost, normalDailyBudget) : 0;
    const savedSoFar = Math.max(0, Math.min(cost, Number(t.savedSoFar) || 0));

    const stillToSave = Math.max(0, cost - savedSoFar - maxReplaceAllowance);
    const rawDays = Number.isFinite(t.remainingSavingDays)
      ? Math.floor(t.remainingSavingDays)
      : Math.floor(Number(t.daysUntil) || 1);
    const effectiveSavingDays = Math.min(safeDays, Math.max(0, rawDays));
    const isReady =
      stillToSave <= EPS ||
      (effectiveSavingDays === 0 && savedSoFar + maxReplaceAllowance + EPS >= cost);

    const isLastDayReplace = replaceDayMeal && safeDays === 1 && !isReady;
    const savePerDay = isReady
      ? 0
      : effectiveSavingDays > 0
        ? stillToSave / effectiveSavingDays
        : stillToSave;

    const totalTargetForSaving = Math.max(0, cost - maxReplaceAllowance);
    const progressPercent =
      cost <= EPS || isReady || totalTargetForSaving <= EPS
        ? 100
        : Math.max(0, Math.min(100, (savedSoFar / totalTargetForSaving) * 100));

    const targetDateLabel = isReady
      ? 'พร้อมกินแล้ว!'
      : effectiveSavingDays > 0
        ? addDaysFormatted(effectiveSavingDays)
        : t.targetDateLabel || '-';

    return {
      ...t,
      cost,
      savedSoFar,
      stillToSave,
      maxReplaceAllowance,
      remainingSavingDays: effectiveSavingDays,
      savePerDay,
      savePerDaySafe: ceilBaht(savePerDay),
      isReady,
      isLastDayReplace,
      progressPercent,
      targetDateLabel
    };
  });

  const activeMissions = missions.filter((m) => !m.isReady && m.stillToSave > EPS);
  const readyMissions = missions.filter((m) => m.isReady);

  const segments = [];
  if (activeMissions.length > 0) {
    const boundarySet = new Set();
    let hasZeroDayMission = false;
    for (const m of activeMissions) {
      if (m.remainingSavingDays > 0) {
        boundarySet.add(m.remainingSavingDays);
      } else {
        hasZeroDayMission = true;
      }
    }
    const boundaries = Array.from(boundarySet).sort((a, b) => a - b);

    if (hasZeroDayMission && boundaries.length === 0) {
      const saveTotal = activeMissions.reduce((sum, m) => sum + m.savePerDay, 0);
      const daily = normalDailyBudget - saveTotal;
      const dailySafe = floorBaht(daily);
      segments.push({
        type: 'mission',
        label:
          activeMissions.length === 1
            ? `เก็บเพิ่มให้${activeMissions[0].name}`
            : 'เก็บเพิ่มให้ภารกิจพิเศษ',
        days: 1,
        dailyBudget: isOverReserved ? Math.min(daily, -overReservedAmount) : daily,
        dailySafe: isOverReserved ? Math.min(dailySafe, -ceilBaht(overReservedAmount)) : dailySafe,
        savePerDay: saveTotal,
        savePerDaySafe: ceilBaht(saveTotal),
        missions: activeMissions,
        status: isOverReserved
          ? { level: 'impossible', label: 'เกินงบ!', hint: 'ยอดกันไว้เกินเงินที่เหลือ', badgeText: 'เกินงบ' }
          : getRealityStatus(dailySafe, safeFloor)
      });
    } else {
      let prevDay = 0;
      for (const endDay of boundaries) {
        const spanDays = endDay - prevDay;
        if (spanDays <= 0) continue;
        const covering = activeMissions.filter((m) => m.remainingSavingDays >= endDay);
        const saveTotal = covering.reduce((sum, m) => sum + m.savePerDay, 0);
        const daily = normalDailyBudget - saveTotal;
        const dailySafe = floorBaht(daily);
        const isFirst = prevDay === 0;
        segments.push({
          type: 'mission',
          label:
            covering.length === 1
              ? isFirst
                ? `ช่วงภารกิจ${covering[0].name}`
                : `เหลือเก็บ${covering[0].name}`
              : isFirst
                ? `ช่วงภารกิจ (${covering.length} รายการ)`
                : `เก็บต่อ (${covering.length} รายการ)`,
          startDay: prevDay + 1,
          endDay,
          days: spanDays,
          dailyBudget: daily,
          dailySafe,
          savePerDay: saveTotal,
          savePerDaySafe: ceilBaht(saveTotal),
          missions: covering,
          status: getRealityStatus(dailySafe, safeFloor)
        });
        prevDay = endDay;
      }

      const afterDays = Math.max(0, safeDays - prevDay);
      if (afterDays > 0) {
        segments.push({
          type: 'normal',
          label: spreadTreats.length > 0 ? 'หลังจากนั้น (งบหลังหักถัว)' : 'หลังจากนั้นกลับมาปกติ',
          startDay: prevDay + 1,
          endDay: safeDays,
          days: afterDays,
          dailyBudget: normalDailyBudget,
          dailySafe: normalDailySafe,
          savePerDay: 0,
          savePerDaySafe: 0,
          missions: [],
          status: getRealityStatus(normalDailySafe, safeFloor)
        });
      }
    }
  }

  const hasActiveMission = activeMissions.length > 0;
  const hasReadyMission = readyMissions.length > 0;
  const todaySegment = hasActiveMission ? segments[0] : null;
  const todayBudget = hasActiveMission ? todaySegment.dailyBudget : normalDailyBudget;
  const todaySafeBudget = hasActiveMission ? todaySegment.dailySafe : normalDailySafe;
  const todaySavePerDay = hasActiveMission ? todaySegment.savePerDay : 0;
  const todayRemaining = todaySafeBudget - safeSpentToday;
  const todayProgressPercent =
    todaySafeBudget > 0 ? Math.min(100, Math.max(0, (safeSpentToday / todaySafeBudget) * 100)) : 100;

  let modeSummary = 'normal';
  if (hasActiveMission) modeSummary = 'mission';
  else if (spreadTreats.length > 0) modeSummary = 'spread';
  else if (hasReadyMission) modeSummary = 'ready';

  return {
    modeSummary,
    startOfDayBudget,
    totalCost,
    spreadTotal,
    totalSavedForCountdowns,
    isOverReserved,
    overReservedAmount,
    fullReserveAvailable,
    normalDailyBudget,
    normalDailySafe,
    todayBudget,
    todaySafeBudget,
    spentToday: safeSpentToday,
    todayRemaining,
    todayProgressPercent,
    todaySavePerDay,
    todaySavePerDaySafe: ceilBaht(todaySavePerDay),
    hasActiveMission,
    hasReadyMission,
    spreadTreats,
    missions,
    activeMissions,
    readyMissions,
    segments,
    todayStatus:
      isOverReserved && todaySafeBudget <= 0
        ? {
            level: 'impossible',
            label: 'เกินงบ!',
            hint: 'ยอดที่กันไว้เกินเงินที่เหลืออยู่',
            badgeText: 'เกินงบ'
          }
        : getRealityStatus(todaySafeBudget, safeFloor)
  };
}

/**
 * Allocates saved progress for active missions when a calendar day finishes.
 */
export function allocateDailyProgress({ plannedTreats, activePlan, spentAmount }) {
  const safeSpent = Math.max(0, Number.isFinite(spentAmount) ? spentAmount : 0);
  const surplusOverNormal = Math.max(0, activePlan.normalDailyBudget - safeSpent);

  const activeMap = new Map(activePlan.activeMissions.map((m) => [m.id, m]));
  const totalScheduledSave = activePlan.activeMissions.reduce((sum, m) => sum + m.savePerDay, 0);

  let totalSavedAdded = 0;
  const deltas = [];

  const nextTreats = plannedTreats.map((treat) => {
    const mission = activeMap.get(treat.id);
    if (!mission) return treat;

    const prevSaved = Number.isFinite(treat.savedSoFar) ? treat.savedSoFar : 0;
    const prevDays = Number.isFinite(treat.remainingSavingDays)
      ? Math.max(0, Math.floor(treat.remainingSavingDays))
      : Math.max(0, Math.floor(Number(treat.daysUntil) || 0));

    let targetAdd = 0;
    if (surplusOverNormal >= totalScheduledSave - EPS) {
      targetAdd = mission.savePerDay;
    } else if (totalScheduledSave > EPS && surplusOverNormal > 0) {
      targetAdd = (surplusOverNormal * mission.savePerDay) / totalScheduledSave;
    }

    const savedAdded = Math.max(0, Math.min(mission.stillToSave, targetAdd));
    const nextDays = Math.max(0, prevDays - 1);
    const daysDeducted = prevDays - nextDays;

    totalSavedAdded += savedAdded;
    deltas.push({
      id: treat.id,
      savedAdded,
      daysDeducted
    });

    return {
      ...treat,
      savedSoFar: prevSaved + savedAdded,
      remainingSavingDays: nextDays
    };
  });

  return {
    nextTreats,
    deltas,
    totalSavedAdded
  };
}

/**
 * Synchronizes saved daysLeft & active countdown missions automatically at midnight rollover.
 * When a new calendar day starts, settles yesterday's mission saving progress automatically!
 */
export function syncStateWithCalendar(state, todayISO = getTodayISO()) {
  if (!state || !state.budget) {
    return { state, rolledDays: 0, changed: false };
  }

  const budget = state.budget;
  const lastActiveISO = isValidISODate(budget.lastActiveDateISO) ? budget.lastActiveDateISO : null;

  // Backfill targetEndDateISO / lastActiveDateISO on first run without altering daysLeft
  if (!isValidISODate(budget.targetEndDateISO)) {
    const computedEnd = addDaysISO(todayISO, budget.daysLeft);
    return {
      state: {
        ...state,
        budget: {
          ...budget,
          targetEndDateISO: computedEnd,
          lastActiveDateISO: todayISO
        }
      },
      rolledDays: 0,
      changed: true
    };
  }

  const rawRemaining = diffCalendarDays(todayISO, budget.targetEndDateISO);
  const nextDaysLeft = Math.min(365, Math.max(1, rawRemaining));
  const rolledDays = Math.max(0, budget.daysLeft - nextDaysLeft);

  let nextTreats = state.plannedTreats || [];
  let treatsChanged = false;

  // If at least 1 calendar day has passed since lastActiveISO, settle mission savings for elapsed days
  if (lastActiveISO && diffCalendarDays(lastActiveISO, todayISO) > 0 && nextTreats.length > 0) {
    const spentPrevDay = computeSpentOnDate(state.dailyLogs, lastActiveISO);
    const prevPlan = computeActivePlan({
      remainingBudget: budget.remainingBudget,
      daysLeft: budget.daysLeft,
      survivalFloor: budget.survivalFloor,
      plannedTreats: nextTreats,
      spentToday: spentPrevDay
    });

    if (prevPlan.activeMissions.length > 0) {
      const settled = allocateDailyProgress({
        plannedTreats: nextTreats,
        activePlan: prevPlan,
        spentAmount: spentPrevDay
      });
      nextTreats = settled.nextTreats;
      treatsChanged = true;
    }

    // Align remainingSavingDays with targetDateISO for any multi-day gap
    nextTreats = nextTreats.map((treat) => {
      if (treat.mode === 'spread' || !isValidISODate(treat.targetDateISO)) return treat;
      const rawTreatDays = diffCalendarDays(todayISO, treat.targetDateISO);
      const nextTreatDays = Math.min(nextDaysLeft, Math.max(0, rawTreatDays));
      if (nextTreatDays !== treat.remainingSavingDays) {
        treatsChanged = true;
        return { ...treat, remainingSavingDays: nextTreatDays };
      }
      return treat;
    });
  }

  if (nextDaysLeft === budget.daysLeft && lastActiveISO === todayISO && !treatsChanged) {
    return { state, rolledDays: 0, changed: false };
  }

  return {
    state: {
      ...state,
      budget: {
        ...budget,
        daysLeft: nextDaysLeft,
        lastActiveDateISO: todayISO
      },
      plannedTreats: nextTreats
    },
    rolledDays,
    changed: true
  };
}

/**
 * Aggregates meal-by-meal logs per calendar date to compute accurate monthly stats.
 */
export function computeMonthlyStats(dailyLogs = [], todayISO = getTodayISO()) {
  const logs = Array.isArray(dailyLogs) ? dailyLogs : [];
  let totalSpent = 0;
  let totalTopUp = 0;
  let treatsCompleted = 0;
  let mealsTodayCount = 0;
  let spentToday = 0;

  // Group regular meal logs by calendar date (fallback key for legacy logs without loggedDateISO)
  const dayGroups = new Map();

  for (const log of logs) {
    const amount = Number.isFinite(log.amount) ? log.amount : 0;
    if (log.isTopUp) {
      totalTopUp += amount;
      continue;
    }
    totalSpent += amount;
    if (log.isTreat) {
      treatsCompleted += 1;
      continue;
    }

    const key = isValidISODate(log.loggedDateISO) ? log.loggedDateISO : `legacy_${log.id}`;
    if (log.loggedDateISO === todayISO) {
      mealsTodayCount += 1;
      spentToday += amount;
    }

    const group = dayGroups.get(key) || { spent: 0, expected: 0 };
    group.spent += amount;
    if (Number.isFinite(log.expectedDaily) && log.expectedDaily > 0) {
      group.expected = Math.max(group.expected, log.expectedDaily);
    }
    dayGroups.set(key, group);
  }

  let netSaved = 0;
  let daysWithinBudget = 0;
  let daysOverBudget = 0;

  for (const [, group] of dayGroups.entries()) {
    if (group.expected > 0) {
      netSaved += group.expected - group.spent;
      if (group.spent <= group.expected) {
        daysWithinBudget += 1;
      } else {
        daysOverBudget += 1;
      }
    }
  }

  return {
    totalSpent,
    totalTopUp,
    netSaved,
    treatsCompleted,
    checkInDays: dayGroups.size,
    daysWithinBudget,
    daysOverBudget,
    mealsTodayCount,
    spentToday,
    checkedInToday: mealsTodayCount > 0
  };
}
