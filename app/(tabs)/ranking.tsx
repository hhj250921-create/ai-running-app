// app/(tabs)/ranking.tsx
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { getRuns, RunRecord } from "../../storage/runStorage";

type Tab = "weekly" | "allTime";

type RankRow = {
  id: string;
  name: string;
  distanceKm: number;
  runs: number;
  timeSec: number;
  isMe?: boolean;
};

function pad2(n: number) {
  return n.toString().padStart(2, "0");
}

function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${pad2(m)}:${pad2(r)}`;
  return `${m}:${pad2(r)}`;
}

// ISO week range (월~일)
function getISOWeekRange(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun
  const diffToMon = (day + 6) % 7; // 월요일 기준
  const monday = new Date(d);
  monday.setDate(d.getDate() - diffToMon);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const label = `${monday.getFullYear()}.${pad2(monday.getMonth() + 1)}.${pad2(
    monday.getDate()
  )} ~ ${sunday.getFullYear()}.${pad2(sunday.getMonth() + 1)}.${pad2(sunday.getDate())}`;

  return { monday, sunday, label };
}

export default function RankingScreen() {
  const [tab, setTab] = useState<Tab>("weekly");
  const [runs, setRuns] = useState<RunRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getRuns();
      setRuns(Array.isArray(r) ? r : []);
    } catch (e) {
      console.log("ranking load error:", e);
      Alert.alert("오류", "러닝 기록을 불러오지 못했어요.");
      setRuns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const safeRuns = useMemo(() => (Array.isArray(runs) ? runs : []), [runs]);
  const week = useMemo(() => getISOWeekRange(new Date()), []);

  const myWeeklyStats = useMemo(() => {
    const filtered = safeRuns.filter((r) => {
      const dt = new Date(r.date).getTime();
      return dt >= week.monday.getTime() && dt <= week.sunday.getTime();
    });

    const distanceKm = filtered.reduce((sum, r) => sum + (Number(r.distance) || 0), 0);
    const timeSec = filtered.reduce((sum, r) => sum + (Number(r.time) || 0), 0);
    const runsCount = filtered.length;

    return { distanceKm, timeSec, runsCount };
  }, [safeRuns, week.monday, week.sunday]);

  const myAllStats = useMemo(() => {
    const distanceKm = safeRuns.reduce((sum, r) => sum + (Number(r.distance) || 0), 0);
    const timeSec = safeRuns.reduce((sum, r) => sum + (Number(r.time) || 0), 0);
    const runsCount = safeRuns.length;
    return { distanceKm, timeSec, runsCount };
  }, [safeRuns]);

  const headerStats = useMemo(() => {
    const s = tab === "weekly" ? myWeeklyStats : myAllStats;
    return {
      distance: s.distanceKm,
      runs: s.runsCount,
      time: s.timeSec,
    };
  }, [tab, myWeeklyStats, myAllStats]);

  // ✅ 배포용 A안: 더미 랭킹 삭제 → "내 기록만" 또는 "준비중" 보여줌
  const myRow: RankRow | null = useMemo(() => {
    const s = tab === "weekly" ? myWeeklyStats : myAllStats;
    if (s.distanceKm <= 0) return null;

    return {
      id: "me",
      name: "나",
      distanceKm: Number(s.distanceKm.toFixed(2)),
      runs: s.runsCount,
      timeSec: s.timeSec,
      isMe: true,
    };
  }, [tab, myWeeklyStats, myAllStats]);

  const listData = useMemo(() => {
    // 내 기록이 있으면 1줄만 보여주기
    return myRow ? [myRow] : [];
  }, [myRow]);

  const renderItem = ({ item }: { item: RankRow }) => {
    return (
      <View style={[styles.row, styles.rowMe]}>
        <View style={styles.rankBox}>
          <Text style={[styles.rank, styles.rankMe]}>내 기록</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[styles.name, styles.nameMe]}>{item.name}</Text>
          <Text style={styles.subText}>
            러닝 {item.runs}회 · {formatTime(item.timeSec)}
          </Text>
        </View>

        <View style={{ alignItems: "flex-end" }}>
          <Text style={[styles.km, styles.kmMe]}>{item.distanceKm.toFixed(2)} km</Text>
          <Text style={styles.subText}>누적거리</Text>
        </View>
      </View>
    );
  };

  const goBattle = () => router.replace("/(tabs)/battle");
  const goRunning = () => router.replace("/(tabs)/running");

  return (
    <View style={styles.container}>
      <Text style={styles.title}>랭킹</Text>

      <View style={styles.tabs}>
        <TouchableOpacity style={[styles.tab, tab === "weekly" && styles.tabActive]} onPress={() => setTab("weekly")}>
          <Text style={[styles.tabText, tab === "weekly" && styles.tabTextActive]}>주간</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.tab, tab === "allTime" && styles.tabActive]} onPress={() => setTab("allTime")}>
          <Text style={[styles.tabText, tab === "allTime" && styles.tabTextActive]}>전체</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.summaryTitle}>{tab === "weekly" ? "이번 주 내 기록" : "전체 내 기록"}</Text>
          {tab === "weekly" && <Text style={styles.summarySub}>{week.label}</Text>}
        </View>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>거리</Text>
            <Text style={styles.summaryValue}>{headerStats.distance.toFixed(2)} km</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>횟수</Text>
            <Text style={styles.summaryValue}>{headerStats.runs}회</Text>
          </View>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>시간</Text>
            <Text style={styles.summaryValue}>{formatTime(headerStats.time)}</Text>
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <Text style={{ color: "#fff" }}>불러오는 중...</Text>
        </View>
      ) : myRow ? (
        <>
          <View style={styles.tipCard}>
            <Ionicons name="checkmark-circle" size={18} color="#00ff88" />
            <Text style={styles.tipText}>
              배포용 버전이라 “가짜 랭킹”은 제거했어. 지금은 내 기록만 보여줘!
            </Text>
          </View>

          <FlatList
            data={listData}
            keyExtractor={(x) => x.id}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: 28 }}
          />
        </>
      ) : (
        <>
          <View style={styles.tipCard}>
            <Ionicons name="information-circle" size={18} color="#00ff88" />
            <Text style={styles.tipText}>
              아직 러닝 기록이 없어서 랭킹을 표시할 수 없어. 러닝 1번만 하면 “내 기록”이 여기에 보여!
            </Text>
          </View>

          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>랭킹은 준비중</Text>
            <Text style={styles.emptyDesc}>
              서버/친구 기능을 붙이면 진짜 유저 랭킹이 생겨요.{`\n`}
              지금은 배포용으로 깔끔하게 “더미 데이터”를 제거했어요.
            </Text>

            <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
              <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={goRunning}>
                <Ionicons name="walk" size={16} color="#000" />
                <Text style={[styles.btnText, { color: "#000" }]}>러닝 하러가기</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.btnGhost, { flex: 1 }]} onPress={goBattle}>
                <Ionicons name="flash" size={16} color="#00ff88" />
                <Text style={styles.btnGhostText}>대결 하러가기</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", paddingHorizontal: 16, paddingTop: 18 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },

  title: { color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 10 },

  tabs: { flexDirection: "row", gap: 10, marginBottom: 12 },
  tab: {
    flex: 1,
    backgroundColor: "#111",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#111",
  },
  tabActive: { borderColor: "rgba(0,255,136,0.35)" },
  tabText: { color: "#aaa", fontWeight: "900" },
  tabTextActive: { color: "#00ff88" },

  summaryCard: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    marginBottom: 12,
  },
  summaryTitle: { color: "#fff", fontWeight: "900", fontSize: 15 },
  summarySub: { color: "#777", marginTop: 4 },

  summaryGrid: { flexDirection: "row", gap: 10, marginTop: 12 },
  summaryItem: {
    flex: 1,
    backgroundColor: "#111",
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  summaryLabel: { color: "#888", fontWeight: "800", fontSize: 12 },
  summaryValue: { color: "#fff", fontWeight: "900", marginTop: 6 },

  tipCard: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    backgroundColor: "rgba(0,255,136,0.10)",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.18)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    marginBottom: 12,
  },
  tipText: { color: "#c8ffe8", fontWeight: "800", flex: 1 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  rowMe: { borderColor: "rgba(0,255,136,0.55)" },

  rankBox: { width: 60, alignItems: "flex-start" },
  rank: { color: "#aaa", fontWeight: "900" },
  rankMe: { color: "#00ff88" },

  name: { color: "#fff", fontWeight: "900" },
  nameMe: { color: "#00ff88" },

  km: { color: "#fff", fontWeight: "900" },
  kmMe: { color: "#00ff88" },

  subText: { color: "#777", marginTop: 4, fontWeight: "700", fontSize: 12 },

  emptyCard: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  emptyTitle: { color: "#fff", fontWeight: "900", fontSize: 16 },
  emptyDesc: { color: "#777", fontWeight: "800", marginTop: 8, lineHeight: 18 },

  btn: {
    backgroundColor: "#00ff88",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  btnText: { fontWeight: "900" },

  btnGhost: {
    backgroundColor: "#111",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.25)",
  },
  btnGhostText: { color: "#00ff88", fontWeight: "900" },
});
