// app/(tabs)/explore/index.tsx
import { router } from "expo-router";
import React, { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type Course = {
  id: string;
  title: string;
  distanceKm: number; // 추천 목표 거리
  tags: string[];
  desc?: string;
};

export default function ExploreScreen() {
  // ✅ 지금은 하드코딩(나중에 추천 알고리즘/위치 기반으로 교체)
  const courses = useMemo<Course[]>(
    () => [
      {
        id: "course_blossom",
        title: "벚꽃 코스",
        distanceKm: 1.0,
        tags: ["러닝", "위치 기반", "🔥 인기"],
        desc: "가볍게 워밍업하기 좋은 코스",
      },
      {
        id: "course_trail",
        title: "트레일 코스",
        distanceKm: 1.5,
        tags: ["러닝", "위치 기반", "🔥 인기"],
        desc: "조금 더 달리기 좋은 코스",
      },
      {
        id: "course_hangang",
        title: "한강 코스",
        distanceKm: 3.0,
        tags: ["러닝", "위치 기반", "🔥 인기"],
        desc: "대표 러닝 코스(기본 3km 추천)",
      },
    ],
    []
  );

  const startRun = (c: Course) => {
    router.push({
      pathname: "/(tabs)/running",
      params: {
        courseId: c.id,
        courseTitle: c.title,
        courseGoalKm: String(c.distanceKm),
      },
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>추천 코스</Text>

      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        {courses.map((c) => (
          <TouchableOpacity
            key={c.id}
            activeOpacity={0.85}
            style={styles.card}
            onPress={() => startRun(c)}
          >
            <View style={styles.cardTop}>
              <Text style={styles.cardTitle}>{c.title}</Text>
              <Text style={styles.distance}>거리 {c.distanceKm.toFixed(1)}km</Text>
            </View>

            {!!c.desc && <Text style={styles.desc}>{c.desc}</Text>}

            <View style={styles.tagRow}>
              {c.tags.map((t) => (
                <View key={t} style={styles.tag}>
                  <Text style={styles.tagText}>{t}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              activeOpacity={0.9}
              onPress={() => startRun(c)}
              style={styles.startBtn}
            >
              <Text style={styles.startBtnText}>이 코스로 러닝 시작</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 22 },
  title: { color: "#00ff88", fontSize: 26, fontWeight: "900", marginBottom: 14 },

  card: {
    backgroundColor: "#0c0c0c",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  cardTitle: { color: "#fff", fontSize: 18, fontWeight: "900" },
  distance: { color: "#00ff88", fontWeight: "900" },

  desc: { marginTop: 8, color: "#9aa0a6", fontWeight: "700", lineHeight: 18 },

  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  tag: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  tagText: { color: "#c7c7c7", fontWeight: "800", fontSize: 12 },

  startBtn: {
    marginTop: 14,
    backgroundColor: "#00ff88",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
  },
  startBtnText: { color: "#000", fontWeight: "900" },
});
