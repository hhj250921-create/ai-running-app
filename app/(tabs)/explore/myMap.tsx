import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import * as Location from "expo-location";
import { router } from "expo-router";
import { TouchableOpacity } from "react-native";

export default function MyMap() {
  const [location, setLocation] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLocation("권한 없음");
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setLocation(`위도: ${loc.coords.latitude.toFixed(3)}, 경도: ${loc.coords.longitude.toFixed(3)}`);
    })();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📍 내 주변 탐색</Text>
      <Text style={styles.text}>{location ?? "위치 불러오는 중..."}</Text>

      <TouchableOpacity style={styles.button} onPress={() => router.back()}>
        <Text style={styles.buttonText}>뒤로 가기</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", justifyContent: "center", alignItems: "center", padding: 20 },
  title: { color: "#00ff88", fontSize: 26, fontWeight: "800", marginBottom: 12 },
  text: { color: "#ccc", fontSize: 15, fontWeight: "600", textAlign: "center", marginBottom: 30 },
  button: { backgroundColor: "#00ff88", paddingVertical: 12, paddingHorizontal: 40, borderRadius: 30 },
  buttonText: { color: "#000", fontSize: 16, fontWeight: "800" },
});
