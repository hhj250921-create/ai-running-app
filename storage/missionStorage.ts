// storage/missionStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getIsPro } from "./subscriptionStorage"; // ✅ Pro 상태로 ad target 결정

const KEY = "missions_v4"; // ✅ 버전 올려서 기존 저장값 꼬임 방지 (중요)

export type MissionType = "daily" | "weekly";
export type MissionKind = "auto" | "manual";

export type MissionMetric =
  | "run_count"
  | "distance_km"
  | "weekly_distance_km"
  | "weekly_run_count"
  | "manual_count"
  | "ad_watch";

export type Mission = {
  id: string;
  type: MissionType;
  kind: MissionKind;

  title: string;
  description: string;
  xpReward: number;

  metric: MissionMetric;
  target: number;
  progress: number;
  completed: boolean;
  completedAt?: string;

  claimed: boolean;
  claimedAt?: string;

  cycleKey: string;
};

export type MissionsState = {
  dailyKey: string;
  weeklyKey: string;
  missions: Mission[];
};

function pad2(n: number) {
  return n.toString().padStart(2, "0");
}
function nowISO() {
  return new Date().toISOString();
}
function getLocalDateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}
function getISOWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${weekNo}`;
}

async function readState(): Promise<MissionsState | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
async function writeState(state: MissionsState) {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

// ✅ 광고 미션 target: 무료 5 / Pro 20 (저장/판정까지 동일)
async function getAdTarget(): Promise<number> {
  try {
    const pro = await getIsPro();
    return pro ? 20 : 5;
  } catch {
    return 5;
  }
}

/* =========================
   DAILY MISSIONS
========================= */
function makeDailyMissions(dailyKey: string, adTarget: number): Mission[] {
  return [
    {
      id: `d_${dailyKey}_run1`,
      type: "daily",
      kind: "auto",
      title: "오늘 러닝 1회",
      description: "오늘 러닝을 1번 완료해요.",
      xpReward: 40,
      metric: "run_count",
      target: 1,
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: dailyKey,
    },
    {
      id: `d_${dailyKey}_1km`,
      type: "daily",
      kind: "auto",
      title: "오늘 1km 달성",
      description: "오늘 총 1km를 달성해요.",
      xpReward: 35,
      metric: "distance_km",
      target: 1,
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: dailyKey,
    },
    {
      id: `d_${dailyKey}_3km`,
      type: "daily",
      kind: "auto",
      title: "오늘 3km 달성",
      description: "오늘 총 3km를 달성해요.",
      xpReward: 60,
      metric: "distance_km",
      target: 3,
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: dailyKey,
    },

    // 수동
    {
      id: `d_${dailyKey}_warmup`,
      type: "daily",
      kind: "manual",
      title: "준비운동 하기",
      description: "러닝 전 준비운동을 완료해요.",
      xpReward: 25,
      metric: "manual_count",
      target: 1,
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: dailyKey,
    },
    {
      id: `d_${dailyKey}_water`,
      type: "daily",
      kind: "manual",
      title: "물 한 컵 마시기",
      description: "수분 보충은 러닝 컨디션의 핵심!",
      xpReward: 15,
      metric: "manual_count",
      target: 1,
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: dailyKey,
    },
    {
      id: `d_${dailyKey}_ad`,
      type: "daily",
      kind: "manual",
      title: "광고 보기",
      description: "광고를 보고 미션을 진행해요.",
      xpReward: 20, // ✅ “미션 보상 XP” (광고 자체 보상은 XP부스트로 따로)
      metric: "ad_watch",
      target: adTarget, // ✅ 여기서 5/20 저장됨
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: dailyKey,
    },
  ];
}

/* =========================
   WEEKLY MISSIONS
========================= */
function makeWeeklyMissions(weeklyKey: string): Mission[] {
  return [
    {
      id: `w_${weeklyKey}_7km`,
      type: "weekly",
      kind: "auto",
      title: "주간 7km 누적",
      description: "이번 주 누적 7km를 달성해요.",
      xpReward: 140,
      metric: "weekly_distance_km",
      target: 7,
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: weeklyKey,
    },
    {
      id: `w_${weeklyKey}_run3`,
      type: "weekly",
      kind: "auto",
      title: "주간 러닝 3회",
      description: "이번 주 러닝을 3번 완료해요.",
      xpReward: 160,
      metric: "weekly_run_count",
      target: 3,
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: weeklyKey,
    },
    {
      id: `w_${weeklyKey}_run5`,
      type: "weekly",
      kind: "auto",
      title: "주간 러닝 5회",
      description: "이번 주 러닝을 5번 완료해요.",
      xpReward: 260,
      metric: "weekly_run_count",
      target: 5,
      progress: 0,
      completed: false,
      claimed: false,
      cycleKey: weeklyKey,
    },
  ];
}

/* =========================
   GET / ROTATE CYCLES
========================= */
export async function getMissionsState(): Promise<MissionsState> {
  const dailyKey = getLocalDateKey();
  const weeklyKey = getISOWeekKey();
  const adTarget = await getAdTarget();

  const prev = await readState();
  if (!prev) {
    const state: MissionsState = {
      dailyKey,
      weeklyKey,
      missions: [...makeDailyMissions(dailyKey, adTarget), ...makeWeeklyMissions(weeklyKey)],
    };
    await writeState(state);
    return state;
  }

  let missions = prev.missions;
  let changed = false;

  // ✅ 날짜/주차 바뀌면 새로 생성(그때의 adTarget 반영)
  if (prev.dailyKey !== dailyKey) {
    missions = missions.filter((m) => m.type !== "daily");
    missions.push(...makeDailyMissions(dailyKey, adTarget));
    changed = true;
  }

  if (prev.weeklyKey !== weeklyKey) {
    missions = missions.filter((m) => m.type !== "weekly");
    missions.push(...makeWeeklyMissions(weeklyKey));
    changed = true;
  }

  // ✅ 같은 날에도 Pro 상태가 바뀌면 ad_watch target을 자동 업데이트
  const patched = missions.map((m) => {
    if (m.type === "daily" && m.metric === "ad_watch") {
      if (m.target !== adTarget) {
        const nextProgress = Math.min(adTarget, Math.max(0, m.progress ?? 0));
        const completed = nextProgress >= adTarget;
        return {
          ...m,
          target: adTarget,
          progress: nextProgress,
          completed,
          completedAt: completed ? (m.completedAt ?? nowISO()) : undefined,
        };
      }
    }
    return m;
  });

  if (changed || patched !== missions) {
    missions = patched;
    await writeState({ dailyKey, weeklyKey, missions });
  }

  return { dailyKey, weeklyKey, missions };
}

/* =========================
   AUTO PROGRESS
========================= */
export async function applyRunToMissions(distanceKm: number, runCountInc = 1) {
  const state = await getMissionsState();

  const missions = state.missions.map((m) => {
    if (m.completed || m.kind !== "auto") return m;

    let next = m.progress;
    if (m.metric === "run_count") next += runCountInc;
    if (m.metric === "distance_km") next += distanceKm;
    if (m.metric === "weekly_distance_km") next += distanceKm;
    if (m.metric === "weekly_run_count") next += runCountInc;

    next = Math.min(next, m.target);
    const completed = next >= m.target;

    return {
      ...m,
      progress: next,
      completed,
      completedAt: completed ? nowISO() : undefined,
    };
  });

  await writeState({ ...state, missions });
}

/* =========================
   CLAIM / COMPLETE
========================= */
export async function claimMissionReward(id: string) {
  const state = await getMissionsState();
  let xp = 0;

  const missions = state.missions.map((m) => {
    if (m.id !== id || !m.completed || m.claimed) return m;
    xp = m.xpReward;
    return { ...m, claimed: true, claimedAt: nowISO() };
  });

  await writeState({ ...state, missions });
  return { xp };
}

export async function completeMission(id: string) {
  const state = await getMissionsState();

  let updated: Mission | null = null;

  const missions = state.missions.map((m) => {
    if (m.id !== id || m.completed) return m;

    const next: Mission = {
      ...m,
      progress: m.target,
      completed: true,
      completedAt: nowISO(),
    };

    updated = next;
    return next;
  });

  await writeState({ ...state, missions });
  return updated;
}

/* =========================
   ✅ MANUAL PROGRESS
========================= */
export async function addMissionProgress(id: string, delta: number) {
  const state = await getMissionsState();

  let updated: Mission | null = null;

  const missions = state.missions.map((m) => {
    if (m.id !== id) return m;

    if (m.completed) {
      updated = m;
      return m;
    }

    const nextProgress = Math.min(m.target, Math.max(0, (m.progress ?? 0) + (delta ?? 0)));
    const completed = nextProgress >= m.target;

    const next: Mission = {
      ...m,
      progress: nextProgress,
      completed,
      completedAt: completed ? nowISO() : undefined,
    };

    updated = next;
    return next;
  });

  await writeState({ ...state, missions });
  return updated;
}

// (옵션) 디버그용
export async function resetMissions() {
  await AsyncStorage.removeItem(KEY);
  return await getMissionsState();
}
