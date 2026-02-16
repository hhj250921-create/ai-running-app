import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { router } from "expo-router";
import { TouchableOpacity } from "react-native";

export default function AllCourses() {
  return (
    <ScrollView style={styles.scroll}>
      <View style={styles.container}>
        <Text style={styles.title}>전체 코스</Text>

        <TouchableOpacity style={styles.listItem} onPress={() => router.push("/explore/course1")}>
          <Text style={styles.itemText}>🌉 한강 야경 코스</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.listItem} onPress={() => router.push("/explore/course2")}>
          <Text style={styles.itemText}>⛰️ 남산 러닝 루트</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.listItem} onPress={() => router.push("/explore/course3")}>
          <Text style={styles.itemText}>🌲 공원 힐링 트랙</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={() => router.back()}>
          <Text style={styles.buttonText}>뒤로 가기</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { backgroundColor: "#000" },
  container: { padding: 20 },
  title: { color: "#00ff88", fontSize: 30, fontWeight: "800", marginBottom: 20 },
  listItem: { backgroundColor: "#111", padding: 16, borderRadius: 12, marginBottom: 14 },
  itemText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  button: { backgroundColor: "#00ff88", padding: 14, borderRadius: 30, marginTop: 30, alignItems: "center" },
  buttonText: { color: "#000", fontSize: 16, fontWeight: "800" },
});
