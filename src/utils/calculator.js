/**
 * Core budget calculation engine for "กินได้มั้ย?" (KinDaiMai)
 * Kept pure and framework-agnostic so it can be shared with a backend later.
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

export function formatBaht(amount, showDecimals = false) {
  if (!Number.isFinite(amount)) return '0';
  const rounded = showDecimals ? amount : Math.round(amount);
  const normalized = Object.is(rounded, -0) ? 0 : rounded;
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  }).format(normalized);
}

export function addDaysFormatted(daysToAdd) {
  const date = new Date();
  date.setDate(date.getDate() + Math.max(0, Math.round(daysToAdd)));
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short'
  }).format(date);
}

/**
 * Returns local calendar date as YYYY-MM-DD (avoids UTC timezone shift in Thailand GMT+7).
 */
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

  const safeTreatCost = Math.max(0, Number.isFinite(Number(treatCost)) ? Number(treatCost) : 0);
  const safeFloor = Math.max(0, Number.isFinite(Number(survivalFloor)) ? Number(survivalFloor) : 0);
  const hasTreat = safeTreatCost > 0;
  const effectiveReplace = hasTreat && Boolean(replaceDayMeal);

  // If replacing the treat day's regular food budget, we only need the extra difference.
  const effectiveCost = effectiveReplace
    ? Math.max(0, safeTreatCost - baseDailyBudget)
    : safeTreatCost;

  const maxSavingWindow = effectiveReplace ? Math.max(1, safeDays - 1) : safeDays;
  const clampedDaysUntil = Math.min(Math.max(1, Math.floor(Number(daysUntilTreat) || 1)), maxSavingWindow);

  // Mode 1: Countdown / Saving Mode
  const canAffordAtAll = safeTreatCost <= availableBudget + EPS;
  let savePerDay;
  let countdownDaily;
  let countdownAfterDays;

  if (!hasTreat) {
    savePerDay = 0;
    countdownDaily = baseDailyBudget;
    countdownAfterDays = safeDays;
  } else if (effectiveReplace && safeDays === 1) {
    // Only 1 day left and this meal replaces that entire day: leftover is available - treatCost.
    savePerDay = effectiveCost;
    countdownDaily = availableBudget - safeTreatCost;
    countdownAfterDays = 0;
  } else {
    savePerDay = effectiveCost / clampedDaysUntil;
    countdownDaily = baseDailyBudget - savePerDay;
    countdownAfterDays = Math.max(0, safeDays - clampedDaysUntil - (effectiveReplace ? 1 : 0));
  }

  const countdownStatus = !canAffordAtAll
    ? {
        level: 'impossible',
        label: 'เกินงบ!',
        hint: 'ราคามื้อพิเศษสูงกว่าเงินที่เหลือใช้ได้ในรอบนี้',
        badgeText: 'เกินงบ'
      }
    : getRealityStatus(countdownDaily, safeFloor);

  // Mode 2: Spread Across Cycle Mode
  let spreadDaily;
  let spreadDaysCount;
  let noOtherDaysLeft = false;
  let spreadStatus;

  if (!hasTreat) {
    spreadDaysCount = safeDays;
    spreadDaily = baseDailyBudget;
    spreadStatus = getRealityStatus(spreadDaily, safeFloor);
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
              ? `กินได้วันนี้เลย เหลือเงินทอนกลับ ${formatBaht(spreadDaily)} ฿`
              : 'ใช้ครบงบวันสุดท้ายพอดีเป๊ะ!',
          badgeText: 'กินได้เลย'
        };
  } else if (effectiveReplace && safeDays > 1) {
    spreadDaysCount = safeDays - 1;
    spreadDaily = (availableBudget - safeTreatCost) / spreadDaysCount;
    spreadStatus = getRealityStatus(spreadDaily, safeFloor);
  } else {
    spreadDaysCount = safeDays;
    spreadDaily = (availableBudget - safeTreatCost) / spreadDaysCount;
    spreadStatus = getRealityStatus(spreadDaily, safeFloor);
  }

  const spreadDiffPerDay = baseDailyBudget - spreadDaily;

  // Mode 3: Smart Survival Mode (minimum days needed so daily >= survivalFloor)
  const maxSavePerDay = baseDailyBudget - safeFloor;
  let smartPlan;

  if (!hasTreat) {
    smartPlan = {
      feasible: true,
      fitsThisCycle: true,
      recommendedDays: null,
      dailyDuringSaving: baseDailyBudget,
      savePerDay: 0,
      targetDateLabel: null,
      maxAffordableTreat: Math.max(0, Math.floor(Math.max(0, maxSavePerDay) * safeDays)),
      message: 'ยังไม่ได้เลือกมื้อพิเศษ เลือกเมนูด้านบนเพื่อคำนวณจำนวนวันที่ต้องเก็บเงิน'
    };
  } else if (!canAffordAtAll) {
    const maxAffordableTreat = Math.max(
      0,
      Math.floor(Math.max(0, maxSavePerDay) * maxSavingWindow + (effectiveReplace ? baseDailyBudget : 0))
    );
    smartPlan = {
      feasible: false,
      fitsThisCycle: false,
      recommendedDays: null,
      dailyDuringSaving: baseDailyBudget,
      savePerDay: 0,
      targetDateLabel: null,
      maxAffordableTreat,
      message: `ราคามื้อนี้เกินงบที่เหลืออยู่ (${formatBaht(availableBudget)} ฿) แนะนำลดราคามื้อพิเศษลง`
    };
  } else if (effectiveCost <= EPS) {
    smartPlan = {
      feasible: true,
      fitsThisCycle: true,
      recommendedDays: 1,
      dailyDuringSaving: baseDailyBudget,
      savePerDay: 0,
      targetDateLabel: addDaysFormatted(0),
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
      message: `งบปกติตอนนี้ (${formatBaht(baseDailyBudget)} ฿/วัน) อยู่ที่ระดับงบกันตายแล้ว แนะนำลดงบกันตายหรือรอรอบเดือนหน้า`
    };
  } else {
    const recommendedDays = Math.max(1, Math.ceil(effectiveCost / maxSavePerDay - EPS));
    const fitsThisCycle = recommendedDays <= maxSavingWindow && canAffordAtAll;
    const actualSavePerDay = effectiveCost / recommendedDays;
    const dailyDuringSaving = baseDailyBudget - actualSavePerDay;
    const maxAffordableTreat = Math.floor(
      maxSavePerDay * maxSavingWindow + (effectiveReplace ? baseDailyBudget : 0)
    );

    smartPlan = {
      feasible: true,
      fitsThisCycle,
      recommendedDays,
      dailyDuringSaving,
      savePerDay: actualSavePerDay,
      targetDateLabel: addDaysFormatted(recommendedDays),
      maxAffordableTreat,
      message: fitsThisCycle
        ? `เก็บวันละ ${formatBaht(actualSavePerDay)} ฿ เป็นเวลา ${recommendedDays} วัน จะยังเหลือใช้วันละ ${formatBaht(dailyDuringSaving)} ฿`
        : `ต้องใช้เวลาเก็บ ${recommendedDays} วัน (เกินรอบ ${safeDays} วันที่เหลือ) ถ้างบไม่ตึงกว่ากันตาย กินได้สูงสุดประมาณ ${formatBaht(maxAffordableTreat)} ฿`
    };
  }

  return {
    hasTreat,
    availableBudget,
    isOverReserved,
    overReservedAmount: Math.max(0, safeReserved - safeRemaining),
    baseDailyBudget,
    effectiveCost,
    effectiveReplace,
    savedByReplacingMeal: effectiveReplace ? Math.min(safeTreatCost, baseDailyBudget) : 0,
    canAffordAtAll,
    maxSavingWindow,
    clampedDaysUntil,
    countdown: {
      savingDays: clampedDaysUntil,
      savePerDay,
      dailyBudget: countdownDaily,
      normalAfterDays: countdownAfterDays,
      normalDailyBudget: baseDailyBudget,
      targetDateLabel: addDaysFormatted(effectiveReplace && safeDays === 1 ? 0 : clampedDaysUntil),
      status: countdownStatus
    },
    spread: {
      dailyBudget: spreadDaily,
      spreadDaysCount,
      noOtherDaysLeft,
      diffPerDay: Math.max(0, spreadDiffPerDay),
      extraPerDay: Math.max(0, -spreadDiffPerDay),
      status: spreadStatus
    },
    smart: smartPlan
  };
}

