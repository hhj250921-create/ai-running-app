import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import { Animated, Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Props = {
  visible: boolean;
  level: number;
  onClose: () => void;
  badgeName?: string;
};

export default function LevelUpModal({ visible, level, onClose, badgeName }: Props) {
  const scale = useRef(new Animated.Value(0.7)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;

    scale.setValue(0.7);
    opacity.setValue(0);
    glow.setValue(0);

    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 700, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0, duration: 700, useNativeDriver: true }),
        ])
      ),
    ]).start();
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, { transform: [{ scale }], opacity }]}>
          <Animated.View style={[styles.glow, { opacity: glow }]} />

          <Ionicons name="trophy" size={40} color="#00ff88" />
          <Text style={styles.title}>LEVEL UP!</Text>
          <Text style={styles.level}>Lv. {level}</Text>

          {!!badgeName && (
            <View style={styles.badgePill}>
              <Ionicons name="ribbon" size={16} color="#00ff88" />
              <Text style={styles.badgeText}>{badgeName}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.btn} onPress={onClose}>
            <Text style={styles.btnText}>확인</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#0b0b0b",
    borderRadius: 18,
    paddingVertical: 22,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.25)",
    alignItems: "center",
    overflow: "hidden",
  },
  glow: {
    position: "absolute",
    width: 260,
    height: 260,
    borderRadius: 260,
    backgroundColor: "rgba(0,255,136,0.12)",
  },
  title: { marginTop: 10, color: "#fff", fontSize: 20, fontWeight: "900" },
  level: { marginTop: 6, color: "#00ff88", fontSize: 28, fontWeight: "900" },
  badgePill: {
    marginTop: 10,
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    backgroundColor: "rgba(0,255,136,0.10)",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.18)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  badgeText: { color: "#c8ffe8", fontWeight: "900" },
  btn: {
    marginTop: 16,
    backgroundColor: "#00ff88",
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  btnText: { color: "#000", fontWeight: "900", fontSize: 16 },
});
