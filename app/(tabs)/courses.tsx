// app/(tabs)/courses.tsx
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { CourseStat, getRecommendedCourses } from "../../storage/courseStorage";

function fmtDate(iso: string) {
  try {
    return iso.slice(0, 10);
  } catch {
    return "";
  }
}

export default function CoursesScreen() {
  const [items, setItems] = useState<CourseStat[]>([]);

  const load = async () => {
    const list = await getRecommendedCourses(8);
    setItems(list);
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 24 }}>
      <Text style={styles.title}>추천 코스</Text>
      <Text style={styles.desc}>내 러닝 기록 기반으로 “자주/최근 달린 코스”를 추천해줘.</Text>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>
            아직 코스 기록이 없어. 러닝을 저장할 때 코스 정보를 붙이면 추천이 생겨!
          </Text>
        </View>
      ) : (
        <View style={{ marginTop: 12, gap: 10 }}>
          {items.map((c) => (
            <View key={c.courseId} style={styles.card}>
              <Text style={styles.cardTitle}>{c.courseTitle}</Text>
              <Text style={styles.cardSub}>
                {c.runsCount}회 · 평균 {c.avgDistanceKm.toFixed(2)}km · 최근 {fmtDate(c.lastRunAt)}
              </Text>

              <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
                <TouchableOpacity style={styles.btn} onPress={() => load()}>
                  <Text style={styles.btnText}>새로고침</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.btn, styles.btnGreen]}
                  onPress={() => {
                    // ✅ “코스로 시작”은 일단 러닝탭으로 보내고,
                    // 나중에 running.tsx에서 courseId/courseTitle을 받아 저장에 붙이면 완성됨.
                    router.push({
                      pathname: "/(tabs)/running",
                      params: { courseId: c.courseId, courseTitle: c.courseTitle },
                    });
                  }}
                >
                  <Text style={[styles.btnText, { color: "#000" }]}>이 코스로 시작</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 26 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900" },
  desc: { color: "#777", fontWeight: "800", marginTop: 8 },

  empty: {
    marginTop: 14,
    backgroundColor: "#0c0c0c",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  emptyText: { color: "#777", fontWeight: "800", lineHeight: 18 },

  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  cardTitle: { color: "#fff", fontWeight: "900", fontSize: 16 },
  cardSub: { color: "#888", fontWeight: "800", marginTop: 6 },

  btn: {
    flex: 1,
    backgroundColor: "#111",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  btnGreen: { backgroundColor: "#00ff88", borderColor: "rgba(0,255,136,0.25)" },
  btnText: { color: "#fff", fontWeight: "900" },
});
