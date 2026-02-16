import React, { useEffect, useRef } from "react";
import { Animated, Modal, Text, TouchableOpacity, View } from "react-native";

type Props = {
  visible: boolean;
  newLevel: number;
  earnedBadges: number[]; // 예: [10] 이런식
  onClose: () => void;
};

function badgeText(level: number) {
  // 멋있는 뱃지 이름(원하면 나중에 바꾸자)
  switch (level) {
    case 10:
      return "🥉 브론즈 러너";
    case 20:
      return "🥈 실버 러너";
    case 30:
      return "🥇 골드 러너";
    case 40:
      return "💎 다이아 러너";
    case 50:
      return "👑 레전드 러너";
    default:
      return `🏅 Lv.${level} 배지`;
  }
}

export default function LevelUpModal({ visible, newLevel, earnedBadges, onClose }: Props) {
  const scale = useRef(new Animated.Value(0.7)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    scale.setValue(0.7);
    fade.setValue(0);

    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }),
    ]).start();
  }, [visible, fade, scale]);

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", padding: 22 }}>
        <Animated.View
          style={{
            opacity: fade,
            transform: [{ scale }],
            backgroundColor: "#111",
            borderRadius: 18,
            padding: 20,
            borderWidth: 1,
            borderColor: "#00ff88",
          }}
        >
          <Text style={{ color: "#00ff88", fontSize: 24, fontWeight: "900", textAlign: "center" }}>
            🎉 LEVEL UP!
          </Text>

          <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800", textAlign: "center", marginTop: 10 }}>
            Lv. {newLevel}
          </Text>

          {earnedBadges.length > 0 ? (
            <View style={{ marginTop: 14 }}>
              <Text style={{ color: "#aaa", textAlign: "center", marginBottom: 8 }}>
                새 뱃지 획득!
              </Text>
              {earnedBadges.map((b) => (
                <Text key={b} style={{ color: "#fff", textAlign: "center", fontSize: 16, fontWeight: "700" }}>
                  {badgeText(b)}
                </Text>
              ))}
            </View>
          ) : (
            <Text style={{ color: "#aaa", textAlign: "center", marginTop: 14 }}>
              계속 달려서 뱃지를 모아봐!
            </Text>
          )}

          <TouchableOpacity
            onPress={onClose}
            style={{
              marginTop: 18,
              backgroundColor: "#00ff88",
              paddingVertical: 14,
              borderRadius: 14,
              alignItems: "center",
            }}
          >
            <Text style={{ color: "#000", fontWeight: "900", fontSize: 16 }}>확인</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}
