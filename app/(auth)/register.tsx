// app/(auth)/register.tsx
import { router } from "expo-router";
import React, { useState } from "react";
import { Alert, Text, TextInput, TouchableOpacity, View } from "react-native";
import { API_BASE } from "../../utils/auth";

export default function RegisterScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleRegister = async () => {
    if (!email || !password) {
      Alert.alert("가입 실패", "이메일과 비밀번호를 입력해주세요.");
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const json = await res.json().catch(() => ({} as any));

      if (!res.ok) {
        Alert.alert("가입 실패", json?.message || "서버 오류");
        return;
      }

      Alert.alert("가입 성공", "로그인 화면으로 이동합니다.");
      router.replace("/(auth)/login");
    } catch (e) {
      console.log(e);
      Alert.alert("네트워크 오류", "서버에 연결할 수 없습니다.");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000", padding: 24, justifyContent: "center" }}>
      <Text style={{ color: "#fff", fontSize: 24, fontWeight: "bold", marginBottom: 24, textAlign: "center" }}>
        회원가입
      </Text>

      <TextInput
        placeholder="이메일"
        placeholderTextColor="#777"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        style={{ backgroundColor: "#111", color: "#fff", padding: 14, borderRadius: 10, marginBottom: 12 }}
      />

      <TextInput
        placeholder="비밀번호"
        placeholderTextColor="#777"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={{ backgroundColor: "#111", color: "#fff", padding: 14, borderRadius: 10, marginBottom: 20 }}
      />

      <TouchableOpacity
        onPress={handleRegister}
        style={{ backgroundColor: "#2f80ff", padding: 16, borderRadius: 12, alignItems: "center" }}
      >
        <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>가입하기</Text>
      </TouchableOpacity>
    </View>
  );
}
