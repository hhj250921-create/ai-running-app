// storage/progressEvents.ts
export type LevelUpPayload = {
  oldLevel: number;
  newLevel: number;
  gainedBadges: string[]; // BadgeId[]여도 됨 (의존성 줄이려고 string)
  totalXP: number;
};

type Listener = (payload: LevelUpPayload) => void;

const listeners = new Set<Listener>();

export function onLevelUp(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function emitLevelUp(payload: LevelUpPayload) {
  listeners.forEach((fn) => {
    try {
      fn(payload);
    } catch (e) {
      console.log("levelUp listener error:", e);
    }
  });
}
