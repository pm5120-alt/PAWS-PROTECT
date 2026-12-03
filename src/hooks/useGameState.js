import { useCallback, useEffect, useMemo, useState } from "react";
import { LANGUAGES, readInitialLanguage, saveLanguage, translate, languageLocale } from "../i18n.js";

const STORAGE_KEY = "pawsProtectState.v2";
const DEFAULT_STATE = {
  xp: 0,
  completedLearning: [], completedMissions: [], badges: [], quizBest: 0, quizCompleted: false,
  gameDoses: [], gameCompleted: false, gameBestTime: null, gameRuns: 0,
  immersiveCheckpoints: [], immersiveCompleted: false, immersiveBestTime: null, immersiveRuns: 0,
};

const BADGES = [
  { id: "first-step", name: "First Step", icon: "🐾", test: (s) => s.completedLearning.length >= 1 },
  { id: "learning-explorer", name: "Learning Explorer", icon: "📚", test: (s) => s.completedLearning.length >= 3 },
  { id: "safety-smart", name: "Safety Smart", icon: "🩺", test: (s) => s.completedMissions.includes("bite") },
  { id: "prevention-hero", name: "Prevention Hero", icon: "💉", test: (s) => s.completedLearning.includes(2) },
  { id: "myth-buster", name: "Myth Buster", icon: "🧠", test: (s) => s.completedMissions.includes("myth") },
  { id: "dose-runner", name: "Checkpoint Runner", icon: "🥽", test: (s) => s.immersiveCheckpoints.length >= 4 },
  { id: "rabies-guardian", name: "Rabies Guardian", icon: "🏆", test: (s) => s.quizCompleted && s.completedLearning.length === 5 && s.completedMissions.length >= 3 && s.immersiveCompleted },
  { id: "immersive-guardian", name: "Immersive Guardian", icon: "🥽", test: (s) => s.immersiveCompleted || s.immersiveCheckpoints.length >= 4 },
];

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STATE, ...parsed,
      gameDoses: Array.isArray(parsed.gameDoses) ? parsed.gameDoses : [],
      immersiveCheckpoints: Array.isArray(parsed.immersiveCheckpoints) ? parsed.immersiveCheckpoints : [] };
  } catch { return DEFAULT_STATE; }
}
function saveState(state) { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* localStorage unavailable */ } }

export function levelForXp(xp, language = "en") {
  const data = xp >= 750 ? ["Community Guardian", 750, null]
    : xp >= 500 ? ["Rabies Defender", 500, 750]
      : xp >= 250 ? ["Safety Scout", 250, 500]
        : ["Paw Explorer", 0, 250];
  return { name: translate(language, data[0]), min: data[1], next: data[2] };
}

