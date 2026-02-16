// utils/xp.ts
export const XP_CONFIG = {
  DISTANCE_XP_PER_KM: 25,
  TIME_XP_PER_MIN: 2,

  GOAL_BONUS: 40,

  PACE_FAST_THRESHOLD: 4.5,
  PACE_MID_THRESHOLD: 6.5,
  PACE_FAST_BONUS: 0.08,
  PACE_MID_BONUS: 0.05,

  MIN_XP: 40,
  MAX_XP: 450,

  STREAK_BONUS: {
    D3: 10,
    D7: 25,
    D14: 60,
    D30: 120,
  },
};

export type XpInput = {
  distanceKm: number;
  timeSec: number;
  paceMinPerKm?: number;
  goalReached?: boolean;
};

export function calcRunXP(input: XpInput) {
  const distance = Math.max(0, input.distanceKm);
  const minutes = Math.max(0, input.timeSec) / 60;

  const distanceXP = distance * XP_CONFIG.DISTANCE_XP_PER_KM;
  const timeXP = minutes * XP_CONFIG.TIME_XP_PER_MIN;

  let mult = 1.0;
  const pace = input.paceMinPerKm;
  if (pace && Number.isFinite(pace)) {
    if (pace <= XP_CONFIG.PACE_FAST_THRESHOLD) mult += XP_CONFIG.PACE_FAST_BONUS;
    else if (pace <= XP_CONFIG.PACE_MID_THRESHOLD) mult += XP_CONFIG.PACE_MID_BONUS;
  }

  let xp = (distanceXP + timeXP) * mult;
  if (input.goalReached) xp += XP_CONFIG.GOAL_BONUS;

  xp = Math.max(XP_CONFIG.MIN_XP, Math.min(XP_CONFIG.MAX_XP, Math.round(xp)));
  return xp;
}

export function calcStreakBonusXP(streakDays: number) {
  const d = Math.max(0, Math.floor(streakDays || 0));
  if (d >= 30) return XP_CONFIG.STREAK_BONUS.D30;
  if (d >= 14) return XP_CONFIG.STREAK_BONUS.D14;
  if (d >= 7) return XP_CONFIG.STREAK_BONUS.D7;
  if (d >= 3) return XP_CONFIG.STREAK_BONUS.D3;
  return 0;
}