/**
 * Computes the real active budget schedule from all locked treats.
 * Supports simultaneous countdown ("เป้าภารกิจพิเศษ") and spread ("ถัวทั้งเดือน") treats.
 */
export function computeActivePlan({
  remainingBudget,
  daysLeft,
  survivalFloor = 60,
  plannedTreats = []
}) {
  const safeDays = Math.min(365, Math.max(1, Math.floor(Number(daysLeft) || 1)));
  const safeRemaining = Math.max(0, Number.isFinite(Number(remainingBudget)) ? Number(remainingBudget) : 0);
  const safeFloor = Math.max(0, Number.isFinite(Number(survivalFloor)) ? Number(survivalFloor) : 0);
  const treats = Array.isArray(plannedTreats) ? plannedTreats : [];

  const spreadTreats = treats.filter((t) => t.mode === 'spread');
  const countdownTreats = treats.filter((t) => t.mode !== 'spread');

  const totalCost = treats.reduce((sum, t) => sum + (Number(t.cost) || 0), 0);
  const spreadTotal = spreadTreats.reduce((sum, t) => sum + (Number(t.cost) || 0), 0);
  const isOverReserved = totalCost > safeRemaining + EPS;
  const overReservedAmount = Math.max(0, totalCost - safeRemaining);

  // Track already-saved cash sitting inside remainingBudget for countdown treats.
  const totalSavedForCountdowns = countdownTreats.reduce((sum, t) => {
    const cost = Math.max(0, Number(t.cost) || 0);
    const saved = Math.max(0, Math.min(cost, Number(t.savedSoFar) || 0));
    return sum + saved;
  }, 0);

  // Pool available for regular daily food (after spread treats and already-saved countdown cash).
  const unreservedPool = Math.max(0, safeRemaining - spreadTotal - totalSavedForCountdowns);
  const normalDailyBudget = unreservedPool / safeDays;

  // Remaining unreserved pool if ALL locked treats (both spread and countdown) are fully funded.
  const fullReserveAvailable = Math.max(0, safeRemaining - totalCost);

  // Build per-mission breakdown for every countdown treat.
  const missions = countdownTreats.map((t) => {
    const cost = Math.max(0, Number(t.cost) || 0);
    const replaceDayMeal = Boolean(t.replaceDayMeal);
    const maxReplaceAllowance = replaceDayMeal ? Math.min(cost, normalDailyBudget) : 0;
    const savedSoFar = Math.max(0, Math.min(cost, Number(t.savedSoFar) || 0));

    // Amount still required to collect from daily saving days.
    const stillToSave = Math.max(0, cost - savedSoFar - maxReplaceAllowance);
    const rawDays = Number.isFinite(t.remainingSavingDays) ? Math.floor(t.remainingSavingDays) : Math.floor(Number(t.daysUntil) || 1);
    const effectiveSavingDays = Math.min(safeDays, Math.max(0, rawDays));
    const isReady = stillToSave <= EPS || (effectiveSavingDays === 0 && savedSoFar + maxReplaceAllowance + EPS >= cost);

    const isLastDayReplace = replaceDayMeal && safeDays === 1 && !isReady;
    const savePerDay = isReady
      ? 0
      : effectiveSavingDays > 0
        ? stillToSave / effectiveSavingDays
        : stillToSave;

    const totalTargetForSaving = Math.max(0, cost - maxReplaceAllowance);
    const progressPercent =
      cost <= EPS
        ? 100
        : isReady
          ? 100
          : totalTargetForSaving <= EPS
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
      isReady,
      isLastDayReplace,
      progressPercent,
      targetDateLabel
    };
  });

  const activeMissions = missions.filter((m) => !m.isReady && m.stillToSave > EPS);
  const readyMissions = missions.filter((m) => m.isReady);

  // Build non-overlapping timeline segments for all active countdown missions.
  const segments = [];
  if (activeMissions.length > 0) {
    // Collect positive day boundaries (e.g. [2, 6] for a 2-day and 6-day mission).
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
      segments.push({
        type: 'mission',
        label: activeMissions.length === 1 ? `เก็บเพิ่มให้${activeMissions[0].name}` : 'เก็บเพิ่มให้ภารกิจพิเศษ',
        days: 1,
        dailyBudget: isOverReserved ? Math.min(daily, -overReservedAmount) : daily,
        savePerDay: saveTotal,
        missions: activeMissions,
        status: isOverReserved
          ? { level: 'impossible', label: 'เกินงบ!', hint: 'ยอดกันไว้เกินเงินที่เหลือ', badgeText: 'เกินงบ' }
          : getRealityStatus(daily, safeFloor)
      });
    } else {
      let prevDay = 0;
      for (const endDay of boundaries) {
        const spanDays = endDay - prevDay;
        if (spanDays <= 0) continue;
        const covering = activeMissions.filter((m) => m.remainingSavingDays >= endDay);
        const saveTotal = covering.reduce((sum, m) => sum + m.savePerDay, 0);
        const daily = normalDailyBudget - saveTotal;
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
          savePerDay: saveTotal,
          missions: covering,
          status: getRealityStatus(daily, safeFloor)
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
          savePerDay: 0,
          missions: [],
          status: getRealityStatus(normalDailyBudget, safeFloor)
        });
      }
    }
  }

  const hasActiveMission = activeMissions.length > 0;
  const hasReadyMission = readyMissions.length > 0;
  const todaySegment = hasActiveMission ? segments[0] : null;
  const todayBudget = hasActiveMission ? todaySegment.dailyBudget : normalDailyBudget;
  const todaySavePerDay = hasActiveMission ? todaySegment.savePerDay : 0;

  let modeSummary = 'normal';
  if (hasActiveMission) modeSummary = 'mission';
  else if (spreadTreats.length > 0) modeSummary = 'spread';
  else if (hasReadyMission) modeSummary = 'ready';

  return {
    modeSummary,
    totalCost,
    spreadTotal,
    totalSavedForCountdowns,
    isOverReserved,
    overReservedAmount,
    fullReserveAvailable,
    normalDailyBudget,
    todayBudget,
    todaySavePerDay,
    hasActiveMission,
    hasReadyMission,
    spreadTreats,
    missions,
    activeMissions,
    readyMissions,
    segments,
    todayStatus:
      isOverReserved && todayBudget <= EPS
        ? {
            level: 'impossible',
            label: 'เกินงบ!',
            hint: 'ยอดที่กันไว้เกินเงินที่เหลืออยู่',
            badgeText: 'เกินงบ'
          }
        : getRealityStatus(todayBudget, safeFloor)
  };
}