export default function useGameState() {
  const [state, setState] = useState(loadState);
  const [phase, setPhase] = useState("immersive");
  const [toast, setToast] = useState(null);
  const [language, setLanguageState] = useState(readInitialLanguage);

  useEffect(() => saveState(state), [state]);
  useEffect(() => {
    if (!language) return;
    document.documentElement.lang = languageLocale(language);
    document.documentElement.dir = "ltr";
  }, [language]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const setLanguage = useCallback((next) => {
    if (!LANGUAGES.some((item) => item.code === next)) return;
    setLanguageState(next);
    saveLanguage(next);
    setToast(null);
  }, []);

  const level = useMemo(() => levelForXp(state.xp, language || "en"), [state.xp, language]);
  const maybeUnlockBadges = useCallback((candidate) => {
    const newlyUnlocked = BADGES.filter((badge) => badge.test(candidate) && !candidate.badges.includes(badge.id));
    if (!newlyUnlocked.length) return candidate;
    return { ...candidate, badges: [...candidate.badges, ...newlyUnlocked.map((b) => b.id)] };
  }, []);

  const completeLearning = useCallback((index) => {
    setState((prev) => {
      if (prev.completedLearning.includes(index)) return prev;
      return maybeUnlockBadges({ ...prev, completedLearning: [...prev.completedLearning, index], xp: prev.xp + 20 });
    });
    setToast(`${translate(language, "Learning complete! +20 XP")}`);
  }, [language, maybeUnlockBadges]);

  const completeMission = useCallback((id, amount = 50) => {
    setState((prev) => {
      if (prev.completedMissions.includes(id)) return prev;
      const completedMissions = [...prev.completedMissions, id];
      const missionBonus = completedMissions.length === 3 ? 75 : 0;
      return maybeUnlockBadges({ ...prev, completedMissions, xp: prev.xp + amount + missionBonus });
    });
    setToast(`${translate(language, "Mission complete!")} +${amount} XP`);
  }, [language, maybeUnlockBadges]);

  const completeQuiz = useCallback((score) => {
    setState((prev) => {
      const firstCompletion = !prev.quizCompleted;
      return maybeUnlockBadges({ ...prev, quizBest: Math.max(prev.quizBest, score), quizCompleted: true, xp: prev.xp + (firstCompletion ? 100 : 0) });
    });
    setToast(state.quizCompleted ? translate(language, "Quiz complete! Best score updated.") : translate(language, "Quiz complete! +100 XP"));
  }, [language, maybeUnlockBadges, state.quizCompleted]);

  const recordGameDose = useCallback((doseNumber) => {
    setState((prev) => {
      if (prev.gameDoses.includes(doseNumber)) return prev;
      return maybeUnlockBadges({ ...prev, gameDoses: [...prev.gameDoses, doseNumber], xp: prev.xp + 25 });
    });
    setToast(`${translate(language, "CHECKPOINT")} ${doseNumber} ${translate(language, "SECURED")}! +25 XP`);
  }, [language, maybeUnlockBadges]);

  const completeGame = useCallback((timeRemaining) => {
    setState((prev) => {
      const firstCompletion = !prev.gameCompleted;
      return maybeUnlockBadges({ ...prev, gameCompleted: true, gameBestTime: prev.gameBestTime === null ? timeRemaining : Math.max(prev.gameBestTime, timeRemaining), gameRuns: prev.gameRuns + 1, xp: prev.xp + (firstCompletion ? 100 : 0) });
    });
    setToast(state.gameCompleted ? translate(language, "Rescue complete! Replay cleared.") : translate(language, "Game complete! +100 XP"));
  }, [language, maybeUnlockBadges, state.gameCompleted]);

  const recordImmersiveCheckpoint = useCallback((checkpointId) => {
    setState((prev) => {
      if (prev.immersiveCheckpoints.includes(checkpointId)) return prev;
      return maybeUnlockBadges({ ...prev, immersiveCheckpoints: [...prev.immersiveCheckpoints, checkpointId], xp: prev.xp + 25 });
    });
  }, [maybeUnlockBadges]);

  const completeImmersive = useCallback((timeRemaining) => {
    setState((prev) => maybeUnlockBadges({ ...prev, immersiveCompleted: true, immersiveBestTime: prev.immersiveBestTime === null ? timeRemaining : Math.min(prev.immersiveBestTime, timeRemaining), immersiveRuns: prev.immersiveRuns + 1 }));
    setToast(translate(language, "Immersive Rescue complete!"));
  }, [language, maybeUnlockBadges]);

  const addBonusXp = useCallback((amount) => setState((prev) => ({ ...prev, xp: prev.xp + amount })), []);
  const resetProgress = useCallback(() => { setState({ ...DEFAULT_STATE }); setToast(translate(language, "Reset demo progress")); }, [language]);
  const currentBadges = BADGES.map((badge) => ({ ...badge, name: translate(language || "en", badge.name), unlocked: state.badges.includes(badge.id) }));

  return { language, setLanguage, phase, setPhase, state, level, badges: currentBadges, toast,
    completeLearning, completeMission, completeQuiz, recordGameDose, completeGame, recordImmersiveCheckpoint, completeImmersive, addBonusXp, resetProgress };
}
