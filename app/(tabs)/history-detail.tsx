import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo } from "react";
import { Alert, Pressable, Share, StyleSheet, Text, View } from "react-native";

type Params = {
  id?: string;
  date?: string;
  distance?: string;
  time?: string;
  pace?: string;
  courseTitle?: string;
};

export default function HistoryDetailScreen() {
  const params = useLocalSearchParams<Params>();

  const distance = Number(params.distance ?? 0);
  const time = Number(params.time ?? 0);
  const pace = String(params.pace ?? "0.00");
  const date = String(params.date ?? "");
  const courseTitle = params.courseTitle ? String(params.courseTitle) : undefined;

  const timeText = useMemo(() => {
    const m = Math.floor(time / 60);
    const s = (time % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }, [time]);

  const dateText = useMemo(() => {
    try {
      return new Date(date).toLocaleString("ko-KR");
    } catch {
      return date;
    }
  }, [date]);

  const onShare = async () => {
    try {
      const text =
        `🏃 러닝 기록\n` +
        `📅 ${dateText}\n` +
        (courseTitle ? `🗺️ 코스: ${courseTitle}\n` : "") +
        `📍 거리: ${distance.toFixed(2)}km\n` +
        `⏱️ 시간: ${timeText}\n` +
        `⚡ 페이스: ${pace} min/km\n` +
        `\n#AI러닝앱`;

      await Share.share({ message: text });
    } catch (e) {
      console.error(e);
      Alert.alert("공유 실패", "공유 중 문제가 생겼어요.");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>

        <Text style={styles.headerTitle}>기록 상세</Text>

        <Pressable onPress={onShare} style={styles.shareBtn}>
          <Ionicons name="share-social" size={18} color="#000" />
          <Text style={styles.shareText}>공유</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.date}>{dateText}</Text>

        {courseTitle ? (
          <View style={styles.pill}>
            <Ionicons name="map" size={14} color="#00ff88" />
            <Text style={styles.pillText}>{courseTitle}</Text>
          </View>
        ) : null}

        <View style={styles.row}>
          <Text style={styles.label}>거리</Text>
          <Text style={styles.value}>{distance.toFixed(2)} km</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>시간</Text>
          <Text style={styles.value}>{timeText}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>페이스</Text>
          <Text style={styles.value}>{pace} min/km</Text>
        </View>
      </View>

      <Text style={styles.hint}>상단 “공유”를 누르면 카톡/인스타/메모 등으로 보낼 수 있어!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 16 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14 },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "900" },

  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#111",
    alignItems: "center",
    justifyContent: "center",
  },

  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#00ff88",
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 12,
    justifyContent: "center",
  },
  shareText: { fontWeight: "900", color: "#000" },

  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  date: { color: "#aaa", fontWeight: "800", marginBottom: 12, textAlign: "center" },

  pill: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "rgba(0,255,136,0.10)",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    marginBottom: 14,
  },
  pillText: { color: "#c8ffe8", fontWeight: "900" },

  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 10 },
  label: { color: "#aaa", fontWeight: "800" },
  value: { color: "#fff", fontWeight: "900", fontSize: 16 },

  hint: { color: "#666", marginTop: 14, textAlign: "center", fontWeight: "700" },
});
