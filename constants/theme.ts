// constants/theme.ts
export type AccentThemeId = "GREEN" | "PURPLE" | "BLUE" | "ORANGE";
export type RingId = "NONE" | "BRONZE" | "NEON";

export const ACCENT_COLORS: Record<AccentThemeId, string> = {
  GREEN: "#00ff88",
  PURPLE: "#a855f7",
  BLUE: "#3b82f6",
  ORANGE: "#f59e0b",
};

export function getAccentColor(theme: AccentThemeId | null | undefined) {
  if (!theme) return ACCENT_COLORS.GREEN;
  return ACCENT_COLORS[theme] ?? ACCENT_COLORS.GREEN;
}

/**
 * 링은 “프로필 뱃지/카드 테두리” 같은 곳에 적용하는 용도.
 * - BRONZE: 은은한 테두리
 * - NEON: 살짝 glow(그림자) 느낌
 */
export function getRingStyle(ring: RingId | null | undefined) {
  if (!ring || ring === "NONE") return null;

  if (ring === "BRONZE") {
    return {
      borderWidth: 1,
      borderColor: "rgba(205, 127, 50, 0.75)", // bronze 느낌
    } as const;
  }

  // NEON
  return {
    borderWidth: 1,
    borderColor: "rgba(0, 255, 136, 0.85)",
    shadowColor: "#00ff88",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8, // android
  } as const;
}
