// utils/theme.ts
import { ThemeId } from "../storage/shopStorage";

/**
 * 앱에서 사용할 테마 색상 정의
 */
export const THEME_COLORS: Record<ThemeId, string> = {
  GREEN: "#00ff88",
  PURPLE: "#a855f7",
  BLUE: "#3b82f6",
  ORANGE: "#f59e0b",
};

/**
 * 기본 액센트 색상 반환 함수
 */
export function getAccent(theme: ThemeId) {
  return THEME_COLORS[theme] ?? THEME_COLORS.GREEN;
}

/**
 * 과거 코드 호환용 (이름만 다른 동일 함수)
 * getAccentColor 를 사용하는 파일들도 정상 동작하게 해줌
 */
export const getAccentColor = getAccent;
