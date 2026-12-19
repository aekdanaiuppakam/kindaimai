/**
 * Storage adapter for Demo & Offline Cache (localStorage).
 * Shared sanitization ensures both localStorage and Supabase Cloud Sync stay safe.
 */

import { addDaysISO, getTodayISO, isValidISODate } from './calculator.js';

const STORAGE_KEY = 'kindaimai_demo_state_v1';
const THEME_KEY = 'kindaimai_theme_v1';
const SOUND_KEY = 'kindaimai_sound_v1';
const REMINDER_KEY = 'kindaimai_reminder_v1';
const VALID_ACCESSORIES = new Set([
  'none',
  'bow',
  'flower',
  'scarf',
  'sunglasses',
  'headphones',
  'chef',
  'crown'
]);

export const NO_TREAT_DRAFT = {
  emoji: '',
  name: '',
  cost: 0,
  daysUntil: 8,
  replaceDayMeal: false
};

export function createDefaultState(todayISO = getTodayISO()) {
  return {
    budget: {
      remainingBudget: 3000,
      daysLeft: 30,
      survivalFloor: 60,
      targetEndDateISO: addDaysISO(todayISO, 30),
      lastActiveDateISO: todayISO
    },
    treatDraft: { ...NO_TREAT_DRAFT },
    plannedTreats: [],
    dailyLogs: [],
    equippedAccessory: 'none',
    purchasedAccessories: [],
    claimedCoinDates: []
  };
}

export const DEFAULT_STATE = createDefaultState();

function toFiniteNonNegative(value, fallback) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

function toSafeDays(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 1) {
    return Math.min(365, Math.max(1, Math.floor(value)));
  }
  return fallback;
}

function sanitizeTreatDraft(raw) {
  if (!raw || typeof raw !== 'object') return { ...NO_TREAT_DRAFT };
  const cost = toFiniteNonNegative(raw.cost, 0);
  const name = typeof raw.name === 'string' ? raw.name : '';
  const emoji = typeof raw.emoji === 'string' ? raw.emoji : '';
  const daysUntil = toSafeDays(raw.daysUntil, 8);
  const replaceDayMeal = cost > 0 ? Boolean(raw.replaceDayMeal) : false;
  return { emoji, name, cost, daysUntil, replaceDayMeal };
}

function sanitizePlannedTreats(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
    .map((item) => {
      const cost = toFiniteNonNegative(item.cost, 0);
      const daysUntil = toSafeDays(item.daysUntil, 1);
      const mode = item.mode === 'spread' ? 'spread' : 'countdown';
      const remainingSavingDays =
        typeof item.remainingSavingDays === 'number' &&
        Number.isFinite(item.remainingSavingDays) &&
        item.remainingSavingDays >= 0
          ? Math.min(365, Math.floor(item.remainingSavingDays))
          : daysUntil;
      const savedSoFar =
        typeof item.savedSoFar === 'number' &&
        Number.isFinite(item.savedSoFar) &&
        item.savedSoFar >= 0
          ? Math.min(cost, item.savedSoFar)
          : 0;
      const targetDateISO = isValidISODate(item.targetDateISO) ? item.targetDateISO : null;
      return {
        id: item.id,
        emoji: typeof item.emoji === 'string' ? item.emoji : '🍽️',
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'มื้อพิเศษ',
        cost,
        daysUntil,
        remainingSavingDays,
        savedSoFar,
        mode,
        savePerDay: toFiniteNonNegative(item.savePerDay, 0),
        targetDateLabel: typeof item.targetDateLabel === 'string' ? item.targetDateLabel : '-',
        targetDateISO,
        replaceDayMeal: Boolean(item.replaceDayMeal)
      };
    })
    .filter((item) => item.cost > 0);
}

