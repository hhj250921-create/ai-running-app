// app/(tabs)/battle/_layout.tsx
import React from "react";
import { Stack } from "expo-router";

export default function BattleLayout() {
  return (
    <Stack
      initialRouteName="index"
      screenOptions={{
        headerShown: false,
        animation: "fade",
      }}
    >
      {/* index.tsx가 기본 */}
      <Stack.Screen name="index" />

      {/* 서브 플로우 */}
      <Stack.Screen name="scan" />
      <Stack.Screen name="create" />
      <Stack.Screen name="accept" />
      <Stack.Screen name="run" />
      <Stack.Screen name="result" />
      <Stack.Screen name="join" />
      <Stack.Screen name="share" />
    </Stack>
  );
}
