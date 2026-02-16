// storage/progressStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getXpMultiplier } from "../utils/xpBoost";
import { emitLevelUp } from "./progressEvents";

const KEY = "progress_v1";

/** 레벨 보상 뱃지 + 스트릭 뱃지 */
export type BadgeId =
  | "LV10"
  | "LV20"
  | "LV30"
  | "LV40"
  | "LV50"
  | "STREAK_7"
  | "STREAK_14"
  | "STREAK_30";

export const BADGES: Record<BadgeId, { name: string; level?: number; streakDays?: number }> = {
  LV10: { name: "🥉 브론즈 러너", level: 10 },
  LV20: { name: "🥈 실버 러너", level: 20 },
  LV30: { name: "🥇 골드 러너", level: 30 },
  LV40: { name: "💎 다이아 러너", level: 40 },
  LV50: { name: "👑 레전드 러너", level: 50 },

  STREAK_7: { name: "🔥 7일 연속 러너", streakDays: 7 },
  STREAK_14: { name: "🔥 14일 연속 러너", streakDays: 14 },
  STREAK_30: { name: "🔥 30일 연속 러너", streakDays: 30 },
};

export type ProgressState = {
  totalXP: number;
  level: number;
  unlockedBadges: BadgeId[];

  equippedBadgeId: BadgeId | null;

  streakDays: number;
  lastRunDay: string | null;

  // ✅ 코인(상점 재화)
  coins: number;

  updatedAt: string;
};

export type AddXPResult = {
  added: number;
  totalXP: number;
  oldLevel: number;
  newLevel: number;
  leveledUp: boolean;
  gainedBadges: BadgeId[];
};

export type UpdateStreakResult = {
  alreadyCountedToday: boolean;
  oldStreakDays: number;
  streakDays: number;
  gainedBadges: BadgeId[];
  lastRunDay: string;
};

export type BadgeMeta = {
  title: string;
  subtitle: string;
  hidden: boolean;
};

export type BadgeListItem = {
  id: BadgeId;
  title: string;
  subtitle: string;
  hidden: boolean;
  unlocked: boolean;
  equipped: boolean;
};

function nowISO() {
  return new Date().toISOString();
}

function dayKey(d = new Date()) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function addDays(day: string, delta: number) {
  const [y, m, d] = day.split("-").map((x) => Number(x));
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + delta);
  return dayKey(dt);
}

export function xpToReachNextLevel(currentLevel: number) {
  const base = 120;
  const step = 20;
  return base + (currentLevel - 1) * step;
}

export function calcLevel(totalXP: number) {
  let lvl = 1;
  let spent = 0;

  while (true) {
    const need = xpToReachNextLevel(lvl);
    if (spent + need > totalXP) break;
    spent += need;
    lvl += 1;
    if (lvl > 999) break;
  }

  return lvl;
}

export function getLevelProgress(totalXP: number) {
  const level = calcLevel(totalXP);

  let spent = 0;
  for (let l = 1; l < level; l++) spent += xpToReachNextLevel(l);

  const xpInLevel = Math.max(0, totalXP - spent);
  const xpToNext = xpToReachNextLevel(level);
  const progress = xpToNext > 0 ? Math.min(1, xpInLevel / xpToNext) : 0;

  return { level, totalXP, xpInLevel, xpToNext, progress };
}

function defaultState(): ProgressState {
  return {
    totalXP: 0,
    level: 1,
    unlockedBadges: [],
    equippedBadgeId: null,
    streakDays: 0,
    lastRunDay: null,
    coins: 0, // ✅ 기본값
    updatedAt: nowISO(),
  };
}

async function read(): Promise<ProgressState> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return defaultState();

  try {
    const p = JSON.parse(raw);

    const totalXP = typeof p.totalXP === "number" ? p.totalXP : 0;
    const level = typeof p.level === "number" ? p.level : calcLevel(totalXP);

    const unlockedBadges: BadgeId[] = Array.isArray(p.unlockedBadges)
      ? (p.unlockedBadges.filter(Boolean) as BadgeId[])
      : [];

    const equippedBadgeId =
      typeof p.equippedBadgeId === "string" ? (p.equippedBadgeId as BadgeId) : null;

    const streakDays = typeof p.streakDays === "number" ? p.streakDays : 0;
    const lastRunDay = typeof p.lastRunDay === "string" ? p.lastRunDay : null;

    // ✅ 코인 복구
    const coins = typeof p.coins === "number" ? Math.max(0, Math.floor(p.coins)) : 0;

    const fixedEquipped =
      equippedBadgeId && unlockedBadges.includes(equippedBadgeId) ? equippedBadgeId : null;

    return {
      totalXP,
      level,
      unlockedBadges,
      equippedBadgeId: fixedEquipped,
      streakDays,
      lastRunDay,
      coins,
      updatedAt: typeof p.updatedAt === "string" ? p.updatedAt : nowISO(),
    };
  } catch {
    return defaultState();
  }
}

async function write(s: ProgressState) {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}

export async function getProgress(): Promise<ProgressState> {
  const s = await read();
  const lvl = calcLevel(s.totalXP);

  if (lvl !== s.level) {
    const fixed = { ...s, level: lvl, updatedAt: nowISO() };
    await write(fixed);
    return fixed;
  }
  return s;
}

export async function resetProgress() {
  await AsyncStorage.removeItem(KEY);
}

export function getBadgeMeta(id: BadgeId): BadgeMeta {
  const def = BADGES[id];
  const title = def?.name ?? "뱃지";

  const subtitle = def?.level
    ? `Lv.${def.level} 달성 시 획득`
    : def?.streakDays
    ? `${def.streakDays}일 연속 러닝 시 획득`
    : "";

  const hidden = Boolean(def?.streakDays);
  return { title, subtitle, hidden };
}

