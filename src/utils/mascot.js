import { formatBaht, formatBahtFloor } from './calculator.js';

export const MOOD_META = {
  happy: {
    id: 'happy',
    label: 'แฮปปี้สุดๆ',
    emoji: '🤩',
    meterPercent: 95,
    accent: '#2a8565'
  },
  mission: {
    id: 'mission',
    label: 'โหมดสู้ภารกิจ!',
    emoji: '🔥',
    meterPercent: 80,
    accent: '#e86f3a'
  },
  tight: {
    id: 'tight',
    label: 'เริ่มตึงมือ...',
    emoji: '😅',
    meterPercent: 52,
    accent: '#c87d16'
  },
  sad: {
    id: 'sad',
    label: 'ซึมแล้ว โหมดมาม่า',
    emoji: '🥺',
    meterPercent: 25,
    accent: '#d64550'
  },
  broke: {
    id: 'broke',
    label: 'วิญญาณหลุด...',
    emoji: '😵‍💫',
    meterPercent: 5,
    accent: '#b91c1c'
  },
  celebrate: {
    id: 'celebrate',
    label: 'เย้! เก่งมาก!',
    emoji: '🎉',
    meterPercent: 100,
    accent: '#2a8565'
  }
};

export const PET_LINES = [
  'เหมียว~ ขอบคุณที่ลูบหัวนะ! วันนี้คุมงบไปด้วยกัน!',
  'ครืดดด~ ลูบอีกสิ น้องส้มมีกำลังใจเก็บตังค์แล้ว!',
  'เมี๊ยว! กินข้าวให้อิ่มแล้วค่อยๆ จดทีละมื้อไปด้วยกันนะ!',
  'แง้ว~ กินอิ่ม นอนหลับ เงินเหลือครบเดือนไปด้วยกันนะ!'
];

/**
 * Resolves the animated mascot's mood, speech bubble, and goal bubble
 * using safe floored daily budgets and live today spending progress.
 */
