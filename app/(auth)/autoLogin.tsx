import { router } from "expo-router";
import React, { useEffect } from "react";
import { Text, View } from "react-native";
import AuthStorage from "../../storage/authStorage";

export default function AutoLogin() {
  useEffect(() => {
    (async () => {
      const auth = await AuthStorage.getAuth();
      if (auth?.token) router.replace("/(tabs)");
      else router.replace("/(auth)/login");
    })();
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#fff" }}>로딩 중...</Text>
    </View>
  );
}
