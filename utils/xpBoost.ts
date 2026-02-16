// utils/xpBoost.ts
import {
  addBoostHours,
  getBoostUntilMs,
  isBoostActive,
} from "../storage/xpBoostStorage";
import { isProCached } from "./purchases";

/** ✅ XP 배수: Pro면 항상 2배, 아니면 부스트 켜졌을 때만 2배 */
export async function getXpMultiplier(): Promise<number> {
  if (isProCached()) return 2;

  try {
    const active = await isBoostActive();
    return active ? 2 : 1;
  } catch {
    return 1;
  }
}

/**
 * ✅ missions.tsx가 원하는 형태:
 * activateXpBoost(2) -> "부스트 종료시각 ms" (number) 반환
 */
export async function activateXpBoost(hours = 2): Promise<number> {
  // Pro면 “항상 2배” 취급인데, UI에서 종료시간 표시가 필요하면
  // 일단 2시간 뒤로 가짜 종료시간을 만들어서 반환해줌 (표시용)
  if (isProCached()) {
    return Date.now() + hours * 60 * 60 * 1000;
  }

  const untilMs = await addBoostHours(hours);
  return untilMs;
}

/** ✅ UI에서 상태 표시용 */
export async function getXpBoostInfo(): Promise<{
  active: boolean;
  multiplier: number;
  endsAt: string | null;
  untilMs: number;
}> {
  if (isProCached()) {
    return {
      active: true,
      multiplier: 2,
      endsAt: null,
      untilMs: 0,
    };
  }

  try {
    const untilMs = await getBoostUntilMs();
    const active = Date.now() < untilMs;
    return {
      active,
      multiplier: active ? 2 : 1,
      endsAt: active ? new Date(untilMs).toISOString() : null,
      untilMs,
    };
  } catch {
    return { active: false, multiplier: 1, endsAt: null, untilMs: 0 };
  }
}
