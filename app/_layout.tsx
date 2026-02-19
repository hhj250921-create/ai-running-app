// app/_layout.tsx
import { Stack } from "expo-router";
import React, { useEffect, useRef } from "react";
import { initAds } from "../utils/ads";
import { initPurchases, refreshPro } from "../utils/purchases";

export default function RootLayout() {
  const didRun = useRef(false);

  useEffect(() => {
    if (didRun.current) return;
    didRun.current = true;

    (async () => {
      await initPurchases();
      await refreshPro();
      await initAds();
    })();
  }, []);

  // ✅ 라우트는 expo-router가 폴더 구조로 자동 처리
  return <Stack screenOptions={{ headerShown: false }} />;
}
