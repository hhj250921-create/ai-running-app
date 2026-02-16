import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

export default function BattleJoinScreen() {
  const [code, setCode] = useState("");

  const onJoin = () => {
    const trimmed = code.trim();
    if (!trimmed) {
      Alert.alert("코드 필요", "대결 코드를 입력해줘!");
      return;
    }

    router.push({
      pathname: "/(tabs)/battle-run",
      params: { battleId: trimmed, role: "guest" },
    });
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>대결 참가</Text>
      <Text style={styles.sub}>친구가 준 코드를 입력하면 참가돼요.</Text>

      <TextInput
        value={code}
        onChangeText={setCode}
        placeholder="대결 코드 입력"
        placeholderTextColor="#666"
        autoCapitalize="characters"
        style={styles.input}
      />

      <TouchableOpacity style={styles.primaryBtn} onPress={onJoin}>
        <Text style={styles.primaryText}>참가하기</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backText}>뒤로</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 20, justifyContent: "center" },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", marginBottom: 6 },
  sub: { color: "#888", marginBottom: 18 },
  input: {
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "#222",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    color: "#fff",
    fontWeight: "800",
    letterSpacing: 2,
  },
  primaryBtn: { backgroundColor: "#00ff88", marginTop: 14, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  primaryText: { color: "#000", fontWeight: "900", fontSize: 16 },
  backBtn: { marginTop: 10, alignItems: "center", paddingVertical: 10 },
  backText: { color: "#aaa", fontWeight: "800" },
});
