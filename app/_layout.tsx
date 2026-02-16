// app/_layout.tsx
import { Stack } from "expo-router";
import React, { useEffect } from "react";
import { initAds } from "../utils/ads";
import { initPurchases, refreshPro } from "../utils/purchases";

export default function RootLayout() {
  useEffect(() => {
    (async () => {
      await initPurchases();
      await refreshPro(); // 캐시 갱신
      await initAds();    // Pro면 내부에서 자동 스킵
    })();
  }, []);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
