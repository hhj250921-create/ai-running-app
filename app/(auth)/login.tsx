// app/(auth)/login.tsx
import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import AuthStorage from "../../storage/authStorage";
import { API_BASE } from "../../utils/auth";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("입력 오류", "이메일과 비밀번호를 입력해주세요!");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json().catch(() => ({} as any));

      if (!res.ok || !json?.token) {
        Alert.alert("로그인 실패", json?.message || "서버 오류");
        return;
      }

      const userData = {
        email: json.user?.email ?? email,
        nickname: json.user?.nickname ?? "유저",
        token: json.token,
      };

      await AuthStorage.saveAuth(userData);

      Alert.alert("로그인 성공", "환영합니다!");
      // ✅ 여기! "(tabs)" 자체로 보내면 Unmatched Route 뜰 수 있음
      router.replace("/(tabs)/running");
    } catch (e) {
      console.error(e);
      Alert.alert("네트워크 오류", "서버 연결 실패");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>로그인</Text>

      <TextInput
        placeholder="이메일"
        placeholderTextColor="#666"
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
      />
      <TextInput
        placeholder="비밀번호"
        placeholderTextColor="#666"
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>로그인</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/(auth)/register")} style={{ marginTop: 14 }}>
        <Text style={{ color: "#00ff88", textAlign: "center", fontSize: 15 }}>
          계정이 없어요 → 회원가입
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 20, justifyContent: "center" },
  title: { color: "#fff", fontSize: 28, fontWeight: "bold", textAlign: "center", marginBottom: 24 },
  input: {
    backgroundColor: "#111",
    color: "#fff",
    padding: 14,
    borderRadius: 10,
    marginBottom: 16,
    fontSize: 16,
  },
  button: { backgroundColor: "#00ff88", padding: 16, borderRadius: 10 },
  buttonText: { color: "#000", fontSize: 18, fontWeight: "bold", textAlign: "center" },
});
