// storage/coinStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "coins_v1";

export async function getCoins(): Promise<number> {
  const raw = await AsyncStorage.getItem(KEY);
  const n = raw ? Number(raw) : 0;
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

async function setCoins(v: number) {
  const next = Math.max(0, Math.floor(v || 0));
  await AsyncStorage.setItem(KEY, String(next));
  return next;
}

export async function addCoins(amount: number): Promise<number> {
  const add = Math.max(0, Math.floor(amount || 0));
  const cur = await getCoins();
  return await setCoins(cur + add);
}

export async function spendCoins(amount: number): Promise<{ ok: boolean; coins: number }> {
  const cost = Math.max(0, Math.floor(amount || 0));
  const cur = await getCoins();
  if (cur < cost) return { ok: false, coins: cur };
  const coins = await setCoins(cur - cost);
  return { ok: true, coins };
}

export async function resetCoins() {
  await AsyncStorage.removeItem(KEY);
}