/**
 * Computes updated planned treats after a daily check-in (with deductDay = true).
 * Returns exact deltas so Undo restores every treat's savedSoFar and remainingSavingDays cleanly.
 */
export function allocateDailyProgress({ plannedTreats, activePlan, spentAmount }) {
  const safeSpent = Math.max(0, Number.isFinite(spentAmount) ? spentAmount : 0);
  const surplusOverNormal = Math.max(0, activePlan.normalDailyBudget - safeSpent);

  // Allocate available daily saving proportionally to each active mission's scheduled savePerDay.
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
      // User met (or beat) today's mission target -> move the exact scheduled amount into the mission jar.
      targetAdd = mission.savePerDay;
    } else if (totalScheduledSave > EPS && surplusOverNormal > 0) {
      // User saved partially -> split what was saved proportionally.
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
 * Synchronizes saved daysLeft & mission countdowns with the real calendar date
 * so returning after skipping days automatically reflects the true days remaining.
 */
export function syncStateWithCalendar(state, todayISO = getTodayISO()) {
  if (!state || !state.budget) {
    return { state, rolledDays: 0, changed: false };
  }

  const budget = state.budget;
  const checkedInToday = budget.lastCheckedInDateISO === todayISO;

  // Backfill targetEndDateISO for older saved states without altering daysLeft
  if (!isValidISODate(budget.targetEndDateISO)) {
    const computedEnd = addDaysISO(todayISO, budget.daysLeft + (checkedInToday ? 1 : 0));
    return {
      state: {
        ...state,
        budget: {
          ...budget,
          targetEndDateISO: computedEnd
        }
      },
      rolledDays: 0,
      changed: true
    };
  }

  const rawRemaining = diffCalendarDays(todayISO, budget.targetEndDateISO);
  const nextDaysLeft = Math.min(365, Math.max(1, rawRemaining - (checkedInToday ? 1 : 0)));
  const rolledDays = Math.max(0, budget.daysLeft - nextDaysLeft);

  let treatsChanged = false;
  const nextTreats = (state.plannedTreats || []).map((treat) => {
    if (treat.mode === 'spread' || !isValidISODate(treat.targetDateISO)) return treat;
    const rawTreatDays = diffCalendarDays(todayISO, treat.targetDateISO);
    const nextTreatDays = Math.min(
      nextDaysLeft,
      Math.max(0, rawTreatDays - (checkedInToday ? 1 : 0))
    );
    if (nextTreatDays !== treat.remainingSavingDays) {
      treatsChanged = true;
      return {
        ...treat,
        remainingSavingDays: nextTreatDays
      };
    }
    return treat;
  });

  if (nextDaysLeft === budget.daysLeft && !treatsChanged) {
    return { state, rolledDays: 0, changed: false };
  }

  return {
    state: {
      ...state,
      budget: {
        ...budget,
        daysLeft: nextDaysLeft
      },
      plannedTreats: nextTreats
    },
    rolledDays,
    changed: true
  };
}

/**
 * Computes summary stats from the user's check-in history for the Monthly Stats card.
 */
export function computeMonthlyStats(dailyLogs = [], todayISO = getTodayISO()) {
  const logs = Array.isArray(dailyLogs) ? dailyLogs : [];
  let totalSpent = 0;
  let totalTopUp = 0;
  let netSaved = 0;
  let treatsCompleted = 0;
  let checkInDays = 0;
  let checkedInToday = false;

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
    if (log.deductDay) {
      checkInDays += 1;
      const expected = Number.isFinite(log.expectedDaily) ? log.expectedDaily : 0;
      netSaved += expected - amount;
      if (log.loggedDateISO === todayISO) {
        checkedInToday = true;
      }
    }
  }

  return {
    totalSpent,
    totalTopUp,
    netSaved,
    treatsCompleted,
    checkInDays,
    checkedInToday
  };
}
