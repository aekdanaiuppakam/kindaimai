import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Home, Sparkles, SlidersHorizontal } from 'lucide-react';
import CatMascotCard from './components/CatMascotCard.jsx';
import BudgetSetupCard from './components/BudgetSetupCard.jsx';
import SpecialMissionCard from './components/SpecialMissionCard.jsx';
import TreatSimulator from './components/TreatSimulator.jsx';
import PlannedTreatsPanel from './components/PlannedTreatsPanel.jsx';
import DailyCheckInPanel from './components/DailyCheckInPanel.jsx';
import {
  simulateTreat,
  computeActivePlan,
  allocateDailyProgress,
  formatBaht
} from './utils/calculator.js';
import { resolveMascotState, PET_LINES } from './utils/mascot.js';
import {
  NO_TREAT_DRAFT,
  loadAppState,
  saveAppState,
  resetAppState
} from './utils/storage.js';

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
  const [appState, setAppState] = useState(() => loadAppState());
  const [resetToken, setResetToken] = useState(0);
  const [lockMode, setLockMode] = useState('countdown');
  const [lockNotice, setLockNotice] = useState(null);
  const [preferActualMascot, setPreferActualMascot] = useState(false);
  const [catReaction, setCatReaction] = useState(null);
  const [mobileTab, setMobileTab] = useState('home'); // 'home' | 'simulate' | 'settings'
  const reactionTimerRef = useRef(null);
  const petIndexRef = useRef(0);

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

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current) {
        clearTimeout(reactionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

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

  const handlePetCat = () => {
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
    } else {
      setLockNotice(
        `ล็อก "${treatName}" (${formatBaht(treatCost)} ฿) แบบถัวเฉลี่ยทั้งเดือนแล้ว — เหลือเฉลี่ย ${formatBaht(nextPlan.normalDailyBudget)} ฿/วัน`
      );
    }
  };

  const handleToggleTreatMode = (id) => {
    setLockNotice(null);
    setAppState((prev) => ({
      ...prev,
      plannedTreats: prev.plannedTreats.map((item) => {
        if (item.id !== id) return item;
        const nextMode = item.mode === 'spread' ? 'countdown' : 'spread';
        return {
          ...item,
          mode: nextMode,
          savedSoFar: 0,
          remainingSavingDays:
            nextMode === 'countdown'
              ? Math.max(1, Math.min(prev.budget.daysLeft, item.remainingSavingDays || item.daysUntil))
              : item.remainingSavingDays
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
    const eatenTarget = appState.plannedTreats.find((item) => item.id === id);
    if (eatenTarget) {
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

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: nextRemaining,
          daysLeft: nextDaysLeft
        },
        plannedTreats: prev.plannedTreats.filter((item) => item.id !== id),
        dailyLogs: [
          {
            id: createId('log'),
            amount: target.cost,
            actualAmountDeducted,
            actualDaysDeducted,
            note: `${target.emoji} ${target.name} (มื้อพิเศษ)`,
            deductDay: wantsDeductDay,
            isTreat: true,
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

  const handleLogExpense = ({ amount, note, deductDay, expectedDaily }) => {
    const timeLabel = formatNowLabel();
    if (deductDay && amount <= expectedDaily) {
      triggerReaction(
        {
          mood: 'celebrate',
          speech:
            activePlan.hasActiveMission
              ? `เย้! เข้าเป้าภารกิจวันนี้แล้ว น้องส้มภูมิใจในตัวนายสุดๆ! 🎯`
              : `เก่งมากเหมียว! คุมงบอยู่หมัดแบบนี้ มีเงินกินของอร่อยแน่นอน!`,
          sourceLabel: 'เช็กอินสำเร็จ!',
          thoughtEmoji: '✨',
          thoughtText: 'เก่งมาก!'
        },
        3200
      );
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
          daysLeft: nextDaysLeft
        },
        plannedTreats: nextTreats,
        dailyLogs: [
          {
            id: createId('log'),
            amount: safeAmount,
            actualAmountDeducted,
            actualDaysDeducted,
            note,
            deductDay,
            isTreat: false,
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

      return {
        ...prev,
        budget: {
          ...prev.budget,
          remainingBudget: prev.budget.remainingBudget + restoreAmount,
          daysLeft: Math.min(365, Math.max(1, prev.budget.daysLeft + restoreDays))
        },
        plannedTreats: nextTreats,
        dailyLogs: prev.dailyLogs.filter((item) => item.id !== id)
      };
    });
  };

  const handleResetDemo = () => {
    const fresh = resetAppState();
    setAppState(fresh);
    setLockMode('countdown');
    setLockNotice(null);
    setPreferActualMascot(false);
    setCatReaction(null);
    setResetToken((prev) => prev + 1);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon" aria-hidden="true">
              🐱
            </div>
            <div>
              <h1 className="brand-title">กินได้มั้ย?</h1>
              <p className="brand-subtitle">
                วางแผนค่ากิน &amp; มื้อพิเศษกับน้องส้ม
              </p>
            </div>
          </div>

          <div className="topbar-actions">
            <div
              className="demo-pill"
              title="ข้อมูลเก็บไว้ในเครื่องนี้ เตรียมพร้อมสำหรับเชื่อมระบบล็อกอินในขั้นถัดไป"
            >
              <span className="demo-dot" />
              <span>Demo</span>
            </div>
            <button type="button" className="icon-btn" onClick={handleResetDemo} title="รีเซ็ตค่าเริ่มต้น">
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
              hasSimulatorTreat={simulation.hasTreat}
              preferActual={preferActualMascot}
              onTogglePreferActual={() => setPreferActualMascot((prev) => !prev)}
              onPetCat={handlePetCat}
            />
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
              dailyLogs={appState.dailyLogs}
              resetToken={resetToken}
              onLogExpense={handleLogExpense}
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
    </div>
  );
}
