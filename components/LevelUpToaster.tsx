import { Audio } from "expo-av";
import React, { useEffect, useRef, useState } from "react";

import { setOnLevelUpListener } from "../storage/progressEvents";
import { BADGES, BadgeId } from "../storage/progressStorage";
import LevelUpModal from "./LevelUpModal";

export default function LevelUpToaster() {
  const [visible, setVisible] = useState(false);
  const [level, setLevel] = useState(1);
  const [badgeName, setBadgeName] = useState<string | undefined>(undefined);

  const soundRef = useRef<Audio.Sound | null>(null);

  const playLevelUpSound = async () => {
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      const { sound } = await Audio.Sound.createAsync(
        require("../assets/sounds/levelup.mp3"),
        { shouldPlay: true }
      );
      soundRef.current = sound;
    } catch (e) {
      console.log("levelup sound error:", e);
    }
  };

  useEffect(() => {
    Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      staysActiveInBackground: false,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
    }).catch(() => {});

    setOnLevelUpListener(async (payload) => {
      const gained = payload.gainedBadges ?? [];
      const firstBadge = gained[0] as BadgeId | undefined;
      const badgeText = firstBadge ? BADGES[firstBadge]?.name : undefined;

      setLevel(payload.newLevel);
      setBadgeName(badgeText);

      if (payload.newLevel > payload.oldLevel || gained.length > 0) {
        await playLevelUpSound();
        setVisible(true);
      }
    });

    return () => {
      setOnLevelUpListener(null);
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
    };
  }, []);

  return (
    <LevelUpModal
      visible={visible}
      level={level}
      badgeName={badgeName}
      onClose={() => {
        setVisible(false);
        setBadgeName(undefined);
      }}
    />
  );
}
