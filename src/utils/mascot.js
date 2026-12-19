import { formatBaht } from './calculator';

export const MOOD_META = {
  happy: {
    id: 'happy',
    label: 'แฮปปี้สุดๆ',
    emoji: '🤩',
    meterPercent: 95,
    accent: '#059669'
  },
  mission: {
    id: 'mission',
    label: 'โหมดสู้ภารกิจ!',
    emoji: '🔥',
    meterPercent: 80,
    accent: '#ea580c'
  },
  tight: {
    id: 'tight',
    label: 'เริ่มตึงมือ...',
    emoji: '😅',
    meterPercent: 52,
    accent: '#d97706'
  },
  sad: {
    id: 'sad',
    label: 'ซึมแล้ว โหมดมาม่า',
    emoji: '🥺',
    meterPercent: 25,
    accent: '#dc2626'
  },
  broke: {
    id: 'broke',
    label: 'วิญญาณหลุด...',
    emoji: '😵‍💫',
    meterPercent: 5,
    accent: '#991b1b'
  },
  celebrate: {
    id: 'celebrate',
    label: 'เย้! เก่งมาก!',
    emoji: '🎉',
    meterPercent: 100,
    accent: '#059669'
  }
};

export const PET_LINES = [
  'เหมียว~ ขอบคุณที่ลูบหัวนะ! วันนี้คุมงบไปด้วยกัน!',
  'ครืดดด~ ลูบอีกสิ น้องส้มมีกำลังใจเก็บตังค์แล้ว!',
  'เมี๊ยว! ถ้าวันนี้ประหยัดได้ เดี๋ยวน้องให้รางวัลเป็นหัวใจ!',
  'แง้ว~ กินอิ่ม นอนหลับ เงินเหลือครบเดือนไปด้วยกันนะ!'
];

/**
 * Resolves the animated mascot's mood, speech bubble, and goal bubble
 * strictly from current daily budget status (actual or live simulator preview).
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
  // 1. Temporary event reaction (eating a treat, good check-in, petting)
  if (reaction) {
    return {
      mood: reaction.mood || 'celebrate',
      meta: MOOD_META[reaction.mood || 'celebrate'],
      speech: reaction.speech,
      sourceLabel: reaction.sourceLabel || 'น้องส้มดีใจ!',
      isPreview: false,
      thoughtEmoji: reaction.thoughtEmoji || null,
      thoughtText: reaction.thoughtText || null,
      dailyAmount: activePlan.todayBudget
    };
  }

  // 2. Live Simulator Preview when the user is testing a special meal
  const canPreview = simulation.hasTreat && !preferActual;
  if (canPreview) {
    const isSpread = lockMode === 'spread';
    const previewDaily = isSpread ? simulation.spread.dailyBudget : simulation.countdown.dailyBudget;
    const previewStatus = isSpread ? simulation.spread.status : simulation.countdown.status;
    const treatName = treatDraft.name.trim() || 'มื้อพิเศษ';
    const treatEmoji = treatDraft.emoji || '🍽️';
    const savingDays = simulation.countdown.savingDays;

    let mood = 'happy';
    let speech = '';

    if (previewStatus.level === 'impossible' || previewDaily <= 0) {
      mood = 'broke';
      speech = `แง้! ถ้าจัด${treatName}ตอนนี้ เหลือ ${formatBaht(previewDaily)} ฿/วัน กระเป๋าแบนแน่ ลองเพิ่มวันเก็บหรือลดราคาดูนะ!`;
    } else if (previewStatus.level === 'danger') {
      mood = 'sad';
      speech = `งื้อ... ถ้ากิน${treatName}แบบนี้จะเหลือแค่ ${formatBaht(previewDaily)} ฿/วัน ต่ำกว่างบกันตาย (${formatBaht(budget.survivalFloor)} ฿) น้องซึมเลย`;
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

  // 3. Actual Current Daily Budget State
  const daily = activePlan.todayBudget;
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
  } else if (status.level === 'danger') {
    mood = 'sad';
    if (primaryMission && !primaryMission.isReady) {
      thoughtEmoji = primaryMission.emoji || '🍲';
      thoughtText = `อีก ${primaryMission.remainingSavingDays} วัน`;
      speech = `งื้อ... ช่วงเก็บตังค์กิน${primaryMission.name} เหลือวันละ ${formatBaht(daily)} ฿ ซึมหน่อยแต่ฮึบไว้อีก ${primaryMission.remainingSavingDays} วันนะ!`;
    } else {
      speech = `ซึมเลยเหมียว... เหลือวันละ ${formatBaht(daily)} ฿ ต่ำกว่างบกันตาย (${formatBaht(budget.survivalFloor)} ฿) มาม่าต้มไข่ก็อร่อยนะ 🥺`;
    }
  } else if (status.level === 'tight') {
    mood = 'tight';
    if (primaryMission && !primaryMission.isReady) {
      thoughtEmoji = primaryMission.emoji || '🍲';
      thoughtText = `อีก ${primaryMission.remainingSavingDays} วัน`;
      speech = `เริ่มตึงมือนิดๆ เหลือวันละ ${formatBaht(daily)} ฿ อีก ${primaryMission.remainingSavingDays} วันก็ได้กิน${primaryMission.name}แล้ว สู้ๆ!`;
    } else {
      speech = `เหลือวันละ ${formatBaht(daily)} ฿ เริ่มตึงนิดนึงแล้วนะ ช่วงนี้งดของจุกจิกก่อนเหมียว!`;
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
    speech = `สู้ตาย! ช่วงภารกิจยังเหลือตั้ง ${formatBaht(daily)} ฿/วัน อีก ${primaryMission.remainingSavingDays} วันก็ได้กิน${primaryMission.name}แล้ว!`;
  } else {
    mood = 'happy';
    speech = `สบายๆ เหมียว! ตอนนี้มีงบตั้งวันละ ${formatBaht(daily)} ฿ อยากลองจำลองมื้อพิเศษสักมื้อมั้ย?`;
  }

  return {
    mood,
    meta: MOOD_META[mood],
    speech,
    sourceLabel: activePlan.hasActiveMission ? 'งบวันนี้ (ช่วงภารกิจ)' : 'งบจริงตอนนี้',
    isPreview: false,
    thoughtEmoji,
    thoughtText,
    dailyAmount: daily
  };
}
