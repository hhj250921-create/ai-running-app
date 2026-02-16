import AsyncStorage from "@react-native-async-storage/async-storage";

const PROGRESS_KEY = "progress_v1";
const BADGES_KEY = "badges_v1";

// 레벨업 필요 XP (레벨이 올라갈수록 더 필요)
function xpNeededForLevel(level: number) {
  // 예: Lv1->2: 100, Lv2->3: 140, Lv3->4: 180 ...
  return 60 + (level - 1) * 40;
}

export type Progress = {
  level: number;
  xp: number; // 현재 레벨에서의 XP
  totalXp: number; // 누적 XP (통계용)
};

export async function getProgress(): Promise<Progress> {
  const raw = await AsyncStorage.getItem(PROGRESS_KEY);
  if (!raw) return { level: 1, xp: 0, totalXp: 0 };
  try {
    return JSON.parse(raw) as Progress;
  } catch {
    return { level: 1, xp: 0, totalXp: 0 };
  }
}

async function setProgress(p: Progress) {
  await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
}

export async function getBadges(): Promise<number[]> {
  const raw = await AsyncStorage.getItem(BADGES_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as number[];
  } catch {
    return [];
  }
}

async function setBadges(badges: number[]) {
  await AsyncStorage.setItem(BADGES_KEY, JSON.stringify(badges));
}

/**
 * XP 추가 + 레벨업 처리
 * @returns 이전/이후 레벨 + 현재 XP
 */
export async function addXP(amount: number): Promise<{
  prevLevel: number;
  newLevel: number;
  xp: number;
  totalXp: number;
}> {
  const prev = await getProgress();
  let level = prev.level;
  let xp = prev.xp + amount;
  let totalXp = prev.totalXp + amount;

  // 레벨업 반복 처리
  while (xp >= xpNeededForLevel(level)) {
    xp -= xpNeededForLevel(level);
    level += 1;
  }

  const next: Progress = { level, xp, totalXp };
  await setProgress(next);

  return {
    prevLevel: prev.level,
    newLevel: next.level,
    xp: next.xp,
    totalXp: next.totalXp,
  };
}

/**
 * milestone 레벨 도달 시 뱃지 지급
 * 10,20,30,40,50 레벨
 * @returns 이번에 새로 지급된 뱃지 레벨 배열
 */
export async function claimMilestoneBadges(currentLevel: number): Promise<number[]> {
  const milestones = [10, 20, 30, 40, 50];
  const owned = await getBadges();

  const newlyEarned: number[] = [];
  for (const m of milestones) {
    if (currentLevel >= m && !owned.includes(m)) {
      newlyEarned.push(m);
    }
  }

  if (newlyEarned.length > 0) {
    await setBadges([...owned, ...newlyEarned].sort((a, b) => a - b));
  }

  return newlyEarned;
}
