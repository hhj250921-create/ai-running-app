import { hapticLevelUp } from "./haptics";
import { playLevelUpSound } from "./sound";

export async function playLevelUpFX() {
  // 동시에 실행
  await Promise.all([playLevelUpSound(), hapticLevelUp()]);
}
