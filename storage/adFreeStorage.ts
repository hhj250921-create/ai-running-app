// storage/adFreeStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY_UNTIL = "adfree_until_ms_v1";

export async function getAdFreeUntilMs(): Promise<number> {
  const raw = await AsyncStorage.getItem(KEY_UNTIL);
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) ? n : 0;
}

export async function isAdFreeActive(): Promise<boolean> {
  const until = await getAdFreeUntilMs();
  return Date.now() < until;
}

// 누적 연장
export async function addAdFreeHours(hours: number): Promise<number> {
  const now = Date.now();
  const cur = await getAdFreeUntilMs();
  const base = Math.max(now, cur);
  const next = base + hours * 60 * 60 * 1000;
  await AsyncStorage.setItem(KEY_UNTIL, String(next));
  return next;
}
