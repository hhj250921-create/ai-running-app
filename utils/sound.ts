// utils/sound.ts
import { Audio } from "expo-av";

export type SoundKey =
  | "countdown_beep"
  | "goal_reached"
  | "pause"
  | "resume"
  | "stop"
  | "level_up";

const soundCache = new Map<SoundKey, Audio.Sound>();
let audioReady = false;

async function ensureAudioMode() {
  if (audioReady) return;

  await Audio.setAudioModeAsync({
    allowsRecordingIOS: false,
    staysActiveInBackground: false,
    playsInSilentModeIOS: true,
    shouldDuckAndroid: true,
    interruptionModeIOS: Audio.INTERRUPTION_MODE_IOS_DO_NOT_MIX,
    interruptionModeAndroid: Audio.INTERRUPTION_MODE_ANDROID_DO_NOT_MIX,
    playThroughEarpieceAndroid: false,
  });

  audioReady = true;
}

/**
 * ✅ 사운드 파일은 반드시 "프로젝트 루트/assets/sounds/" 안에 넣어줘.
 * 예)
 *  - assets/sounds/beep.mp3
 *  - assets/sounds/success.mp3
 *  - assets/sounds/click.mp3
 *  - assets/sounds/stop.mp3
 *  - assets/sounds/levelup.mp3
 */
const SOURCES: Record<SoundKey, any> = {
  countdown_beep: require("../assets/sounds/beep.mp3"),
  goal_reached: require("../assets/sounds/success.mp3"),
  pause: require("../assets/sounds/click.mp3"),
  resume: require("../assets/sounds/click.mp3"),
  stop: require("../assets/sounds/stop.mp3"),
  level_up: require("../assets/sounds/levelup.mp3"),
};

async function loadSound(key: SoundKey) {
  await ensureAudioMode();

  const cached = soundCache.get(key);
  if (cached) return cached;

  const { sound } = await Audio.Sound.createAsync(SOURCES[key], { shouldPlay: false });
  soundCache.set(key, sound);
  return sound;
}

export async function playSound(key: SoundKey, volume = 1.0) {
  try {
    const s = await loadSound(key);
    await s.setPositionAsync(0);
    await s.setVolumeAsync(Math.max(0, Math.min(1, volume)));
    await s.playAsync();
  } catch (e) {
    console.log("playSound error:", e);
  }
}

export async function unloadAllSounds() {
  const arr = Array.from(soundCache.values());
  soundCache.clear();
  await Promise.all(
    arr.map(async (s) => {
      try {
        await s.unloadAsync();
      } catch {}
    })
  );
}
