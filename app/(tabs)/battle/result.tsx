import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo } from "react";
import { Share, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function BattleResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const mode = String(params.mode ?? "distance") as "distance" | "time";
  const battleId = String(params.battleId ?? "");
  const myDistanceKm = Number(String(params.myDistanceKm ?? "0"));
  const myTimeSec = Number(String(params.myTimeSec ?? "0"));
  const myPace = String(params.myPace ?? "0.00");

  const targetDistanceKm = Number(String(params.targetDistanceKm ?? "0"));
  const targetTimeSec = Number(String(params.targetTimeSec ?? "0"));

  const pretty = useMemo(() => {
    const mm = Math.floor(myTimeSec / 60);
    const ss = String(myTimeSec % 60).padStart(2, "0");

    const tmm = Math.floor(targetTimeSec / 60);
    const tss = String(targetTimeSec % 60).padStart(2, "0");

    return {
      myTime: `${mm}:${ss}`,
      target:
        mode === "distance"
          ? `${targetDistanceKm.toFixed(2)}km`
          : `${tmm}:${tss}`,
      modeText: mode === "distance" ? "🏁 같은 거리 누가 더 빠름" : "⏱ 같은 시간 누가 더 멀리",
    };
  }, [mode, myTimeSec, targetDistanceKm, targetTimeSec]);

  const onShare = async () => {
    const text =
      `🔥 러닝 대결 결과!\n` +
      `기준: ${pretty.modeText}\n` +
      `목표: ${pretty.target}\n\n` +
      `내 기록\n` +
      `거리: ${myDistanceKm.toFixed(2)}km\n` +
      `시간: ${pretty.myTime}\n` +
      `페이스: ${myPace} min/km\n\n` +
      `#러닝대결 #러닝 #AI러닝앱`;

    await Share.share({ message: text });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>대결 결과</Text>

      <View style={styles.card}>
        <Text style={styles.label}>대결 ID</Text>
        <Text style={styles.value}>{battleId || "-"}</Text>

        <Text style={[styles.label, { marginTop: 12 }]}>기준</Text>
        <Text style={styles.value}>{pretty.modeText}</Text>

        <Text style={[styles.label, { marginTop: 12 }]}>목표</Text>
        <Text style={styles.green}>{pretty.target}</Text>

        <View style={styles.hr} />

        <Text style={styles.label}>내 기록</Text>
        <Text style={styles.value}>거리: {myDistanceKm.toFixed(2)}km</Text>
        <Text style={styles.value}>시간: {pretty.myTime}</Text>
        <Text style={styles.value}>페이스: {myPace} min/km</Text>
      </View>

      {/* ✅ 공유 버튼(인스타/틱톡은 Share로 “공유 시트” 띄우는 방식) */}
      <TouchableOpacity style={styles.shareBtn} onPress={onShare}>
        <Text style={styles.shareText}>📤 인스타/틱톡 공유</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.backBtn} onPress={() => router.replace("/(tabs)")} >
        <Text style={styles.backText}>홈으로</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 28 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", marginBottom: 14 },

  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  label: { color: "#888", fontWeight: "900" },
  value: { color: "#fff", fontWeight: "900", marginTop: 6 },
  green: { color: "#00ff88", fontWeight: "900", fontSize: 20, marginTop: 6 },
  hr: { height: 1, backgroundColor: "rgba(255,255,255,0.06)", marginVertical: 14 },

  shareBtn: {
    position: "absolute",
    right: 18,
    top: 28,
    backgroundColor: "#111",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  shareText: { color: "#fff", fontWeight: "900" },

  backBtn: {
    marginTop: 16,
    backgroundColor: "#00ff88",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  backText: { color: "#000", fontWeight: "900" },
});
