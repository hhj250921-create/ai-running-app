// storage/streakShieldStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "streak_shields_v1";

export async function getStreakShields(): Promise<number> {
  const raw = await AsyncStorage.getItem(KEY);
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

export async function addStreakShields(n: number) {
  const cur = await getStreakShields();
  const next = cur + Math.max(0, Math.floor(n || 0));
  await AsyncStorage.setItem(KEY, String(next));
  return next;
}

export async function consumeStreakShield(): Promise<boolean> {
  const cur = await getStreakShields();
  if (cur <= 0) return false;
  await AsyncStorage.setItem(KEY, String(cur - 1));
  return true;
}
