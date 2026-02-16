import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";

import {
    Course,
    difficultyLabel,
    getCourseById,
    getFavoriteCourseIds,
    toggleFavorite,
} from "../../storage/courseStorage";

export default function CourseDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const courseId = params.id ?? "";

  const course: Course | undefined = useMemo(() => getCourseById(courseId), [courseId]);

  const [fav, setFav] = useState(false);

  useEffect(() => {
    (async () => {
      const ids = await getFavoriteCourseIds();
      setFav(ids.includes(courseId));
    })();
  }, [courseId]);

  if (!course) {
    return (
      <View style={styles.container}>
        <Text style={{ color: "#fff" }}>코스를 찾을 수 없어요.</Text>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Text style={{ color: "#000", fontWeight: "900" }}>뒤로가기</Text>
        </Pressable>
      </View>
    );
  }

  const center = course.path[0];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </Pressable>

        <Text style={styles.headerTitle}>코스 상세</Text>

        <Pressable
          onPress={async () => {
            const next = await toggleFavorite(course.id);
            setFav(next.includes(course.id));
          }}
          style={styles.iconBtn}
        >
          <Ionicons name={fav ? "heart" : "heart-outline"} size={22} color={fav ? "#ff4d6d" : "#fff"} />
        </Pressable>
      </View>

      <Text style={styles.title}>{course.title}</Text>
      <Text style={styles.sub}>
        {course.subtitle} · {course.distanceKm.toFixed(1)}km · {difficultyLabel(course.difficulty)}
      </Text>

      <View style={styles.mapWrap}>
        <MapView
          style={{ flex: 1 }}
          initialRegion={{
            latitude: center.latitude,
            longitude: center.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
        >
          <Polyline coordinates={course.path} strokeWidth={4} />
          <Marker coordinate={course.path[0]} title="START" />
        </MapView>
      </View>

      <Pressable
        style={styles.startBtn}
        onPress={() => {
          // 러닝 화면에서 courseId를 받아서 "추천 코스로 러닝" 처리를 할 수 있게 연결만 해둠
          router.push({ pathname: "/(tabs)/running", params: { courseId: course.id } });
          Alert.alert("코스 선택됨", "러닝 화면으로 이동했어요!");
        }}
      >
        <Ionicons name="walk" size={18} color="#000" />
        <Text style={styles.startBtnText}>이 코스로 러닝 시작</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", paddingHorizontal: 16, paddingTop: 16 },

  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  headerTitle: { color: "#fff", fontSize: 16, fontWeight: "900" },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#111",
    justifyContent: "center",
    alignItems: "center",
  },

  title: { color: "#fff", fontSize: 22, fontWeight: "900", marginTop: 6 },
  sub: { color: "#aaa", marginTop: 6, fontWeight: "700" },

  mapWrap: {
    marginTop: 14,
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },

  startBtn: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#00ff88",
    paddingVertical: 16,
    borderRadius: 14,
    marginTop: 14,
    marginBottom: 18,
  },
  startBtnText: { color: "#000", fontSize: 16, fontWeight: "900" },

  backBtn: {
    marginTop: 16,
    backgroundColor: "#00ff88",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignSelf: "flex-start",
  },
});
