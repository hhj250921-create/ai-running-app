// storage/shopStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { spendCoins } from "./coinStorage";

const KEY = "shop_v1";

export type ThemeId = "GREEN" | "PURPLE" | "BLUE" | "ORANGE";
export type RingId = "NONE" | "BRONZE" | "NEON";

export type ShopState = {
  ownedThemes: ThemeId[];
  equippedTheme: ThemeId;

  ownedRings: RingId[];
  equippedRing: RingId;

  // (옵션) 스트릭 보호권
  streakShields: number;

  updatedAt: string;
};

function nowISO() {
  return new Date().toISOString();
}

function defaultState(): ShopState {
  return {
    ownedThemes: ["GREEN"],
    equippedTheme: "GREEN",

    ownedRings: ["NONE"],
    equippedRing: "NONE",

    streakShields: 0,
    updatedAt: nowISO(),
  };
}

async function read(): Promise<ShopState> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return defaultState();
  try {
    const s = JSON.parse(raw);

    const ownedThemes: ThemeId[] = Array.isArray(s.ownedThemes) ? s.ownedThemes : ["GREEN"];
    const equippedTheme: ThemeId = ownedThemes.includes(s.equippedTheme) ? s.equippedTheme : "GREEN";

    const ownedRings: RingId[] = Array.isArray(s.ownedRings) ? s.ownedRings : ["NONE"];
    const equippedRing: RingId = ownedRings.includes(s.equippedRing) ? s.equippedRing : "NONE";

    const streakShields = typeof s.streakShields === "number" ? Math.max(0, Math.floor(s.streakShields)) : 0;

    return {
      ownedThemes: Array.from(new Set(ownedThemes)),
      equippedTheme,
      ownedRings: Array.from(new Set(ownedRings)),
      equippedRing,
      streakShields,
      updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : nowISO(),
    };
  } catch {
    return defaultState();
  }
}

async function write(state: ShopState) {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

export async function getShopState() {
  return await read();
}

export async function resetShop() {
  await AsyncStorage.removeItem(KEY);
}

/* =========================
   THEME
========================= */
export async function buyTheme(id: ThemeId, cost: number) {
  const prev = await read();
  if (prev.ownedThemes.includes(id)) return { ok: true as const, alreadyOwned: true as const, state: prev };

  const pay = await spendCoins(cost);
  if (!pay.ok) return { ok: false as const, reason: "NOT_ENOUGH_COINS" as const, coins: pay.coins, state: prev };

  const next: ShopState = {
    ...prev,
    ownedThemes: Array.from(new Set([...prev.ownedThemes, id])),
    updatedAt: nowISO(),
  };
  await write(next);
  return { ok: true as const, alreadyOwned: false as const, state: next, coins: pay.coins };
}

export async function equipTheme(id: ThemeId) {
  const prev = await read();
  if (!prev.ownedThemes.includes(id)) return { ok: false as const, state: prev };
  const next: ShopState = { ...prev, equippedTheme: id, updatedAt: nowISO() };
  await write(next);
  return { ok: true as const, state: next };
}

/* =========================
   RING
========================= */
export async function buyRing(id: RingId, cost: number) {
  const prev = await read();
  if (prev.ownedRings.includes(id)) return { ok: true as const, alreadyOwned: true as const, state: prev };

  const pay = await spendCoins(cost);
  if (!pay.ok) return { ok: false as const, reason: "NOT_ENOUGH_COINS" as const, coins: pay.coins, state: prev };

  const next: ShopState = {
    ...prev,
    ownedRings: Array.from(new Set([...prev.ownedRings, id])),
    updatedAt: nowISO(),
  };
  await write(next);
  return { ok: true as const, alreadyOwned: false as const, state: next, coins: pay.coins };
}

export async function equipRing(id: RingId) {
  const prev = await read();
  if (!prev.ownedRings.includes(id)) return { ok: false as const, state: prev };
  const next: ShopState = { ...prev, equippedRing: id, updatedAt: nowISO() };
  await write(next);
  return { ok: true as const, state: next };
}

/* =========================
   STREAK SHIELD (옵션)
========================= */
export async function buyStreakShield(cost: number) {
  const prev = await read();

  const pay = await spendCoins(cost);
  if (!pay.ok) return { ok: false as const, reason: "NOT_ENOUGH_COINS" as const, coins: pay.coins, state: prev };

  const next: ShopState = {
    ...prev,
    streakShields: (prev.streakShields || 0) + 1,
    updatedAt: nowISO(),
  };
  await write(next);
  return { ok: true as const, state: next, coins: pay.coins };
}

export async function consumeStreakShield(): Promise<{ ok: boolean; state: ShopState }> {
  const prev = await read();
  if ((prev.streakShields || 0) <= 0) return { ok: false, state: prev };

  const next: ShopState = { ...prev, streakShields: prev.streakShields - 1, updatedAt: nowISO() };
  await write(next);
  return { ok: true, state: next };
}
