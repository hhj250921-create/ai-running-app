// app/(tabs)/explore/_layout.tsx
import { Stack } from "expo-router";
import React from "react";

export default function ExploreStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />

      {/* 너 폴더에 있는 것들 */}
      <Stack.Screen name="[id]" />
      <Stack.Screen name="allCourses" />
      <Stack.Screen name="course1" />
      <Stack.Screen name="course2" />
      <Stack.Screen name="course3" />
      <Stack.Screen name="course4" />
      <Stack.Screen name="myMap" />
    </Stack>
  );
}