export async function buildBadgeList(opts?: { includeHidden?: boolean }): Promise<BadgeListItem[]> {
  const includeHidden = opts?.includeHidden ?? false;
  const p = await getProgress();

  const all = (Object.keys(BADGES) as BadgeId[]).map((id) => {
    const meta = getBadgeMeta(id);
    const unlocked = p.unlockedBadges.includes(id);
    const equipped = p.equippedBadgeId === id;
    return { id, ...meta, unlocked, equipped };
  });

  const filtered = includeHidden ? all : all.filter((x) => !x.hidden);

  const levelOf = (id: BadgeId) => BADGES[id].level ?? 9999;
  return filtered.sort((a, b) => {
    if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
    return levelOf(a.id) - levelOf(a.id) || a.id.localeCompare(b.id);
  });
}

export async function setEquippedBadge(id: BadgeId | null) {
  const prev = await getProgress();

  if (id === null) {
    const next = { ...prev, equippedBadgeId: null, updatedAt: nowISO() };
    await write(next);
    return next;
  }

  if (!prev.unlockedBadges.includes(id)) return prev;

  const next = { ...prev, equippedBadgeId: id, updatedAt: nowISO() };
  await write(next);
  return next;
}

export async function getEquippedBadge() {
  const p = await getProgress();
  return p.equippedBadgeId ?? null;
}

/* =========================
   ✅ 코인 API
========================= */
export async function addCoins(amount: number) {
  const add = Math.max(0, Math.floor(amount || 0));
  const prev = await getProgress();
  const next: ProgressState = {
    ...prev,
    coins: Math.max(0, (prev.coins ?? 0) + add),
    updatedAt: nowISO(),
  };
  await write(next);
  return { added: add, coins: next.coins };
}

export async function spendCoins(amount: number) {
  const cost = Math.max(0, Math.floor(amount || 0));
  const prev = await getProgress();
  const cur = Math.max(0, prev.coins ?? 0);

  if (cur < cost) {
    return { ok: false, coins: cur };
  }

  const next: ProgressState = {
    ...prev,
    coins: cur - cost,
    updatedAt: nowISO(),
  };
  await write(next);
  return { ok: true, coins: next.coins };
}

/** ✅ XP 추가 + 레벨업/뱃지 자동 지급 + 이벤트 발사 */
export async function addXP(amount: number): Promise<AddXPResult> {
  const baseAdd = Math.max(0, Math.floor(amount || 0));
  const mult = await getXpMultiplier();
  const add = Math.max(0, Math.floor(baseAdd * mult));

  const prev = await getProgress();

  const oldLevel = prev.level;
  const totalXP = prev.totalXP + add;
  const newLevel = calcLevel(totalXP);

  const gainedBadges: BadgeId[] = [];
  const nextBadges = new Set<BadgeId>(prev.unlockedBadges);

  (Object.keys(BADGES) as BadgeId[]).forEach((bid) => {
    const def = BADGES[bid];
    if (!def.level) return;

    if (newLevel >= def.level && !nextBadges.has(bid)) {
      nextBadges.add(bid);
      gainedBadges.push(bid);
    }
  });

  let equipped = prev.equippedBadgeId;
  if (!equipped) {
    const newlyLevelBadge = gainedBadges.find((bid) => Boolean(BADGES[bid].level));
    if (newlyLevelBadge) equipped = newlyLevelBadge;
  }

  const next: ProgressState = {
    ...prev,
    totalXP,
    level: newLevel,
    unlockedBadges: Array.from(nextBadges),
    equippedBadgeId: equipped ?? null,
    updatedAt: nowISO(),
  };

  await write(next);

  if (newLevel > oldLevel || gainedBadges.length > 0) {
    emitLevelUp({ oldLevel, newLevel, gainedBadges, totalXP });
  }

  return {
    added: add,
    totalXP,
    oldLevel,
    newLevel,
    leveledUp: newLevel > oldLevel,
    gainedBadges,
  };
}

export async function updateStreakOnRun(): Promise<UpdateStreakResult> {
  const prev = await getProgress();

  const today = dayKey(new Date());
  const last = prev.lastRunDay;
  const oldStreak = prev.streakDays || 0;

  if (last === today) {
    return {
      alreadyCountedToday: true,
      oldStreakDays: oldStreak,
      streakDays: oldStreak,
      gainedBadges: [],
      lastRunDay: today,
    };
  }

  const yesterday = addDays(today, -1);
  const nextStreak = last === yesterday ? oldStreak + 1 : 1;

  const gainedBadges: BadgeId[] = [];
  const nextBadges = new Set<BadgeId>(prev.unlockedBadges);

  (Object.keys(BADGES) as BadgeId[]).forEach((bid) => {
    const def = BADGES[bid];
    if (!def.streakDays) return;

    if (nextStreak >= def.streakDays && !nextBadges.has(bid)) {
      nextBadges.add(bid);
      gainedBadges.push(bid);
    }
  });

  const next: ProgressState = {
    ...prev,
    streakDays: nextStreak,
    lastRunDay: today,
    unlockedBadges: Array.from(nextBadges),
    updatedAt: nowISO(),
  };

  await write(next);

  if (gainedBadges.length > 0) {
    emitLevelUp({
      oldLevel: next.level,
      newLevel: next.level,
      gainedBadges,
      totalXP: next.totalXP,
    });
  }

  return {
    alreadyCountedToday: false,
    oldStreakDays: oldStreak,
    streakDays: nextStreak,
    gainedBadges,
    lastRunDay: today,
  };
}
