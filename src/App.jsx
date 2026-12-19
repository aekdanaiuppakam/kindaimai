import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RotateCcw,
  Home,
  PlusCircle,
  Sparkles,
  BarChart3,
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
import AnalyticsChartsCard from './components/AnalyticsChartsCard.jsx';
import NongSomLevelCard from './components/NongSomLevelCard.jsx';
import AppPreferencesCard from './components/AppPreferencesCard.jsx';
import TreatSimulator from './components/TreatSimulator.jsx';
import PlannedTreatsPanel from './components/PlannedTreatsPanel.jsx';
import DailyCheckInPanel from './components/DailyCheckInPanel.jsx';
import ExpenseHistoryPanel from './components/ExpenseHistoryPanel.jsx';
import AuthModal from './components/AuthModal.jsx';
import ConfirmResetModal from './components/ConfirmResetModal.jsx';
import WardrobeModal from './components/WardrobeModal.jsx';
import ShareCardModal from './components/ShareCardModal.jsx';
import HowToModal from './components/HowToModal.jsx';
import SupportModal from './components/SupportModal.jsx';
import ConfettiBurst from './components/ConfettiBurst.jsx';
import {
  simulateTreat,
  computeActivePlan,
  computeSpentOnDate,
  syncStateWithCalendar,
  computeMonthlyStats,
  addDaysISO,
  getTodayISO,
  formatBaht,
  formatBahtFloor
} from './utils/calculator.js';
import { resolveMascotState, PET_LINES } from './utils/mascot.js';
import {
  computeStreakAndCalendar,
  computeNongSomProgress,
  getUnlockedAccessories,
  CAT_ACCESSORIES
} from './utils/gamification.js';
import { computeWeeklyChartData, computeMonthlyAnalytics } from './utils/analytics.js';
import { downloadDailyReminderIcs } from './utils/reminderCalendar.js';
import { playSound } from './utils/sound.js';
import {
  NO_TREAT_DRAFT,
  loadAppState,
  saveAppState,
  resetAppState,
  loadThemePreference,
  saveThemePreference,
  loadSoundPreference,
  saveSoundPreference,
  loadReminderPreference,
  saveReminderPreference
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
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'log' | 'simulate' | 'stats'
  const [resetToken, setResetToken] = useState(0);
  const [historyEditToken, setHistoryEditToken] = useState(0);
  const [lockMode, setLockMode] = useState('countdown');
  const [lockNotice, setLockNotice] = useState(null);
  const [preferActualMascot, setPreferActualMascot] = useState(false);
  const [catReaction, setCatReaction] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [shareCardOpen, setShareCardOpen] = useState(false);
  const [howToOpen, setHowToOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [confettiId, setConfettiId] = useState(0);
  const [authUser, setAuthUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState('local');
  const [toastMsg, setToastMsg] = useState(null);
  const [deferredPwaPrompt, setDeferredPwaPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia?.('(display-mode: standalone)')?.matches ||
      window.navigator?.standalone === true
    );
  });
  const [reminder, setReminder] = useState(() => loadReminderPreference());
  const [notificationPermission, setNotificationPermission] = useState(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [isSimScrolled, setIsSimScrolled] = useState(false);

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

  const triggerReaction = (reactionPayload, durationMs = 3400) => {
    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    setCatReaction(reactionPayload);
    reactionTimerRef.current = setTimeout(() => {
      setCatReaction(null);
      reactionTimerRef.current = null;
    }, durationMs);
  };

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
    saveReminderPreference(reminder);
  }, [reminder]);

  // Listen for PWA install prompt & appinstalled events
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPwaPrompt(e);
    };
    const handleInstalled = () => {
      setIsStandalone(true);
      setDeferredPwaPrompt(null);
      showToast('ติดตั้ง “กินได้มั้ย?” ลงหน้าจอเรียบร้อยแล้ว! 🎉');
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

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
      if (nextUser) setAuthModalOpen(false);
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
        if (!cancelled) setSyncStatus('error');
      });

    return () => {
      cancelled = true;
    };
  }, [authUser?.id]);

  // Debounced auto-save to Supabase
  useEffect(() => {
    if (!supabase || !authUser?.id) return undefined;
    if (cloudHydratedUserIdRef.current !== authUser.id) return undefined;

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return undefined;
    }

    if (cloudSaveTimerRef.current) clearTimeout(cloudSaveTimerRef.current);

    setSyncStatus('saving');
    const userId = authUser.id;
    const payload = appState;

    cloudSaveTimerRef.current = setTimeout(() => {
      upsertCloudState(userId, payload)
        .then(() => {
          if (cloudHydratedUserIdRef.current === userId) setSyncStatus('synced');
        })
        .catch(() => {
          if (cloudHydratedUserIdRef.current === userId) setSyncStatus('error');
        });
    }, 650);

    return () => {
      if (cloudSaveTimerRef.current) clearTimeout(cloudSaveTimerRef.current);
    };
  }, [appState, authUser?.id]);

  const spentToday = useMemo(
    () => computeSpentOnDate(appState.dailyLogs, getTodayISO()),
    [appState.dailyLogs]
  );

  const activePlan = useMemo(
    () =>
      computeActivePlan({
        remainingBudget: appState.budget.remainingBudget,
        daysLeft: appState.budget.daysLeft,
        survivalFloor: appState.budget.survivalFloor,
        plannedTreats: appState.plannedTreats,
        spentToday
      }),
    [appState.budget, appState.plannedTreats, spentToday]
  );

  const monthlyStats = useMemo(
    () => computeMonthlyStats(appState.dailyLogs),
    [appState.dailyLogs]
  );

  const streakInfo = useMemo(
    () => computeStreakAndCalendar(appState.dailyLogs),
    [appState.dailyLogs]
  );

  const nongSomProgress = useMemo(
    () =>
      computeNongSomProgress({
        dailyLogs: appState.dailyLogs,
        stats: monthlyStats,
        streakInfo,
        purchasedAccessories: appState.purchasedAccessories,
        claimedCoinDates: appState.claimedCoinDates
      }),
    [
      appState.dailyLogs,
      monthlyStats,
      streakInfo,
      appState.purchasedAccessories,
      appState.claimedCoinDates
    ]
  );

  const weeklyChartData = useMemo(
    () => computeWeeklyChartData(appState.dailyLogs, activePlan.todaySafeBudget),
    [appState.dailyLogs, activePlan.todaySafeBudget]
  );

  const monthlyAnalytics = useMemo(
    () => computeMonthlyAnalytics(appState.dailyLogs, activePlan.normalDailySafe),
    [appState.dailyLogs, activePlan.normalDailySafe]
  );

  const accessories = useMemo(
    () =>
      getUnlockedAccessories(
        {
          checkInDays: monthlyStats.checkInDays,
          totalTopUp: monthlyStats.totalTopUp,
          netSaved: monthlyStats.netSaved,
          treatsCompleted: monthlyStats.treatsCompleted,
          bestStreak: streakInfo.bestStreak,
          level: nongSomProgress.level
        },
        appState.purchasedAccessories
      ),
    [monthlyStats, streakInfo.bestStreak, nongSomProgress.level, appState.purchasedAccessories]
  );

  // Auto-shrink sticky mascot bar on mobile while scrolling simulator
  useEffect(() => {
    if (activeTab !== 'simulate' || typeof window === 'undefined') {
      setIsSimScrolled(false);
      return undefined;
    }
    const handleScroll = () => {
      setIsSimScrolled(window.innerWidth <= 860 && window.scrollY > 72);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [activeTab]);

  // Helper to deliver notification via Service Worker (PWA) or Notification API
  const deliverBrowserNotification = async (title, body) => {
    if (
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return false;
    }
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, {
            body,
            icon: '/icon-192.png',
            badge: '/icon-192.png',
            tag: 'kindaimai-daily-reminder'
          });
          return true;
        }
      }
      new Notification(title, { body, icon: '/icon-192.png' });
      return true;
    } catch {
      return false;
    }
  };

  // Check daily logging reminder once per minute & on tab focus when enabled
  useEffect(() => {
    if (!reminder.enabled) return undefined;

    const checkReminder = () => {
      const todayISO = getTodayISO();
      if (reminder.lastNotifiedISO === todayISO) return;
      if (monthlyStats.mealsTodayCount > 0) return;

      const [hh, mm] = (reminder.time || '20:00').split(':').map(Number);
      const now = new Date();
      if (now.getHours() > hh || (now.getHours() === hh && now.getMinutes() >= mm)) {
        const msg = 'เหมียว~ วันนี้กินอะไรไปบ้าง แวะมาจดค่ากินกับน้องส้มกันนะ 🐱';
        deliverBrowserNotification('กินได้มั้ย? — เตือนจดรายจ่าย', msg).then((sent) => {
          if (!sent) showToast(msg, 4500);
        });
        setReminder((prev) => ({ ...prev, lastNotifiedISO: todayISO }));
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') checkReminder();
    };

    checkReminder();
    const timer = setInterval(checkReminder, 60000);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [reminder.enabled, reminder.time, reminder.lastNotifiedISO, monthlyStats.mealsTodayCount]);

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
        preferActual: activeTab === 'simulate' ? preferActualMascot : true
      }),
    [
      activePlan,
      simulation,
      appState.treatDraft,
      lockMode,
      appState.budget,
      catReaction,
      activeTab,
      preferActualMascot
    ]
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
    setActiveTab('simulate');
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

  const handleBuyAccessoryWithCoins = (accId) => {
    const item = CAT_ACCESSORIES.find((a) => a.id === accId);
    if (!item || item.coinCost <= 0) return;
    if (nongSomProgress.coinBalance < item.coinCost) {
      showToast('เหรียญอุ้งเท้ายังไม่พอนะ จดรายจ่ายสะสมเพิ่มอีกนิด! 🐾');
      return;
    }

    playSound('celebrate', soundEnabled);
    triggerConfetti();
    setAppState((prev) => ({
      ...prev,
      equippedAccessory: accId,
      purchasedAccessories: Array.from(new Set([...(prev.purchasedAccessories || []), accId]))
    }));
    showToast(`แลกและใส่ ${item.emoji} ${item.name} ให้น้องส้มแล้ว! 🎉`, 3200);
  };

  const handleClaimDailyCoins = () => {
    const todayISO = getTodayISO();
    if (nongSomProgress.coinSummary.claimedToday) {
      showToast('รับเหรียญเช็กอินวันนี้ไปแล้ว กลับมาใหม่พรุ่งนี้นะ! 🐾');
      return;
    }

    const reward = nongSomProgress.coinSummary.nextDailyClaimReward;
    playSound('ding', soundEnabled);
    triggerReaction(
      {
        mood: 'celebrate',
        speech: `เย้! ได้เหรียญอุ้งเท้าฟรี +${reward} 🐾 สะสมไว้แลกชุดสวยๆ ให้น้องส้มกันนะ!`,
        sourceLabel: 'เช็กอินรายวันสำเร็จ!',
        thoughtEmoji: '🐾',
        thoughtText: `+${reward} 🐾`
      },
      3000
    );
    setAppState((prev) => ({
      ...prev,
      claimedCoinDates: Array.from(new Set([...(prev.claimedCoinDates || []), todayISO])).sort()
    }));
    showToast(`เช็กอินรายวันสำเร็จ! ได้รับ +${reward} 🐾 เหรียญอุ้งเท้า`, 3200);
  };

  const handleInstallPwa = async () => {
    if (!deferredPwaPrompt) return;
    deferredPwaPrompt.prompt();
    try {
      const result = await deferredPwaPrompt.userChoice;
      if (result?.outcome === 'accepted') {
        setDeferredPwaPrompt(null);
      }
    } catch {
      // Ignore prompt errors
    }
  };

  const handleToggleReminder = async () => {
    playSound('pop', soundEnabled);
    if (reminder.enabled) {
      setReminder((prev) => ({ ...prev, enabled: false }));
      showToast('ปิดการแจ้งเตือนจดรายจ่ายแล้ว', 2200);
      return;
    }

    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'default') {
        try {
          const perm = await Notification.requestPermission();
          setNotificationPermission(perm);
        } catch {
          // Ignore permission request failure
        }
      } else {
        setNotificationPermission(Notification.permission);
      }
    }

    setReminder((prev) => ({ ...prev, enabled: true }));
    showToast(`เปิดแจ้งเตือนเวลา ${reminder.time} น. เรียบร้อยแล้ว 🔔`, 2600);
  };

  const handleChangeReminderTime = (nextTime) => {
    if (!/^\d{2}:\d{2}$/.test(nextTime)) return;
    setReminder((prev) => ({ ...prev, time: nextTime, lastNotifiedISO: null }));
  };

  const handleTestReminder = async () => {
    playSound('meow', soundEnabled);
    const msg = 'เหมียว~ ถึงเวลาจดค่ากินวันนี้แล้วนะ! กดมาบันทึกกับน้องส้มได้เลย 🐱';
    const sent = await deliverBrowserNotification('กินได้มั้ย? — ทดสอบแจ้งเตือน', msg);
    showToast(sent ? 'ส่งการแจ้งเตือนทดสอบแล้ว! 🔔' : msg, 4000);
  };

  const handleDownloadCalendarReminder = () => {
    playSound('pop', soundEnabled);
    downloadDailyReminderIcs(reminder.time || '20:00');
    showToast(`ดาวน์โหลดไฟล์แจ้งเตือนเวลา ${reminder.time} น. แล้ว เปิดเพื่อเพิ่มลงปฏิทินได้เลย! 📅`, 4200);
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
    if (nextDraft.cost > 0) setPreferActualMascot(false);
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
    const activeGuard =
      lockMode === 'spread' ? simulation.spread.lockGuard : simulation.countdown.lockGuard;
    if (!simulation.hasTreat || !simulation.canAffordAtAll || activeGuard === 'blocked') {
      showToast('ไม่สามารถล็อกแผนที่งบติดลบได้ กรุณาปรับราคาหรือเพิ่มวันเก็บก่อนนะ');
      return;
    }

    playSound('pop', soundEnabled);
    const todayISO = getTodayISO();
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
      targetDateISO: addDaysISO(todayISO, savingDays),
      replaceDayMeal: simulation.effectiveReplace
    };

    const nextTreats = [newItem, ...appState.plannedTreats];
    const nextPlan = computeActivePlan({
      remainingBudget: appState.budget.remainingBudget,
      daysLeft: appState.budget.daysLeft,
      survivalFloor: appState.budget.survivalFloor,
      plannedTreats: nextTreats,
      spentToday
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
        ? ` หลังจากนั้นอีก ${normalSeg.days} วันกลับมา ${formatBahtFloor(normalSeg.dailySafe)} ฿/วัน`
        : '';
      setLockNotice(
        `ล็อกเป้าภารกิจ "${treatName}" (${formatBaht(treatCost)} ฿) แล้ว — เหลือ ${formatBahtFloor(firstSeg.dailySafe)} ฿/วัน เป็นเวลา ${firstSeg.days} วัน${afterText}`
      );
      showToast(`ตั้งเป้าภารกิจ "${treatName}" เรียบร้อย!`);
    } else {
      setLockNotice(
        `ล็อก "${treatName}" (${formatBaht(treatCost)} ฿) แบบถัวเฉลี่ยทั้งเดือนแล้ว — เหลือเฉลี่ย ${formatBahtFloor(nextPlan.normalDailySafe)} ฿/วัน`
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
              ? addDaysISO(todayISO, nextRemainingDays)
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

      const prevSpentToday = computeSpentOnDate(prev.dailyLogs, todayISO);
      const prevPlan = computeActivePlan({
        remainingBudget: prev.budget.remainingBudget,
        daysLeft: prev.budget.daysLeft,
        survivalFloor: prev.budget.survivalFloor,
        plannedTreats: prev.plannedTreats,
        spentToday: prevSpentToday
      });

      const nextRemaining = Math.max(0, prev.budget.remainingBudget - target.cost);
      const actualAmountDeducted = prev.budget.remainingBudget - nextRemaining;

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: nextRemaining,
          lastActiveDateISO: todayISO
        },
        plannedTreats: prev.plannedTreats.filter((item) => item.id !== id),
        dailyLogs: [
          {
            id: createId('log'),
            amount: target.cost,
            actualAmountDeducted,
            actualDaysDeducted: 0,
            loggedDateISO: todayISO,
            note: `${target.emoji} ${target.name} (มื้อพิเศษ)`,
            deductDay: false,
            isTreat: true,
            isTopUp: false,
            expectedDaily: prevPlan.normalDailySafe,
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
        remainingBudget: prev.budget.remainingBudget + safeAmount,
        lastActiveDateISO: todayISO
      },
      dailyLogs: [
        {
          id: createId('log'),
          amount: safeAmount,
          actualAmountDeducted: 0,
          actualDaysDeducted: 0,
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

  // Meal-by-meal logging (NO manual day deduction — calendar rolls over automatically!)
  const handleLogExpense = ({ amount, note, expectedDaily }) => {
    const timeLabel = formatNowLabel();
    const todayISO = getTodayISO();
    const safeAmount = Math.max(0, Number.isFinite(amount) ? amount : 0);
    if (safeAmount <= 0) return;

    const isFirstMealToday = monthlyStats.mealsTodayCount === 0;
    const nextRemainingToday = activePlan.todayRemaining - safeAmount;
    if (nextRemainingToday >= 0) {
      playSound('ding', soundEnabled);
    } else {
      playSound('pop', soundEnabled);
    }

    if (isFirstMealToday) {
      showToast('จดมื้อแรกวันนี้สำเร็จ! รับ +15 🐾 เหรียญอุ้งเท้า', 2800);
    }

    setAppState((prev) => {
      const nextRemaining = Math.max(0, prev.budget.remainingBudget - safeAmount);
      const actualAmountDeducted = prev.budget.remainingBudget - nextRemaining;

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: nextRemaining,
          lastActiveDateISO: todayISO
        },
        dailyLogs: [
          {
            id: createId('log'),
            amount: safeAmount,
            actualAmountDeducted,
            actualDaysDeducted: 0,
            loggedDateISO: todayISO,
            note,
            deductDay: false,
            isTreat: false,
            isTopUp: false,
            expectedDaily,
            savedForTreat: 0,
            treatProgressDeltas: [],
            timeLabel
          },
          ...prev.dailyLogs
        ]
      };
    });
  };

  const handleEditLog = (id, { amount: nextAmount, note: nextNote }) => {
    const safeNext = Math.max(0, Number.isFinite(nextAmount) ? nextAmount : 0);
    if (safeNext <= 0) return;

    playSound('pop', soundEnabled);
    setAppState((prev) => {
      const target = prev.dailyLogs.find((item) => item.id === id);
      if (!target) return prev;

      const diff = safeNext - target.amount;
      const nextRemaining = target.isTopUp
        ? Math.max(0, prev.budget.remainingBudget + diff)
        : Math.max(0, prev.budget.remainingBudget - diff);

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: nextRemaining
        },
        dailyLogs: prev.dailyLogs.map((item) =>
          item.id === id
            ? {
                ...item,
                amount: safeNext,
                actualAmountDeducted: item.isTopUp ? 0 : safeNext,
                note: nextNote
              }
            : item
        )
      };
    });
    setHistoryEditToken((prev) => prev + 1);
    showToast('แก้ไขรายการและปรับยอดงบเรียบร้อยแล้ว');
  };

  const handleDeleteLog = (id) => {
    playSound('pop', soundEnabled);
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
        : 0;

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: prev.budget.remainingBudget + restoreAmount,
          daysLeft: Math.min(365, Math.max(1, prev.budget.daysLeft + restoreDays))
        },
        dailyLogs: prev.dailyLogs.filter((item) => item.id !== id)
      };
    });
    setHistoryEditToken((prev) => prev + 1);
    showToast('ลบรายการและคืนยอดเรียบร้อยแล้ว');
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
              <p className="brand-subtitle">วางแผนค่ากิน &amp; มื้อพิเศษกับน้องส้ม</p>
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
                        : 'ซิงก์ไม่สำเร็จ'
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

      {/* Desktop 4-Tab Navigation Bar */}
      <nav className="desktop-tab-bar" aria-label="เมนูหลัก">
        <div className="desktop-tab-inner">
          <button
            type="button"
            className={`desktop-tab-btn ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => setActiveTab('home')}
          >
            <Home size={16} />
            <span>หน้าหลัก</span>
            {activePlan.hasActiveMission && <span className="tab-pill-dot" />}
          </button>

          <button
            type="button"
            className={`desktop-tab-btn ${activeTab === 'log' ? 'active' : ''}`}
            onClick={() => setActiveTab('log')}
          >
            <PlusCircle size={16} />
            <span>บันทึกรายจ่าย</span>
            {monthlyStats.mealsTodayCount > 0 && (
              <span className="tab-pill-count num">{monthlyStats.mealsTodayCount}</span>
            )}
          </button>

          <button
            type="button"
            className={`desktop-tab-btn ${activeTab === 'simulate' ? 'active' : ''}`}
            onClick={() => setActiveTab('simulate')}
          >
            <Sparkles size={16} />
            <span>จำลองมื้อพิเศษ</span>
            {appState.plannedTreats.length > 0 && (
              <span className="tab-pill-count num">{appState.plannedTreats.length}</span>
            )}
          </button>

          <button
            type="button"
            className={`desktop-tab-btn ${activeTab === 'stats' ? 'active' : ''}`}
            onClick={() => setActiveTab('stats')}
          >
            <BarChart3 size={16} />
            <span>สถิติ &amp; ตั้งค่างบ</span>
          </button>
        </div>
      </nav>

      {/* Tab Content Views */}
      <main
        className={`main-container main-tab-layout ${activeTab === 'stats' ? 'stats-tab-grid' : ''}`}
        key={activeTab}
      >
        {activeTab === 'home' && (
          <>
            <div className="left-column">
              <CatMascotCard
                mascot={mascot}
                budget={appState.budget}
                activePlan={activePlan}
                accessory={effectiveAccessory}
                unlockedCount={unlockedCount}
                totalAccessories={accessories.length}
                currentStreak={streakInfo.currentStreak}
                catLevel={nongSomProgress.level}
                catLevelBadge={nongSomProgress.levelBadge}
                coinSummary={nongSomProgress.coinSummary}
                hasSimulatorTreat={false}
                preferActual
                onOpenWardrobe={() => setWardrobeOpen(true)}
                onOpenShareCard={() => setShareCardOpen(true)}
                onClaimDailyCoins={handleClaimDailyCoins}
                onQuickLog={() => setActiveTab('log')}
                onPetCat={handlePetCat}
              />
            </div>

            <div className="right-column">
              <SpecialMissionCard
                activePlan={activePlan}
                daysLeft={appState.budget.daysLeft}
                onEatTreat={handleEatTreat}
                onSwitchToSpread={handleSwitchToSpread}
                onRemoveTreat={handleRemoveTreat}
              />

              <MonthlyStatsCard stats={monthlyStats} streakInfo={streakInfo} />

              <BudgetSetupCard
                budget={appState.budget}
                activePlan={activePlan}
                resetToken={resetToken}
                onChangeBudget={handleChangeBudget}
              />
            </div>
          </>
        )}

        {activeTab === 'log' && (
          <>
            <div className="left-column">
              <DailyCheckInPanel
                activePlan={activePlan}
                resetToken={resetToken}
                historyEditToken={historyEditToken}
                onLogExpense={handleLogExpense}
                onTopUp={handleTopUp}
              />
            </div>

            <div className="right-column">
              <ExpenseHistoryPanel
                dailyLogs={appState.dailyLogs}
                onEditLog={handleEditLog}
                onDeleteLog={handleDeleteLog}
              />
            </div>
          </>
        )}

        {activeTab === 'simulate' && (
          <>
            <div className="left-column">
              <div className={`sim-sticky-mascot ${isSimScrolled ? 'has-shrunk' : ''}`}>
                <CatMascotCard
                  mascot={mascot}
                  budget={appState.budget}
                  activePlan={activePlan}
                  accessory={effectiveAccessory}
                  hasSimulatorTreat={simulation.hasTreat}
                  preferActual={preferActualMascot}
                  compact
                  shrunk={isSimScrolled}
                  onTogglePreferActual={() => setPreferActualMascot((prev) => !prev)}
                  onPetCat={handlePetCat}
                />
              </div>

              <PlannedTreatsPanel
                plannedTreats={appState.plannedTreats}
                remainingBudget={appState.budget.remainingBudget}
                onEatTreat={handleEatTreat}
                onRemoveTreat={handleRemoveTreat}
                onToggleMode={handleToggleTreatMode}
                onClearAll={handleClearAllTreats}
              />
            </div>

            <div className="right-column">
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
          </>
        )}

        {activeTab === 'stats' && (
          <>
            <div className="left-column">
              <MonthlyStatsCard stats={monthlyStats} streakInfo={streakInfo} alwaysShow />

              <AnalyticsChartsCard
                weeklyData={weeklyChartData}
                monthlyData={monthlyAnalytics}
              />

              <NongSomLevelCard
                progress={nongSomProgress}
                onOpenWardrobe={() => setWardrobeOpen(true)}
                onClaimDailyCoins={handleClaimDailyCoins}
              />
            </div>

            <div className="right-column">
              <BudgetSetupCard
                budget={appState.budget}
                activePlan={activePlan}
                resetToken={resetToken}
                onChangeBudget={handleChangeBudget}
              />

              <AppPreferencesCard
                isStandalone={isStandalone}
                canInstallPwa={Boolean(deferredPwaPrompt)}
                onInstallPwa={handleInstallPwa}
                reminder={reminder}
                notificationPermission={notificationPermission}
                onToggleReminder={handleToggleReminder}
                onChangeReminderTime={handleChangeReminderTime}
                onTestReminder={handleTestReminder}
                onDownloadCalendarReminder={handleDownloadCalendarReminder}
                onOpenSupport={() => setSupportOpen(true)}
              />

              <PlannedTreatsPanel
                plannedTreats={appState.plannedTreats}
                remainingBudget={appState.budget.remainingBudget}
                onEatTreat={handleEatTreat}
                onRemoveTreat={handleRemoveTreat}
                onToggleMode={handleToggleTreatMode}
                onClearAll={handleClearAllTreats}
              />
            </div>
          </>
        )}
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
            <button
              type="button"
              className="footer-action footer-support-action"
              onClick={() => {
                playSound('pop', soundEnabled);
                setSupportOpen(true);
              }}
            >
              🐟 เลี้ยงปลาทูน้องส้ม
            </button>
            <span aria-hidden="true">•</span>
            <a href="/privacy.html" className="footer-link">
              นโยบายความเป็นส่วนตัว
            </a>
          </div>
        </div>
      </footer>

      {/* Mobile Floating 4-Tab Bottom Navigation */}
      <nav className="mobile-bottom-nav nav-4-cols" aria-label="เมนูหลักมือถือ">
        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'home' ? 'active' : ''}`}
          onClick={() => setActiveTab('home')}
        >
          <Home size={18} />
          <span>หน้าหลัก</span>
          {activePlan.hasActiveMission && <span className="nav-dot" aria-hidden="true" />}
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'log' ? 'active' : ''}`}
          onClick={() => setActiveTab('log')}
        >
          <PlusCircle size={18} />
          <span>บันทึก</span>
          {monthlyStats.mealsTodayCount > 0 && (
            <span className="nav-count num">{monthlyStats.mealsTodayCount}</span>
          )}
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'simulate' ? 'active' : ''}`}
          onClick={() => setActiveTab('simulate')}
        >
          <Sparkles size={18} />
          <span>จำลองมื้อ</span>
          {appState.plannedTreats.length > 0 && (
            <span className="nav-count num">{appState.plannedTreats.length}</span>
          )}
        </button>

        <button
          type="button"
          className={`mobile-nav-btn ${activeTab === 'stats' ? 'active' : ''}`}
          onClick={() => setActiveTab('stats')}
        >
          <BarChart3 size={18} />
          <span>สถิติ</span>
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
        coinSummary={nongSomProgress.coinSummary}
        onSelect={handleSelectAccessory}
        onBuyWithCoins={handleBuyAccessoryWithCoins}
        onClaimDailyCoins={handleClaimDailyCoins}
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

      <SupportModal
        open={supportOpen}
        accessory={effectiveAccessory}
        onClose={() => setSupportOpen(false)}
      />
    </div>
  );
}
