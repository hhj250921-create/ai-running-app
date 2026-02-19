// app/(tabs)/battle/accept.tsx
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const BATTLE_STORAGE_KEY = "BATTLE_ACTIVE_V1";

// ✅ 단일룰 invite만 받는 구조 (v3~v4 호환)
type InvitePayload = {
  v: number;
  type: "battle_invite";
  battleId: string;
  rule?: "distance_first_then_time";
  host: {
    userId?: string | null;
    nickname?: string | null;
    badgeId?: string | null;
    distanceKm: number;
    timeSec: number;
    pace: string;
  };
  createdAt?: string;
};

function safeParseInvite(s: string): InvitePayload | null {
  try {
    const obj = JSON.parse(String(s ?? "{}"));
    if (!obj || typeof obj !== "object") return null;
    if (obj.type !== "battle_invite") return null;
    if (!obj.battleId) return null;
    if (!obj.host) return null;
    if (typeof obj.host.distanceKm !== "number") return null;
    if (typeof obj.host.timeSec !== "number") return null;
    return obj as InvitePayload;
  } catch {
    return null;
  }
}

export default function BattleAcceptScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const invite = useMemo(() => {
    return safeParseInvite(String(params.payload ?? ""));
  }, [params.payload]);

  const onAccept = async () => {
    if (!invite) {
      Alert.alert("오류", "잘못된 대결 QR이야.");
      return;
    }

    // ✅ 저장(있어도 되고 없어도 됨, running이 storage를 읽는 경우 대비)
    await AsyncStorage.setItem(
      BATTLE_STORAGE_KEY,
      JSON.stringify({
        v: invite.v,
        type: invite.type,
        battleId: invite.battleId,
        rule: invite.rule ?? "distance_first_then_time",
        role: "join",
        host: invite.host,
        acceptedAt: new Date().toISOString(),
      })
    );

    // ✅ running.tsx가 기존에 쓰는 params 키로 매핑
    router.replace({
      pathname: "/(tabs)/running",
      params: {
        role: "join",
        battleId: invite.battleId,
        battleRule: invite.rule ?? "distance_first_then_time", // running에서 안 쓰면 무시됨

        // running 화면에서 "상대 기록"으로 표시되는 값들(기존 키 유지)
        hostNickname: invite.host.nickname ?? "호스트",
        hostBadgeId: invite.host.badgeId ?? "",
        hostDistanceKm: String(invite.host.distanceKm ?? 0),
        hostTimeSec: String(invite.host.timeSec ?? 0),
        hostPace: String(invite.host.pace ?? "0.00"),
      },
    });
  };

  if (!invite) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>대결 초대</Text>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>상대 기록</Text>
        <Text style={styles.kv}>
          닉네임 <Text style={styles.green}>{invite.host.nickname ?? "호스트"}</Text>
        </Text>
        <Text style={styles.kv}>
          거리 <Text style={styles.green}>{(invite.host.distanceKm ?? 0).toFixed(2)}km</Text>
        </Text>
        <Text style={styles.kv}>
          시간 <Text style={styles.green}>{fmtTime(invite.host.timeSec ?? 0)}</Text>
        </Text>
        <Text style={styles.kv}>
          페이스 <Text style={styles.green}>{invite.host.pace ?? "0.00"}</Text>
        </Text>

        <View style={styles.hr} />
        <Text style={styles.rule}>룰: 거리 우선 / 같으면 시간(짧을수록 승)</Text>
      </View>

      <TouchableOpacity style={styles.accept} onPress={onAccept} activeOpacity={0.9}>
        <Text style={styles.acceptText}>수락하고 러닝 시작</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.reject} onPress={() => router.replace("/(tabs)/battle")} activeOpacity={0.9}>
        <Text style={styles.rejectText}>닫기</Text>
      </TouchableOpacity>
    </View>
  );
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${pad2(s)}`;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 22 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", marginBottom: 14 },

  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    marginBottom: 14,
  },
  cardTitle: { color: "#fff", fontWeight: "900", marginBottom: 10 },
  kv: { color: "#aaa", fontWeight: "800", marginTop: 6 },
  green: { color: "#00ff88", fontWeight: "900" },
  hr: { height: 1, backgroundColor: "rgba(255,255,255,0.08)", marginVertical: 12 },
  rule: { color: "#777", fontWeight: "800" },

  accept: { backgroundColor: "#00ff88", paddingVertical: 16, borderRadius: 14, alignItems: "center" },
  acceptText: { color: "#000", fontWeight: "900" },

  reject: {
    marginTop: 12,
    backgroundColor: "#111",
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  rejectText: { color: "#fff", fontWeight: "900" },
});
