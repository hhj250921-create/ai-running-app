import AsyncStorage from "@react-native-async-storage/async-storage";

const PENDING_KEY = "PENDING_BATTLE";
const ACTIVE_KEY = "ACTIVE_BATTLE";

export type BattleRule =
  | { type: "distance"; distanceKm: number }
  | { type: "time"; durationSec: number };

export type BattleInvite = {
  v: 1;
  type: "battle_invite";
  battleId: string;
  rule: BattleRule;
  createdAt: string;
};

export async function savePendingBattle(invite: BattleInvite) {
  await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(invite));
}

export async function getPendingBattle(): Promise<BattleInvite | null> {
  const raw = await AsyncStorage.getItem(PENDING_KEY);
  return raw ? (JSON.parse(raw) as BattleInvite) : null;
}

export async function clearPendingBattle() {
  await AsyncStorage.removeItem(PENDING_KEY);
}

export async function saveActiveBattle(invite: BattleInvite) {
  await AsyncStorage.setItem(ACTIVE_KEY, JSON.stringify(invite));
}

export async function getActiveBattle(): Promise<BattleInvite | null> {
  const raw = await AsyncStorage.getItem(ACTIVE_KEY);
  return raw ? (JSON.parse(raw) as BattleInvite) : null;
}

export async function clearActiveBattle() {
  await AsyncStorage.removeItem(ACTIVE_KEY);
}
