import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCcw,
  Home,
  Sparkles,
  SlidersHorizontal,
  LogIn,
  LogOut,
  Cloud,
  CloudOff,
  Loader2,
  Share2,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  HelpCircle
} from 'lucide-react';
import CatMascotCard from './components/CatMascotCard.jsx';
import BudgetSetupCard from './components/BudgetSetupCard.jsx';
import SpecialMissionCard from './components/SpecialMissionCard.jsx';
import MonthlyStatsCard from './components/MonthlyStatsCard.jsx';
import TreatSimulator from './components/TreatSimulator.jsx';
import PlannedTreatsPanel from './components/PlannedTreatsPanel.jsx';
import DailyCheckInPanel from './components/DailyCheckInPanel.jsx';
import AuthModal from './components/AuthModal.jsx';
import ConfirmResetModal from './components/ConfirmResetModal.jsx';
import WardrobeModal from './components/WardrobeModal.jsx';
import ShareCardModal from './components/ShareCardModal.jsx';
import HowToModal from './components/HowToModal.jsx';
import ConfettiBurst from './components/ConfettiBurst.jsx';
import {
  simulateTreat,
  computeActivePlan,
  allocateDailyProgress,
  syncStateWithCalendar,
  computeMonthlyStats,
  addDaysISO,
  getTodayISO,
  isValidISODate,
  formatBaht
} from './utils/calculator.js';
import { resolveMascotState, PET_LINES } from './utils/mascot.js';
import { computeStreakAndCalendar, getUnlockedAccessories } from './utils/gamification.js';
import { playSound } from './utils/sound.js';
import {
  NO_TREAT_DRAFT,
  loadAppState,
  saveAppState,
  resetAppState,
  loadThemePreference,
  saveThemePreference,
  loadSoundPreference,
  saveSoundPreference
} from './utils/storage.js';
import { supabase, isSupabaseConfigured, signOutUser } from './lib/supabase.js';
import { fetchCloudState, upsertCloudState } from './utils/cloudSync.js';

function createId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function formatNowLabel() {
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date());
}

