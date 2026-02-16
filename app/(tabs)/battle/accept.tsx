// app/(tabs)/battle/accept.tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const BATTLE_STORAGE_KEY = "BATTLE_ACTIVE_V1";

type InvitePayload = {
  v: number;
  type: "battle_invite";
  battleId: string;
  mode: "distance" | "time";
  target?: { distanceKm: number | null; timeSec: number | null };
  host?: {
    userId?: string | null;
    nickname?: string | null;
    badgeId?: string | null;
    distanceKm: number;
    timeSec: number;
    pace: string;
  } | null;
  createdAt?: string;
};

export default function BattleAcceptScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const payload = useMemo(() => {
    try {
      return JSON.parse(String(params.payload ?? "{}")) as InvitePayload;
    } catch {
      return null;
    }
  }, [params.payload]);

  const onAccept = async () => {
    if (!payload?.battleId || payload.type !== "battle_invite") {
      Alert.alert("오류", "잘못된 대결 초대야.");
      return;
    }
    if (!payload.host) {
      Alert.alert("오류", "호스트 기록이 없어서 시작할 수 없어.");
      return;
    }

    // ✅ 1) AsyncStorage 저장 (running.tsx가 이걸 읽음)
    await AsyncStorage.setItem(
      BATTLE_STORAGE_KEY,
      JSON.stringify({
        ...payload,
        role: "join",
        acceptedAt: new Date().toISOString(),
      })
    );

    // ✅ 2) params도 같이 넘김 (running.tsx가 params > storage 우선)
    router.replace({
      pathname: "/(tabs)/running",
      params: {
        role: "join",
        battleId: payload.battleId,
        battleMode: payload.mode,

        targetDistanceKm:
          payload.mode === "distance" && payload.target?.distanceKm != null
            ? String(payload.target.distanceKm)
            : undefined,
        targetTimeSec:
          payload.mode === "time" && payload.target?.timeSec != null
            ? String(payload.target.timeSec)
            : undefined,

        hostNickname: payload.host.nickname ?? "호스트",
        hostBadgeId: payload.host.badgeId ?? "",

        hostDistanceKm: String(payload.host.distanceKm ?? 0),
        hostTimeSec: String(payload.host.timeSec ?? 0),
        hostPace: String(payload.host.pace ?? "0.00"),
      },
    });
  };

  if (!payload) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>대결 초대</Text>

      <TouchableOpacity style={styles.accept} onPress={onAccept}>
        <Text style={styles.acceptText}>수락하고 러닝 시작</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.reject} onPress={() => router.replace("/(tabs)/battle")}>
        <Text style={styles.rejectText}>거절</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 20 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", marginBottom: 20 },
  accept: { backgroundColor: "#00ff88", padding: 16, borderRadius: 14 },
  acceptText: { color: "#000", fontWeight: "900", textAlign: "center" },
  reject: { marginTop: 12, padding: 16 },
  rejectText: { color: "#fff", textAlign: "center", fontWeight: "800" },
});
