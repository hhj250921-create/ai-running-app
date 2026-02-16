// app/(tabs)/_layout.tsx
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { useAccentColor } from "../../hooks/useAccentColor";

export default function TabLayout() {
  const { accent } = useAccentColor();

  return (
    <Tabs
      initialRouteName="index"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: "#666",
        tabBarShowLabel: true,
        tabBarStyle: {
          backgroundColor: "#000",
          borderTopColor: "rgba(255,255,255,0.08)",
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "800",
        },
      }}
    >
      {/* ✅ 메인 탭 5개 */}
      <Tabs.Screen
        name="index"
        options={{
          title: "홈",
          tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color} size={size} />,
        }}
      />

      <Tabs.Screen
        name="running"
        options={{
          title: "러닝",
          tabBarIcon: ({ color, size }) => <Ionicons name="walk" color={color} size={size} />,
        }}
      />

      <Tabs.Screen
        name="missions"
        options={{
          title: "미션",
          tabBarIcon: ({ color, size }) => <Ionicons name="checkbox" color={color} size={size} />,
        }}
      />

      {/* ✅ battle/index 를 탭으로 직접 등록 */}
      <Tabs.Screen
        name="battle/index"
        options={{
          title: "대결",
          tabBarIcon: ({ color, size }) => <Ionicons name="flash" color={color} size={size} />,
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "프로필",
          tabBarIcon: ({ color, size }) => <Ionicons name="person" color={color} size={size} />,
        }}
      />

      {/* ✅ 상점은 탭에서 숨김: "shop"만 숨기면 shop/index.tsx가 같이 숨겨짐 */}
      <Tabs.Screen name="shop" options={{ href: null }} />

      {/* 숨길 것들 */}
      <Tabs.Screen name="ranking" options={{ href: null }} />
      <Tabs.Screen name="history" options={{ href: null }} />

      <Tabs.Screen name="battle" options={{ href: null }} />
      <Tabs.Screen name="battle/create" options={{ href: null }} />
      <Tabs.Screen name="battle/scan" options={{ href: null }} />
      <Tabs.Screen name="battle/accept" options={{ href: null }} />
      <Tabs.Screen name="battle/run" options={{ href: null }} />
      <Tabs.Screen name="battle/join" options={{ href: null }} />
      <Tabs.Screen name="battle/share" options={{ href: null }} />
      <Tabs.Screen name="battle/result" options={{ href: null }} />

      <Tabs.Screen name="course-detail" options={{ href: null }} />
      <Tabs.Screen name="history-detail" options={{ href: null }} />
      <Tabs.Screen name="run-summary" options={{ href: null }} />
      <Tabs.Screen name="stats" options={{ href: null }} />

      <Tabs.Screen name="explore" options={{ href: null }} />
      <Tabs.Screen name="explore/index" options={{ href: null }} />
      <Tabs.Screen name="explore/[id]" options={{ href: null }} />
      <Tabs.Screen name="explore/allCourses" options={{ href: null }} />
      <Tabs.Screen name="explore/course1" options={{ href: null }} />
      <Tabs.Screen name="explore/course2" options={{ href: null }} />
      <Tabs.Screen name="explore/course3" options={{ href: null }} />
      <Tabs.Screen name="explore/course4" options={{ href: null }} />
      <Tabs.Screen name="explore/myMap" options={{ href: null }} />

      <Tabs.Screen name="courses" options={{ href: null }} />
      <Tabs.Screen name="courses/index" options={{ href: null }} />
    </Tabs>
  );
}
