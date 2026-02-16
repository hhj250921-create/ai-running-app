// components/LevelUpOverlay.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { LevelUpPayload, onLevelUp } from "../storage/progressEvents";
import { hapticSuccess } from "../utils/haptics";
import { playSound } from "../utils/sound";

function badgeText(badges: string[]) {
  if (!badges?.length) return "";
  // 너무 길면 잘라서 표시
  const shown = badges.slice(0, 3).join(", ");
  const extra = badges.length > 3 ? ` +${badges.length - 3}` : "";
  return `획득 뱃지: ${shown}${extra}`;
}

export default function LevelUpOverlay() {
  const [payload, setPayload] = useState<LevelUpPayload | null>(null);

  const anim = useRef(new Animated.Value(0)).current; // 0: 숨김, 1: 표시
  const hideTimer = useRef<NodeJS.Timeout | null>(null);

  const title = useMemo(() => {
    if (!payload) return "";
    if (payload.newLevel > payload.oldLevel) return `🎉 레벨 업! LV${payload.newLevel}`;
    if (payload.gainedBadges?.length) return `🏅 뱃지 획득!`;
    return "업데이트";
  }, [payload]);

  const desc = useMemo(() => {
    if (!payload) return "";
    const b = badgeText(payload.gainedBadges || []);
    if (payload.newLevel > payload.oldLevel && b) return `LV${payload.oldLevel} → LV${payload.newLevel}\n${b}`;
    if (payload.newLevel > payload.oldLevel) return `LV${payload.oldLevel} → LV${payload.newLevel}`;
    if (b) return b;
    return "";
  }, [payload]);

  const show = async (p: LevelUpPayload) => {
    // 같은 이벤트가 연속으로 올 때 자연스럽게 갱신
    setPayload(p);

    // 사운드/진동 (실패해도 OK)
    playSound("level_up", 0.9).catch(() => {});
    hapticSuccess().catch(() => {});

    // 애니메이션 표시
    Animated.timing(anim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();

    // 자동 숨김
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      hide();
    }, 2600);
  };

  const hide = () => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setPayload(null);
    });
  };

  useEffect(() => {
    const off = onLevelUp((p) => {
      show(p);
    });

    return () => {
      off();
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!payload) return null;

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 0],
  });

  const opacity = anim;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        {
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <TouchableOpacity activeOpacity={0.9} onPress={hide} style={styles.card}>
        <View style={styles.dot} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{title}</Text>
          {!!desc && <Text style={styles.desc}>{desc}</Text>}
          <Text style={styles.hint}>탭하면 닫힘</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: 12,
    left: 12,
    right: 12,
    zIndex: 9999,
  },
  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.25)",
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    backgroundColor: "#00ff88",
    marginTop: 6,
  },
  title: { color: "#fff", fontSize: 16, fontWeight: "900" },
  desc: { color: "#b7c4bd", fontWeight: "800", marginTop: 6, lineHeight: 18 },
  hint: { color: "#666", fontWeight: "800", marginTop: 8, fontSize: 12 },
});
