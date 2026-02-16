// storage/xpBoostStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY_UNTIL = "XP_BOOST_UNTIL_MS";

// ✅ 부스트 만료 시각(ms)
export async function getBoostUntilMs(): Promise<number> {
  const v = await AsyncStorage.getItem(KEY_UNTIL);
  const n = v ? Number(v) : 0;
  return Number.isFinite(n) ? n : 0;
}

export async function setBoostUntilMs(untilMs: number): Promise<void> {
  await AsyncStorage.setItem(KEY_UNTIL, String(untilMs));
}

export async function clearBoost(): Promise<void> {
  await AsyncStorage.removeItem(KEY_UNTIL);
}

export async function isBoostActive(): Promise<boolean> {
  const until = await getBoostUntilMs();
  return Date.now() < until;
}

// ✅ hours시간 만큼 부스트 연장 (누적 연장 방식)
export async function addBoostHours(hours: number): Promise<number> {
  const now = Date.now();
  const curUntil = await getBoostUntilMs();
  const base = Math.max(now, curUntil); // 이미 켜져있으면 거기서 연장
  const next = base + hours * 60 * 60 * 1000;
  await setBoostUntilMs(next);
  return next;
}
// ✅ minutes분 만큼 부스트 연장 (누적 연장 방식)
export async function addBoostMinutes(minutes: number): Promise<number> {
  const now = Date.now();
  const curUntil = await getBoostUntilMs();
  const base = Math.max(now, curUntil);
  const next = base + minutes * 60 * 1000;
  await setBoostUntilMs(next);
  return next;
}
