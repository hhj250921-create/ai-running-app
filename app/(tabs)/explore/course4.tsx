import { router } from "expo-router";
import React from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function Course4() {
  return (
    <View style={styles.container}>
      <Image source={{ uri: "course4-img" }} style={styles.image} />
      <Text style={styles.title}>🔥 플레임 챌린지</Text>
      <Text style={styles.desc}>거리 3.0km · 난이도 어려움</Text>

      <TouchableOpacity style={styles.button} onPress={() => router.back()}>
        <Text style={styles.buttonText}>뒤로 가기</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center", padding: 20 },
  image: { width: "100%", height: 200, borderRadius: 16, marginBottom: 20 },
  title: { color: "#00ff88", fontSize: 26, fontWeight: "800", marginBottom: 10 },
  desc: { color: "#ccc", fontSize: 15, fontWeight: "600", textAlign: "center", marginBottom: 30 },
  button: { backgroundColor: "#00ff88", paddingVertical: 12, paddingHorizontal: 40, borderRadius: 30 },
  buttonText: { color: "#000", fontSize: 16, fontWeight: "800" },
});