export function resolveMascotState({
  activePlan,
  simulation,
  treatDraft,
  lockMode,
  budget,
  reaction,
  preferActual = false
}) {
  // 1. Temporary event reaction
  if (reaction) {
    return {
      mood: reaction.mood || 'celebrate',
      meta: MOOD_META[reaction.mood || 'celebrate'],
      speech: reaction.speech,
      sourceLabel: reaction.sourceLabel || 'น้องส้มดีใจ!',
      isPreview: false,
      thoughtEmoji: reaction.thoughtEmoji || null,
      thoughtText: reaction.thoughtText || null,
      dailyAmount: activePlan.todaySafeBudget
    };
  }

  // 2. Live Simulator Preview when testing a special meal
  const canPreview = simulation.hasTreat && !preferActual;
  if (canPreview) {
    const isSpread = lockMode === 'spread';
    const previewDaily = isSpread ? simulation.spread.dailySafe : simulation.countdown.dailySafe;
    const previewStatus = isSpread ? simulation.spread.status : simulation.countdown.status;
    const treatName = treatDraft.name.trim() || 'มื้อพิเศษ';
    const treatEmoji = treatDraft.emoji || '🍽️';
    const savingDays = simulation.countdown.savingDays;

    let mood = 'happy';
    let speech = '';

    if (previewStatus.level === 'impossible' || previewDaily < 0) {
      mood = 'broke';
      const maxSuggest = isSpread ? simulation.maxSafeTreatCycle : simulation.maxSafeTreatForDays;
      speech =
        maxSuggest > 0
          ? `⚠️ แผนนี้ทำให้งบติดลบ (${formatBaht(previewDaily)} ฿/วัน) ล็อกไม่ได้นะเหมียว! แนะนำลดราคาไม่เกิน ${formatBaht(maxSuggest)} ฿ หรือเพิ่มจำนวนวันเก็บ`
          : `⚠️ แผนนี้ทำให้งบติดลบ (${formatBaht(previewDaily)} ฿/วัน) ล็อกไม่ได้นะเหมียว ลองเพิ่มวันเก็บหรือลดราคาดูนะ!`;
    } else if (previewStatus.level === 'danger') {
      mood = 'sad';
      const maxSuggest = isSpread ? simulation.maxSafeTreatCycle : simulation.maxSafeTreatForDays;
      speech =
        maxSuggest > 0
          ? `⚠️ มื้อนี้จะทำให้งบเหลือเพียง ${formatBaht(previewDaily)} ฿/วัน ต่ำกว่างบกันตาย (${formatBaht(budget.survivalFloor)} ฿) แนะนำลดราคามื้อนี้เหลือไม่เกิน ${formatBaht(maxSuggest)} ฿ นะเหมียว`
          : `⚠️ มื้อนี้จะทำให้งบเหลือเพียง ${formatBaht(previewDaily)} ฿/วัน ต่ำกว่างบกันตาย (${formatBaht(budget.survivalFloor)} ฿) น้องซึมเลย`;
    } else if (previewStatus.level === 'tight') {
      mood = 'tight';
      speech = isSpread
        ? `อืมม์ ถัวทั้งเดือนจะเหลือ ${formatBaht(previewDaily)} ฿/วัน เริ่มตึงนิดๆ แต่งดชานมหน่อยก็ไหวนะ!`
        : `เหงื่อตกนิดนึง! ช่วง ${savingDays} วันนี้จะเหลือ ${formatBaht(previewDaily)} ฿/วัน แต่ฮึบไว้เดี๋ยวก็ได้กิน${treatName}!`;
    } else {
      mood = isSpread ? 'happy' : 'mission';
      speech = isSpread
        ? `สบายมากเหมียว! ถัวทั้งเดือนยังเหลือตั้ง ${formatBaht(previewDaily)} ฿/วัน จัด${treatName}ได้เลย!`
        : `แผนนี้แจ่มมาก! เก็บ ${savingDays} วันยังเหลือใช้วันละ ${formatBaht(previewDaily)} ฿ สู้เพื่อ${treatName}!`;
    }

    return {
      mood,
      meta: MOOD_META[mood],
      speech,
      sourceLabel: `กำลังจำลอง: ${treatName}`,
      isPreview: true,
      thoughtEmoji: treatEmoji,
      thoughtText: isSpread ? 'ถัวทั้งเดือน' : `อีก ${savingDays} วัน`,
      dailyAmount: previewDaily
    };
  }

  // 3. Actual Current Daily Budget + Today Meal Spending State
  const daily = activePlan.todaySafeBudget;
  const spentToday = activePlan.spentToday;
  const todayRemaining = activePlan.todayRemaining;
  const status = activePlan.todayStatus;
  const primaryMission = activePlan.activeMissions[0] || activePlan.readyMissions[0] || null;

  let mood = 'happy';
  let speech = '';
  let thoughtEmoji = null;
  let thoughtText = null;

  if (activePlan.isOverReserved || status.level === 'impossible' || daily <= 0) {
    mood = 'broke';
    speech = activePlan.isOverReserved
      ? `ช่วยด้วยเหมียว! ยอดมื้อพิเศษที่ล็อกไว้เกินเงินที่เหลืออยู่ ${formatBaht(activePlan.overReservedAmount)} ฿ แล้ว!`
      : 'งบต่อวันหมดแล้วเหมียว... น้องนอนแผ่รอวันเงินเดือนออกเลยนะ 😵‍💫';
  } else if (spentToday > 0 && todayRemaining < 0) {
    // User overspent today's quota
    mood = Math.abs(todayRemaining) >= daily * 0.5 ? 'sad' : 'tight';
    speech = `วันนี้ใช้เกินงบไป ${formatBaht(Math.abs(todayRemaining))} ฿ แล้วนะเหมียว (ใช้ไป ${formatBaht(spentToday)} / ${formatBahtFloor(daily)} ฿) พรุ่งนี้ระบบจะเฉลี่ยคืนให้เอง!`;
  } else if (status.level === 'danger') {
    mood = 'sad';
    if (primaryMission && !primaryMission.isReady) {
      thoughtEmoji = primaryMission.emoji || '🍲';
      thoughtText = `อีก ${primaryMission.remainingSavingDays} วัน`;
      speech = `งื้อ... ช่วงเก็บตังค์กิน${primaryMission.name} เหลือวันละ ${formatBahtFloor(daily)} ฿ ซึมหน่อยแต่ฮึบไว้อีก ${primaryMission.remainingSavingDays} วันนะ!`;
    } else {
      speech = `ซึมเลยเหมียว... เหลือวันละ ${formatBahtFloor(daily)} ฿ ต่ำกว่างบกันตาย (${formatBaht(budget.survivalFloor)} ฿) กินข้าวให้อิ่มด้วยนะ 🥺`;
    }
  } else if (status.level === 'tight') {
    mood = 'tight';
    if (primaryMission && !primaryMission.isReady) {
      thoughtEmoji = primaryMission.emoji || '🍲';
      thoughtText = `อีก ${primaryMission.remainingSavingDays} วัน`;
      speech =
        spentToday > 0
          ? `วันนี้ใช้ไปแล้ว ${formatBaht(spentToday)} ฿ เหลืออีก ${formatBaht(todayRemaining)} ฿ สู้เพื่อ${primaryMission.name}!`
          : `เริ่มตึงมือนิดๆ เหลือวันละ ${formatBahtFloor(daily)} ฿ อีก ${primaryMission.remainingSavingDays} วันก็ได้กิน${primaryMission.name}แล้ว!`;
    } else {
      speech =
        spentToday > 0
          ? `วันนี้ใช้ไปแล้ว ${formatBaht(spentToday)} ฿ เหลือใช้อีก ${formatBaht(todayRemaining)} ฿ นะเหมียว`
          : `เหลือวันละ ${formatBahtFloor(daily)} ฿ เริ่มตึงนิดนึงแล้วนะ ช่วงนี้งดของจุกจิกก่อนเหมียว!`;
    }
  } else if (activePlan.hasReadyMission) {
    mood = 'celebrate';
    const ready = activePlan.readyMissions[0];
    thoughtEmoji = ready?.emoji || '🎉';
    thoughtText = 'ครบแล้ว!';
    speech = `เย้!! เก็บเงินให้${ready?.name || 'มื้อพิเศษ'}ครบแล้ว! กด "กินแล้ว!" ไปจัดเต็มกันเลยเหมียว!`;
  } else if (activePlan.hasActiveMission && primaryMission) {
    mood = 'mission';
    thoughtEmoji = primaryMission.emoji || '🍲';
    thoughtText = `อีก ${primaryMission.remainingSavingDays} วัน`;
    speech =
      spentToday > 0
        ? `วันนี้ใช้ไปแล้ว ${formatBaht(spentToday)} ฿ เหลือใช้อีก ${formatBaht(todayRemaining)} ฿ อีก ${primaryMission.remainingSavingDays} วันได้กิน${primaryMission.name}แล้ว!`
        : `สู้ตาย! ช่วงภารกิจยังเหลือตั้ง ${formatBahtFloor(daily)} ฿/วัน อีก ${primaryMission.remainingSavingDays} วันก็ได้กิน${primaryMission.name}แล้ว!`;
  } else {
    mood = 'happy';
    speech =
      spentToday > 0
        ? `วันนี้จดไปแล้ว ${formatBaht(spentToday)} ฿ ยังเหลือโควต้าวันนี้ตั้ง ${formatBaht(todayRemaining)} ฿ สบายๆ เหมียว!`
        : `สบายๆ เหมียว! วันนี้มีงบใช้ได้ ${formatBahtFloor(daily)} ฿ กินอะไรแล้วแวะมาจดทีละมื้อได้เลย!`;
  }

  return {
    mood,
    meta: MOOD_META[mood],
    speech,
    sourceLabel: activePlan.hasActiveMission ? 'งบวันนี้ (ช่วงภารกิจ)' : 'งบวันนี้ (ปัดลงปลอดภัย)',
    isPreview: false,
    thoughtEmoji,
    thoughtText,
    dailyAmount: daily
  };
}