function sanitizeDailyLogs(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
    .map((item) => {
      const amount = toFiniteNonNegative(item.amount, 0);
      const deductDay = Boolean(item.deductDay);
      const isTopUp = Boolean(item.isTopUp);
      const treatProgressDeltas = Array.isArray(item.treatProgressDeltas)
        ? item.treatProgressDeltas
            .filter((d) => d && typeof d === 'object' && typeof d.id === 'string')
            .map((d) => ({
              id: d.id,
              savedAdded: toFiniteNonNegative(d.savedAdded, 0),
              daysDeducted:
                typeof d.daysDeducted === 'number' &&
                Number.isFinite(d.daysDeducted) &&
                d.daysDeducted >= 0
                  ? Math.floor(d.daysDeducted)
                  : 0
            }))
        : [];
      return {
        id: item.id,
        amount,
        actualAmountDeducted:
          typeof item.actualAmountDeducted === 'number' &&
          Number.isFinite(item.actualAmountDeducted) &&
          item.actualAmountDeducted >= 0
            ? item.actualAmountDeducted
            : isTopUp
              ? 0
              : amount,
        actualDaysDeducted:
          typeof item.actualDaysDeducted === 'number' &&
          Number.isFinite(item.actualDaysDeducted) &&
          item.actualDaysDeducted >= 0
            ? Math.floor(item.actualDaysDeducted)
            : deductDay && !isTopUp
              ? 1
              : 0,
        shiftedEndDateBy:
          typeof item.shiftedEndDateBy === 'number' && Number.isFinite(item.shiftedEndDateBy)
            ? Math.trunc(item.shiftedEndDateBy)
            : 0,
        prevLastCheckedInDateISO: isValidISODate(item.prevLastCheckedInDateISO)
          ? item.prevLastCheckedInDateISO
          : null,
        loggedDateISO: isValidISODate(item.loggedDateISO) ? item.loggedDateISO : null,
        note: typeof item.note === 'string' && item.note.trim() ? item.note.trim() : 'ค่ากินประจำวัน',
        deductDay: isTopUp ? false : deductDay,
        isTreat: Boolean(item.isTreat),
        isTopUp,
        expectedDaily: toFiniteNonNegative(item.expectedDaily, 0),
        savedForTreat: toFiniteNonNegative(item.savedForTreat, 0),
        treatProgressDeltas,
        timeLabel: typeof item.timeLabel === 'string' ? item.timeLabel : ''
      };
    });
}

export function sanitizeAppState(parsed) {
  const defaults = createDefaultState();
  if (!parsed || typeof parsed !== 'object') return defaults;
  const daysLeft = toSafeDays(parsed?.budget?.daysLeft, defaults.budget.daysLeft);
  const lastActiveDateISO = isValidISODate(parsed?.budget?.lastActiveDateISO)
    ? parsed.budget.lastActiveDateISO
    : isValidISODate(parsed?.budget?.lastCheckedInDateISO)
      ? parsed.budget.lastCheckedInDateISO
      : null;
  const targetEndDateISO = isValidISODate(parsed?.budget?.targetEndDateISO)
    ? parsed.budget.targetEndDateISO
    : null;

  return {
    budget: {
      remainingBudget: toFiniteNonNegative(
        parsed?.budget?.remainingBudget,
        defaults.budget.remainingBudget
      ),
      daysLeft,
      survivalFloor: toFiniteNonNegative(
        parsed?.budget?.survivalFloor,
        defaults.budget.survivalFloor
      ),
      targetEndDateISO,
      lastActiveDateISO
    },
    treatDraft: sanitizeTreatDraft(parsed?.treatDraft),
    plannedTreats: sanitizePlannedTreats(parsed?.plannedTreats),
    dailyLogs: sanitizeDailyLogs(parsed?.dailyLogs),
    equippedAccessory:
      typeof parsed?.equippedAccessory === 'string' && VALID_ACCESSORIES.has(parsed.equippedAccessory)
        ? parsed.equippedAccessory
        : 'none',
    purchasedAccessories: Array.isArray(parsed?.purchasedAccessories)
      ? Array.from(
          new Set(
            parsed.purchasedAccessories.filter(
              (id) => typeof id === 'string' && VALID_ACCESSORIES.has(id) && id !== 'none'
            )
          )
        )
      : [],
    claimedCoinDates: Array.isArray(parsed?.claimedCoinDates)
      ? Array.from(
          new Set(parsed.claimedCoinDates.filter((d) => isValidISODate(d)))
        ).sort()
      : []
  };
}

export function loadThemePreference() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore
  }
  return 'light';
}

export function saveThemePreference(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore
  }
}

export function loadSoundPreference() {
  try {
    const saved = window.localStorage.getItem(SOUND_KEY);
    if (saved === 'off') return false;
  } catch {
    // Ignore
  }
  return true;
}

export function saveSoundPreference(enabled) {
  try {
    window.localStorage.setItem(SOUND_KEY, enabled ? 'on' : 'off');
  } catch {
    // Ignore
  }
}

export function loadReminderPreference() {
  const fallback = { enabled: false, time: '20:00', lastNotifiedISO: null };
  try {
    const raw = window.localStorage.getItem(REMINDER_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const time =
      typeof parsed?.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time)
        ? parsed.time
        : '20:00';
    return {
      enabled: Boolean(parsed?.enabled),
      time,
      lastNotifiedISO: isValidISODate(parsed?.lastNotifiedISO) ? parsed.lastNotifiedISO : null
    };
  } catch {
    return fallback;
  }
}

export function saveReminderPreference(pref) {
  try {
    window.localStorage.setItem(REMINDER_KEY, JSON.stringify(pref));
  } catch {
    // Ignore
  }
}

export function loadAppState() {
  const defaults = createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return sanitizeAppState(JSON.parse(raw));
  } catch {
    return defaults;
  }
}

export function saveAppState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetAppState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createDefaultState();
}