export default function App() {
  const initialSyncRef = useRef(null);
  if (initialSyncRef.current === null) {
    initialSyncRef.current = syncStateWithCalendar(loadAppState());
  }

  const [appState, setAppState] = useState(() => initialSyncRef.current.state);
  const [theme, setTheme] = useState(() => loadThemePreference());
  const [soundEnabled, setSoundEnabled] = useState(() => loadSoundPreference());
  const [resetToken, setResetToken] = useState(0);
  const [lockMode, setLockMode] = useState('countdown');
  const [lockNotice, setLockNotice] = useState(null);
  const [preferActualMascot, setPreferActualMascot] = useState(false);
  const [catReaction, setCatReaction] = useState(null);
  const [mobileTab, setMobileTab] = useState('home'); // 'home' | 'simulate' | 'settings'
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [confettiId, setConfettiId] = useState(0);
  const [authUser, setAuthUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('local'); // 'local' | 'loading' | 'saving' | 'synced' | 'error'
  const [toastMsg, setToastMsg] = useState(null);

  const reactionTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const confettiTimerRef = useRef(null);
  const petIndexRef = useRef(0);
  const appStateRef = useRef(appState);
  const cloudHydratedUserIdRef = useRef(null);
  const skipNextCloudSaveRef = useRef(false);
  const cloudSaveTimerRef = useRef(null);
  const prevUnlockedIdsRef = useRef(null);

  appStateRef.current = appState;

  const showToast = (message, durationMs = 3200) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToastMsg(message);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, durationMs);
  };

  const triggerConfetti = () => {
    if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current);
    setConfettiId((prev) => prev + 1);
    confettiTimerRef.current = setTimeout(() => {
      setConfettiId(0);
      confettiTimerRef.current = null;
    }, 2400);
  };

  const triggerReaction = (reactionPayload, durationMs = 3600) => {
    if (reactionTimerRef.current) {
      clearTimeout(reactionTimerRef.current);
    }
    setCatReaction(reactionPayload);
    reactionTimerRef.current = setTimeout(() => {
      setCatReaction(null);
      reactionTimerRef.current = null;
    }, durationMs);
  };

  // Sync Warm Dark Mode attribute & mobile browser theme-color
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveThemePreference(theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#171412' : '#FAF8F4');
    }
  }, [theme]);

  useEffect(() => {
    saveSoundPreference(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (initialSyncRef.current?.rolledDays > 0) {
      showToast(
        `อัปเดตวันตามปฏิทินแล้ว (ผ่านมา ${initialSyncRef.current.rolledDays} วัน • เหลือ ${initialSyncRef.current.state.budget.daysLeft} วัน)`,
        4000
      );
    }
    return () => {
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (confettiTimerRef.current) clearTimeout(confettiTimerRef.current);
      if (cloudSaveTimerRef.current) clearTimeout(cloudSaveTimerRef.current);
    };
  }, []);

  // Always keep local cache updated
  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  // Listen for Supabase Auth session changes
  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setAuthUser(data?.session?.user ?? null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setAuthUser(nextUser);
      if (nextUser) {
        setAuthModalOpen(false);
      }
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  // Hydrate or initialize cloud data when user logs in
  useEffect(() => {
    if (!supabase || !authUser?.id) {
      cloudHydratedUserIdRef.current = null;
      setSyncStatus('local');
      return undefined;
    }

    let cancelled = false;
    const userId = authUser.id;
    setSyncStatus('loading');

    fetchCloudState(userId)
      .then(async (result) => {
        if (cancelled) return;
        if (result.found && result.state) {
          const synced = syncStateWithCalendar(result.state);
          skipNextCloudSaveRef.current = !synced.changed;
          setAppState(synced.state);
          cloudHydratedUserIdRef.current = userId;
          setSyncStatus('synced');
          if (synced.rolledDays > 0) {
            showToast(
              `ซิงก์คลาวด์และอัปเดตวันตามปฏิทินแล้ว (เหลือ ${synced.state.budget.daysLeft} วัน)`,
              3800
            );
          }
        } else {
          await upsertCloudState(userId, appStateRef.current);
          if (cancelled) return;
          cloudHydratedUserIdRef.current = userId;
          setSyncStatus('synced');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSyncStatus('error');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authUser?.id]);

  // Debounced auto-save to Supabase whenever appState updates while logged in
  useEffect(() => {
    if (!supabase || !authUser?.id) return undefined;
    if (cloudHydratedUserIdRef.current !== authUser.id) return undefined;

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return undefined;
    }

    if (cloudSaveTimerRef.current) {
      clearTimeout(cloudSaveTimerRef.current);
    }

    setSyncStatus('saving');
    const userId = authUser.id;
    const payload = appState;

    cloudSaveTimerRef.current = setTimeout(() => {
      upsertCloudState(userId, payload)
        .then(() => {
          if (cloudHydratedUserIdRef.current === userId) {
            setSyncStatus('synced');
          }
        })
        .catch(() => {
          if (cloudHydratedUserIdRef.current === userId) {
            setSyncStatus('error');
          }
        });
    }, 650);

    return () => {
      if (cloudSaveTimerRef.current) {
        clearTimeout(cloudSaveTimerRef.current);
      }
    };
  }, [appState, authUser?.id]);

  const activePlan = useMemo(
    () =>
      computeActivePlan({
        remainingBudget: appState.budget.remainingBudget,
        daysLeft: appState.budget.daysLeft,
        survivalFloor: appState.budget.survivalFloor,
        plannedTreats: appState.plannedTreats
      }),
    [appState.budget, appState.plannedTreats]
  );

  const monthlyStats = useMemo(
    () => computeMonthlyStats(appState.dailyLogs),
    [appState.dailyLogs]
  );

  const streakInfo = useMemo(
    () => computeStreakAndCalendar(appState.dailyLogs),
    [appState.dailyLogs]
  );

  const accessories = useMemo(
    () =>
      getUnlockedAccessories({
        checkInDays: monthlyStats.checkInDays,
        totalTopUp: monthlyStats.totalTopUp,
        netSaved: monthlyStats.netSaved,
        treatsCompleted: monthlyStats.treatsCompleted,
        bestStreak: streakInfo.bestStreak
      }),
    [monthlyStats, streakInfo.bestStreak]
  );

  const effectiveAccessory = useMemo(() => {
    const found = accessories.find((a) => a.id === appState.equippedAccessory);
    return found && found.unlocked ? found.id : 'none';
  }, [accessories, appState.equippedAccessory]);

  const unlockedCount = useMemo(
    () => accessories.filter((a) => a.unlocked).length,
    [accessories]
  );

  // Celebrate when a new cat wardrobe accessory unlocks!
  useEffect(() => {
    const unlockedIds = new Set(accessories.filter((a) => a.unlocked).map((a) => a.id));
    if (prevUnlockedIdsRef.current === null) {
      prevUnlockedIdsRef.current = unlockedIds;
      return;
    }
    const newlyUnlocked = accessories.find(
      (a) => a.unlocked && !prevUnlockedIdsRef.current.has(a.id)
    );
    prevUnlockedIdsRef.current = unlockedIds;

    if (newlyUnlocked) {
      playSound('celebrate', soundEnabled);
      triggerConfetti();
      showToast(
        `ปลดล็อก "${newlyUnlocked.emoji} ${newlyUnlocked.name}" ให้น้องส้มแล้ว! กด "แต่งตัวน้อง" ได้เลย`,
        4500
      );
    }
  }, [accessories, soundEnabled]);

  const simulation = useMemo(
    () =>
      simulateTreat({
        remainingBudget: appState.budget.remainingBudget,
        daysLeft: appState.budget.daysLeft,
        reservedTotal: activePlan.totalCost,
        survivalFloor: appState.budget.survivalFloor,
        treatCost: appState.treatDraft.cost,
        daysUntilTreat: appState.treatDraft.daysUntil,
        replaceDayMeal: appState.treatDraft.replaceDayMeal
      }),
    [appState.budget, activePlan.totalCost, appState.treatDraft]
  );

  const mascot = useMemo(
    () =>
      resolveMascotState({
        activePlan,
        simulation,
        treatDraft: appState.treatDraft,
        lockMode,
        budget: appState.budget,
        reaction: catReaction,
        preferActual: preferActualMascot
      }),
    [activePlan, simulation, appState.treatDraft, lockMode, appState.budget, catReaction, preferActualMascot]
  );

  const handleToggleTheme = () => {
    playSound('pop', soundEnabled);
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      playSound('pop', true);
      showToast('เปิดเสียงเอฟเฟกต์แล้ว 🔊', 2000);
    } else {
      showToast('ปิดเสียงเอฟเฟกต์แล้ว 🔇', 2000);
    }
  };

  const handleTryShabuFromHowTo = () => {
    playSound('pop', soundEnabled);
    setHowToOpen(false);
    setPreferActualMascot(false);
    setLockMode('countdown');
    setAppState((prev) => ({
      ...prev,
      treatDraft: {
        emoji: '🍲',
        name: 'ชาบู',
        cost: 400,
        daysUntil: Math.min(8, prev.budget.daysLeft),
        replaceDayMeal: false
      }
    }));
    setMobileTab('simulate');
    showToast('ลองเลื่อนแถบราคาหรือจำนวนวันดูอารมณ์น้องส้มได้เลย! 🍲');
  };

  const handleSelectAccessory = (accId) => {
    playSound('pop', soundEnabled);
    setAppState((prev) => ({
      ...prev,
      equippedAccessory: accId
    }));
    const item = accessories.find((a) => a.id === accId);
    if (item) {
      showToast(
        accId === 'none'
          ? 'ถอดของแต่งตัวน้องส้มแล้ว'
          : `น้องส้มใส่ ${item.emoji} ${item.name} แล้ว!`,
        2200
      );
    }
  };

  const handleSignOut = async () => {
    try {
      if (cloudSaveTimerRef.current) clearTimeout(cloudSaveTimerRef.current);
      cloudHydratedUserIdRef.current = null;
      await signOutUser();
      const fresh = resetAppState();
      prevUnlockedIdsRef.current = new Set(['none']);
      setAuthUser(null);
      setSyncStatus('local');
      setAppState(fresh);
      setLockMode('countdown');
      setLockNotice(null);
      setPreferActualMascot(false);
      setResetToken((prev) => prev + 1);
      showToast('ออกจากระบบและเคลียร์ข้อมูลค้างในเครื่องแล้ว');
      triggerReaction(
        {
          mood: 'happy',
          speech: 'ออกจากระบบเรียบร้อยแล้ว กลับมาใช้โหมดส่วนตัวในเครื่องนะเหมียว!',
          sourceLabel: 'ออกจากระบบแล้ว'
        },
        2800
      );
    } catch {
      showToast('ไม่สามารถออกจากระบบได้ ลองใหม่อีกครั้งนะ');
    }
  };

  const handleShareApp = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: 'กินได้มั้ย? — วางแผนงบค่ากินกับน้องส้ม',
      text: 'ลองใช้เว็บช่วยคำนวณงบค่ากินกับน้องส้มดูสิ! อยากกินชาบูต้องเก็บวันละกี่บาท รู้ทันทีเลย 🐱🍲',
      url: shareUrl
    };

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share(shareData);
        return;
      }
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('คัดลอกลิงก์เว็บแล้ว ส่งให้เพื่อนลองเล่นได้เลย!');
        return;
      }
    } catch {
      // User dismissed share sheet
    }
  };

  const handlePetCat = () => {
    playSound('meow', soundEnabled);
    const line = PET_LINES[petIndexRef.current % PET_LINES.length];
    petIndexRef.current += 1;
    triggerReaction(
      {
        mood: 'celebrate',
        speech: line,
        sourceLabel: 'ลูบหัวน้องส้ม 🧡',
        thoughtEmoji: '🧡',
        thoughtText: 'เหมียว~'
      },
      2800
    );
  };

  const handleChangeBudget = (nextBudget) => {
    setAppState((prev) => ({
      ...prev,
      budget: nextBudget
    }));
  };

  const handleChangeTreatDraft = (nextDraft) => {
    setLockNotice(null);
    setCatReaction(null);
    if (nextDraft.cost > 0) {
      setPreferActualMascot(false);
    }
    setAppState((prev) => ({
      ...prev,
      treatDraft: nextDraft
    }));
  };

  const handleClearTreat = () => {
    setLockNotice(null);
    setLockMode('countdown');
    setAppState((prev) => ({
      ...prev,
      treatDraft: { ...NO_TREAT_DRAFT }
    }));
  };

  const handleLockTreat = () => {
    if (!simulation.hasTreat || !simulation.canAffordAtAll) return;

    playSound('pop', soundEnabled);
    const todayISO = getTodayISO();
    const checkedInToday = appState.budget.lastCheckedInDateISO === todayISO;
    const treatName = appState.treatDraft.name.trim() || 'มื้อพิเศษ';
    const treatCost = Number(appState.treatDraft.cost);
    const chosenMode = lockMode === 'spread' ? 'spread' : 'countdown';
    const savingDays = simulation.clampedDaysUntil;

    const newItem = {
      id: createId('treat'),
      emoji: appState.treatDraft.emoji || '🍽️',
      name: treatName,
      cost: treatCost,
      daysUntil: savingDays,
      remainingSavingDays: savingDays,
      savedSoFar: 0,
      mode: chosenMode,
      savePerDay: chosenMode === 'countdown' ? simulation.countdown.savePerDay : 0,
      targetDateLabel: simulation.countdown.targetDateLabel,
      targetDateISO: addDaysISO(todayISO, savingDays + (checkedInToday ? 1 : 0)),
      replaceDayMeal: simulation.effectiveReplace
    };

    const nextTreats = [newItem, ...appState.plannedTreats];
    const nextPlan = computeActivePlan({
      remainingBudget: appState.budget.remainingBudget,
      daysLeft: appState.budget.daysLeft,
      survivalFloor: appState.budget.survivalFloor,
      plannedTreats: nextTreats
    });

    setAppState((prev) => ({
      ...prev,
      plannedTreats: [newItem, ...prev.plannedTreats],
      treatDraft: { ...NO_TREAT_DRAFT }
    }));
    setLockMode('countdown');

    if (chosenMode === 'countdown' && nextPlan.segments.length > 0) {
      const firstSeg = nextPlan.segments[0];
      const normalSeg = nextPlan.segments.find((s) => s.type === 'normal');
      const afterText = normalSeg
        ? ` หลังจากนั้นอีก ${normalSeg.days} วันกลับมา ${formatBaht(normalSeg.dailyBudget)} ฿/วัน`
        : '';
      setLockNotice(
        `ล็อกเป้าภารกิจ "${treatName}" (${formatBaht(treatCost)} ฿) แล้ว — เหลือ ${formatBaht(firstSeg.dailyBudget)} ฿/วัน เป็นเวลา ${firstSeg.days} วัน${afterText}`
      );
      showToast(`ตั้งเป้าภารกิจ "${treatName}" เรียบร้อย!`);
    } else {
      setLockNotice(
        `ล็อก "${treatName}" (${formatBaht(treatCost)} ฿) แบบถัวเฉลี่ยทั้งเดือนแล้ว — เหลือเฉลี่ย ${formatBaht(nextPlan.normalDailyBudget)} ฿/วัน`
      );
      showToast(`ล็อก "${treatName}" แบบถัวทั้งเดือนแล้ว!`);
    }
  };

  const handleToggleTreatMode = (id) => {
    const todayISO = getTodayISO();
    setLockNotice(null);
    setAppState((prev) => ({
      ...prev,
      plannedTreats: prev.plannedTreats.map((item) => {
        if (item.id !== id) return item;
        const nextMode = item.mode === 'spread' ? 'countdown' : 'spread';
        const nextRemainingDays =
          nextMode === 'countdown'
            ? Math.max(1, Math.min(prev.budget.daysLeft, item.remainingSavingDays || item.daysUntil))
            : item.remainingSavingDays;
        return {
          ...item,
          mode: nextMode,
          savedSoFar: 0,
          remainingSavingDays: nextRemainingDays,
          targetDateISO:
            nextMode === 'countdown'
              ? addDaysISO(
                  todayISO,
                  nextRemainingDays + (prev.budget.lastCheckedInDateISO === todayISO ? 1 : 0)
                )
              : item.targetDateISO
        };
      })
    }));
  };

  const handleSwitchToSpread = (id) => {
    setLockNotice(null);
    setAppState((prev) => ({
      ...prev,
      plannedTreats: prev.plannedTreats.map((item) =>
        item.id === id ? { ...item, mode: 'spread', savedSoFar: 0 } : item
      )
    }));
  };

  const handleRemoveTreat = (id) => {
    setAppState((prev) => ({
      ...prev,
      plannedTreats: prev.plannedTreats.filter((item) => item.id !== id)
    }));
  };

  const handleClearAllTreats = () => {
    setLockNotice(null);
    setAppState((prev) => ({
      ...prev,
      plannedTreats: []
    }));
  };

  const handleEatTreat = (id) => {
    const timeLabel = formatNowLabel();
    const todayISO = getTodayISO();
    const eatenTarget = appState.plannedTreats.find((item) => item.id === id);
    if (eatenTarget) {
      playSound('celebrate', soundEnabled);
      triggerConfetti();
      triggerReaction(
        {
          mood: 'celebrate',
          speech: `งั่มๆ อร่อยสุดๆ! ยินดีด้วยที่ได้กิน${eatenTarget.name}นะเหมียว! 🎉`,
          sourceLabel: 'กินมื้อพิเศษแล้ว!',
          thoughtEmoji: eatenTarget.emoji || '🎉',
          thoughtText: 'อร่อย!'
        },
        3800
      );
    }

    setAppState((prev) => {
      const target = prev.plannedTreats.find((item) => item.id === id);
      if (!target) return prev;

      const prevPlan = computeActivePlan({
        remainingBudget: prev.budget.remainingBudget,
        daysLeft: prev.budget.daysLeft,
        survivalFloor: prev.budget.survivalFloor,
        plannedTreats: prev.plannedTreats
      });

      const nextRemaining = Math.max(0, prev.budget.remainingBudget - target.cost);
      const actualAmountDeducted = prev.budget.remainingBudget - nextRemaining;

      const wantsDeductDay = Boolean(target.replaceDayMeal);
      const nextDaysLeft = wantsDeductDay
        ? Math.max(1, prev.budget.daysLeft - 1)
        : prev.budget.daysLeft;
      const actualDaysDeducted = prev.budget.daysLeft - nextDaysLeft;

      let nextEndDateISO = prev.budget.targetEndDateISO;
      let nextLastCheckedIn = prev.budget.lastCheckedInDateISO;
      let shiftedEndDateBy = 0;

      if (actualDaysDeducted > 0) {
        if (prev.budget.lastCheckedInDateISO !== todayISO) {
          nextLastCheckedIn = todayISO;
        } else if (isValidISODate(nextEndDateISO)) {
          nextEndDateISO = addDaysISO(nextEndDateISO, -actualDaysDeducted);
          shiftedEndDateBy = -actualDaysDeducted;
        }
      }

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: nextRemaining,
          daysLeft: nextDaysLeft,
          targetEndDateISO: nextEndDateISO,
          lastCheckedInDateISO: nextLastCheckedIn
        },
        plannedTreats: prev.plannedTreats.filter((item) => item.id !== id),
        dailyLogs: [
          {
            id: createId('log'),
            amount: target.cost,
            actualAmountDeducted,
            actualDaysDeducted,
            shiftedEndDateBy,
            prevLastCheckedInDateISO: prev.budget.lastCheckedInDateISO || null,
            loggedDateISO: todayISO,
            note: `${target.emoji} ${target.name} (มื้อพิเศษ)`,
            deductDay: wantsDeductDay,
            isTreat: true,
            isTopUp: false,
            expectedDaily: Math.round(prevPlan.normalDailyBudget),
            savedForTreat: 0,
            treatProgressDeltas: [],
            timeLabel
          },
          ...prev.dailyLogs
        ]
      };
    });
  };

  const handleTopUp = ({ amount, note }) => {
    const timeLabel = formatNowLabel();
    const todayISO = getTodayISO();
    const safeAmount = Math.max(0, Number.isFinite(amount) ? amount : 0);
    if (safeAmount <= 0) return;

    playSound('ding', soundEnabled);
    triggerReaction(
      {
        mood: 'celebrate',
        speech: `เย้! มีเงินเติมเข้ามา +${formatBaht(safeAmount)} ฿ น้องส้มยิ้มแก้มปริแล้ว! ✨`,
        sourceLabel: 'เติมงบเข้าแล้ว!',
        thoughtEmoji: '💰',
        thoughtText: `+${formatBaht(safeAmount)}฿`
      },
      3200
    );

    setAppState((prev) => ({
      ...prev,
      budget: {
        ...prev.budget,
        remainingBudget: prev.budget.remainingBudget + safeAmount
      },
      dailyLogs: [
        {
          id: createId('log'),
          amount: safeAmount,
          actualAmountDeducted: 0,
          actualDaysDeducted: 0,
          shiftedEndDateBy: 0,
          prevLastCheckedInDateISO: prev.budget.lastCheckedInDateISO || null,
          loggedDateISO: todayISO,
          note,
          deductDay: false,
          isTreat: false,
          isTopUp: true,
          expectedDaily: 0,
          savedForTreat: 0,
          treatProgressDeltas: [],
          timeLabel
        },
        ...prev.dailyLogs
      ]
    }));
  };

  const handleLogExpense = ({ amount, note, deductDay, expectedDaily }) => {
    const timeLabel = formatNowLabel();
    const todayISO = getTodayISO();

    if (deductDay && amount <= expectedDaily) {
      playSound('ding', soundEnabled);
      triggerReaction(
        {
          mood: 'celebrate',
          speech: activePlan.hasActiveMission
            ? 'เย้! เข้าเป้าภารกิจวันนี้แล้ว น้องส้มภูมิใจในตัวนายสุดๆ! 🎯'
            : 'เก่งมากเหมียว! คุมงบอยู่หมัดแบบนี้ มีเงินกินของอร่อยแน่นอน!',
          sourceLabel: 'เช็กอินสำเร็จ!',
          thoughtEmoji: '✨',
          thoughtText: 'เก่งมาก!'
        },
        3200
      );
    } else {
      playSound('pop', soundEnabled);
    }

    setAppState((prev) => {
      const safeAmount = Math.max(0, Number.isFinite(amount) ? amount : 0);
      const prevPlan = computeActivePlan({
        remainingBudget: prev.budget.remainingBudget,
        daysLeft: prev.budget.daysLeft,
        survivalFloor: prev.budget.survivalFloor,
        plannedTreats: prev.plannedTreats
      });

      const nextRemaining = Math.max(0, prev.budget.remainingBudget - safeAmount);
      const actualAmountDeducted = prev.budget.remainingBudget - nextRemaining;

      const nextDaysLeft = deductDay
        ? Math.max(1, prev.budget.daysLeft - 1)
        : prev.budget.daysLeft;
      const actualDaysDeducted = prev.budget.daysLeft - nextDaysLeft;

      let nextEndDateISO = prev.budget.targetEndDateISO;
      let nextLastCheckedIn = prev.budget.lastCheckedInDateISO;
      let shiftedEndDateBy = 0;

      if (actualDaysDeducted > 0) {
        if (prev.budget.lastCheckedInDateISO !== todayISO) {
          nextLastCheckedIn = todayISO;
        } else if (isValidISODate(nextEndDateISO)) {
          nextEndDateISO = addDaysISO(nextEndDateISO, -actualDaysDeducted);
          shiftedEndDateBy = -actualDaysDeducted;
        }
      }

      let nextTreats = prev.plannedTreats;
      let treatProgressDeltas = [];
      let savedForTreat = 0;

      if (deductDay && prevPlan.activeMissions.length > 0) {
        const progress = allocateDailyProgress({
          plannedTreats: prev.plannedTreats,
          activePlan: prevPlan,
          spentAmount: safeAmount
        });
        nextTreats = progress.nextTreats;
        treatProgressDeltas = progress.deltas;
        savedForTreat = progress.totalSavedAdded;
      }

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: nextRemaining,
          daysLeft: nextDaysLeft,
          targetEndDateISO: nextEndDateISO,
          lastCheckedInDateISO: nextLastCheckedIn
        },
        plannedTreats: nextTreats,
        dailyLogs: [
          {
            id: createId('log'),
            amount: safeAmount,
            actualAmountDeducted,
            actualDaysDeducted,
            shiftedEndDateBy,
            prevLastCheckedInDateISO: prev.budget.lastCheckedInDateISO || null,
            loggedDateISO: todayISO,
            note,
            deductDay,
            isTreat: false,
            isTopUp: false,
            expectedDaily,
            savedForTreat,
            treatProgressDeltas,
            timeLabel
          },
          ...prev.dailyLogs
        ]
      };
    });
  };

  const handleUndoLog = (id) => {
    setAppState((prev) => {
      const target = prev.dailyLogs.find((item) => item.id === id);
      if (!target) return prev;

      if (target.isTopUp) {
        return {
          ...prev,
          budget: {
            ...prev.budget,
            remainingBudget: Math.max(0, prev.budget.remainingBudget - target.amount)
          },
          dailyLogs: prev.dailyLogs.filter((item) => item.id !== id)
        };
      }

      const restoreAmount = Number.isFinite(target.actualAmountDeducted)
        ? target.actualAmountDeducted
        : target.amount;
      const restoreDays = Number.isFinite(target.actualDaysDeducted)
        ? target.actualDaysDeducted
        : target.deductDay
          ? 1
          : 0;

      const deltaMap = new Map(
        Array.isArray(target.treatProgressDeltas)
          ? target.treatProgressDeltas.map((d) => [d.id, d])
          : []
      );

      const nextTreats =
        deltaMap.size > 0
          ? prev.plannedTreats.map((item) => {
              const delta = deltaMap.get(item.id);
              if (!delta) return item;
              const prevSaved = Number.isFinite(item.savedSoFar) ? item.savedSoFar : 0;
              const prevDays = Number.isFinite(item.remainingSavingDays)
                ? item.remainingSavingDays
                : item.daysUntil;
              return {
                ...item,
                savedSoFar: Math.max(0, prevSaved - delta.savedAdded),
                remainingSavingDays: Math.min(365, prevDays + delta.daysDeducted)
              };
            })
          : prev.plannedTreats;

      let nextEndDateISO = prev.budget.targetEndDateISO;
      if (target.shiftedEndDateBy && isValidISODate(nextEndDateISO)) {
        nextEndDateISO = addDaysISO(nextEndDateISO, -target.shiftedEndDateBy);
      }

      let nextLastCheckedIn = prev.budget.lastCheckedInDateISO;
      if (
        restoreDays > 0 &&
        !target.shiftedEndDateBy &&
        target.loggedDateISO &&
        prev.budget.lastCheckedInDateISO === target.loggedDateISO
      ) {
        nextLastCheckedIn = target.prevLastCheckedInDateISO || null;
      }

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: prev.budget.remainingBudget + restoreAmount,
          daysLeft: Math.min(365, Math.max(1, prev.budget.daysLeft + restoreDays)),
          targetEndDateISO: nextEndDateISO,
          lastCheckedInDateISO: nextLastCheckedIn
        },
        plannedTreats: nextTreats,
        dailyLogs: prev.dailyLogs.filter((item) => item.id !== id)
      };
    });
  };

  const handleConfirmReset = () => {
    const fresh = resetAppState();
    prevUnlockedIdsRef.current = new Set(['none']);
    setAppState(fresh);
    setLockMode('countdown');
    setLockNotice(null);
    setPreferActualMascot(false);
    setCatReaction(null);
    setResetModalOpen(false);
    setResetToken((prev) => prev + 1);
    showToast('รีเซ็ตข้อมูลเริ่มรอบใหม่เรียบร้อยแล้ว');
  };

  return (
    <div className="app-shell">
      <ConfettiBurst burstId={confettiId} />

      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              <img src="/favicon.svg" alt="" className="brand-icon-img" />
            </div>
            <div>
              <h1 className="brand-title">กินได้มั้ย?</h1>
              <p className="brand-subtitle">
                วางแผนค่ากิน &amp; มื้อพิเศษกับน้องส้ม
              </p>
            </div>
          </div>

          <div className="topbar-actions">
            <button
              type="button"
              className="icon-btn howto-trigger-btn"
              onClick={() => {
                playSound('pop', soundEnabled);
                setHowToOpen(true);
              }}
              title="วิธีใช้งาน กินได้มั้ย?"
              aria-label="วิธีใช้งาน"
            >
              <HelpCircle size={15} />
              <span className="btn-label-desktop">วิธีใช้</span>
            </button>

            <button
              type="button"
              className="circle-icon-btn"
              onClick={handleToggleSound}
              title={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
              aria-label={soundEnabled ? 'ปิดเสียงเอฟเฟกต์' : 'เปิดเสียงเอฟเฟกต์'}
            >
              {soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>

            <button
              type="button"
              className="circle-icon-btn"
              onClick={handleToggleTheme}
              title={theme === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดดึก (Dark Mode)'}
              aria-label={theme === 'dark' ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดดึก'}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            {authUser ? (
              <div className="user-account-pill">
                {authUser.user_metadata?.avatar_url ? (
                  <img
                    src={authUser.user_metadata.avatar_url}
                    alt=""
                    className="user-avatar-img"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="user-avatar-fallback">
                    {(authUser.user_metadata?.full_name || authUser.email || 'U')[0].toUpperCase()}
                  </span>
                )}
                <span className="user-display-name">
                  {(authUser.user_metadata?.full_name || authUser.email || '').split(' ')[0]}
                </span>
                <span
                  className={`sync-badge sync-${syncStatus}`}
                  title={
                    syncStatus === 'synced'
                      ? 'ซิงก์ข้อมูลกับคลาวด์แล้ว'
                      : syncStatus === 'saving' || syncStatus === 'loading'
                        ? 'กำลังซิงก์ข้อมูล...'
                        : 'ซิงก์ไม่สำเร็จ (ตรวจสอบ schema.sql ใน Supabase)'
                  }
                >
                  {syncStatus === 'saving' || syncStatus === 'loading' ? (
                    <Loader2 size={12} className="spin" />
                  ) : syncStatus === 'error' ? (
                    <CloudOff size={12} />
                  ) : (
                    <Cloud size={12} />
                  )}
                </span>
                <button
                  type="button"
                  className="signout-mini-btn"
                  onClick={handleSignOut}
                  title="ออกจากระบบ"
                  aria-label="ออกจากระบบ"
                >
                  <LogOut size={13} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="login-pill-btn"
                onClick={() => setAuthModalOpen(true)}
                title={
                  isSupabaseConfigured
                    ? 'เข้าสู่ระบบด้วย Google เพื่อซิงก์ข้อมูลข้ามเครื่อง'
                    : 'เข้าสู่ระบบด้วย Google (รอตั้งค่า Supabase ใน .env.local)'
                }
              >
                <LogIn size={14} />
                <span>เข้าสู่ระบบ</span>
              </button>
            )}

            <button
              type="button"
              className="icon-btn"
              onClick={() => setResetModalOpen(true)}
              title="เริ่มรอบใหม่ / รีเซ็ตข้อมูล"
            >
              <RotateCcw size={14} />
              <span className="btn-label-desktop">รีเซ็ต</span>
            </button>
          </div>
        </div>
      </header>

      <main className={`main-container mobile-tab-${mobileTab}`}>
        <div className="left-column">
          <div className="panel-slot slot-home-hero">
            <CatMascotCard
              mascot={mascot}
              budget={appState.budget}
              activePlan={activePlan}
              accessory={effectiveAccessory}
              unlockedCount={unlockedCount}
              totalAccessories={accessories.length}
              currentStreak={streakInfo.currentStreak}
              hasSimulatorTreat={simulation.hasTreat}
              preferActual={preferActualMascot}
              onTogglePreferActual={() => setPreferActualMascot((prev) => !prev)}
              onOpenWardrobe={() => setWardrobeOpen(true)}
              onOpenShareCard={() => setShareCardOpen(true)}
              onPetCat={handlePetCat}
            />
          </div>

          <div className="panel-slot slot-stats">
            <MonthlyStatsCard stats={monthlyStats} streakInfo={streakInfo} />
          </div>

          <div className="panel-slot slot-settings">
            <BudgetSetupCard
              budget={appState.budget}
              activePlan={activePlan}
              resetToken={resetToken}
              onChangeBudget={handleChangeBudget}
            />
          </div>

          <div className="panel-slot slot-checkin">
            <DailyCheckInPanel
              activePlan={activePlan}
              stats={monthlyStats}
              dailyLogs={appState.dailyLogs}
              resetToken={resetToken}
              onLogExpense={handleLogExpense}
              onTopUp={handleTopUp}
              onUndoLog={handleUndoLog}
            />
          </div>
        </div>

        <div className="right-column">
          <div className="mobile-sim-mascot">
            <CatMascotCard
              mascot={mascot}
              budget={appState.budget}
              activePlan={activePlan}
              accessory={effectiveAccessory}
              hasSimulatorTreat={simulation.hasTreat}
              preferActual={preferActualMascot}
              compact
              onTogglePreferActual={() => setPreferActualMascot((prev) => !prev)}
              onPetCat={handlePetCat}
            />
          </div>

          <div className="panel-slot slot-mission">
            <SpecialMissionCard
              activePlan={activePlan}
              daysLeft={appState.budget.daysLeft}
              onEatTreat={handleEatTreat}
              onSwitchToSpread={handleSwitchToSpread}
              onRemoveTreat={handleRemoveTreat}
            />
          </div>

          <div className="panel-slot slot-simulator">
            <TreatSimulator
              budget={appState.budget}
              reservedTotal={activePlan.totalCost}
              treatDraft={appState.treatDraft}
              simulation={simulation}
              lockMode={lockMode}
              lockNotice={lockNotice}
              resetToken={resetToken}
              onChangeDraft={handleChangeTreatDraft}
              onChangeLockMode={setLockMode}
              onClearTreat={handleClearTreat}
              onLockTreat={handleLockTreat}
            />
          </div>

          <div className="panel-slot slot-planned">
            <PlannedTreatsPanel
              plannedTreats={appState.plannedTreats}
              remainingBudget={appState.budget.remainingBudget}
              onEatTreat={handleEatTreat}
              onRemoveTreat={handleRemoveTreat}
              onToggleMode={handleToggleTreatMode}
              onClearAll={handleClearAllTreats}
            />
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>กินได้มั้ย? (KinDaiMai) • วางแผนงบค่ากินกับน้องส้ม</span>
          <div className="footer-links">
            <button type="button" className="footer-action" onClick={() => setHowToOpen(true)}>
              วิธีใช้
            </button>
            <span aria-hidden="true">•</span>
            <button type="button" className="footer-action" onClick={() => setShareCardOpen(true)}>
              การ์ดแชร์
            </button>
            <span aria-hidden="true">•</span>
            <button type="button" className="footer-action" onClick={handleShareApp}>
              <Share2 size={13} />
              แชร์ลิงก์
            </button>
            <span aria-hidden="true">•</span>
            <a href="/privacy.html" className="footer-link">
              นโยบายความเป็นส่วนตัว
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Floating Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="เมนูหลักมือถือ">
        <button
          type="button"
          className={`mobile-nav-btn ${mobileTab === 'home' ? 'active' : ''}`}
          onClick={() => setMobileTab('home')}
        >
          <Home size={19} />
          <span>หน้าหลัก</span>
          {activePlan.hasActiveMission && <span className="nav-dot" aria-hidden="true" />}
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${mobileTab === 'simulate' ? 'active' : ''}`}
          onClick={() => setMobileTab('simulate')}
        >
          <Sparkles size={19} />
          <span>จำลองมื้อ</span>
          {appState.plannedTreats.length > 0 && (
            <span className="nav-count num">{appState.plannedTreats.length}</span>
          )}
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${mobileTab === 'settings' ? 'active' : ''}`}
          onClick={() => setMobileTab('settings')}
        >
          <SlidersHorizontal size={19} />
          <span>ตั้งค่างบ</span>
        </button>
      </nav>

      {toastMsg && (
        <div className="toast-pill" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}

      <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} />

      <ConfirmResetModal
        open={resetModalOpen}
        isLoggedIn={Boolean(authUser)}
        onCancel={() => setResetModalOpen(false)}
        onConfirm={handleConfirmReset}
      />

      <WardrobeModal
        open={wardrobeOpen}
        mood={mascot.mood}
        accessories={accessories}
        equippedId={effectiveAccessory}
        onSelect={handleSelectAccessory}
        onClose={() => setWardrobeOpen(false)}
      />

      <ShareCardModal
        open={shareCardOpen}
        mascot={mascot}
        activePlan={activePlan}
        budget={appState.budget}
        streak={streakInfo.currentStreak}
        accessory={effectiveAccessory}
        defaultDark={theme === 'dark'}
        onClose={() => setShareCardOpen(false)}
        onShared={(msg) => showToast(msg)}
      />

      <HowToModal
        open={howToOpen}
        onClose={() => setHowToOpen(false)}
        onTryShabu={handleTryShabuFromHowTo}
      />
    </div>
  );
}
