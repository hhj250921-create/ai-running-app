// app/(tabs)/index.tsx
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useAccentColor } from "../../hooks/useAccentColor";
import { getAuth } from "../../storage/authStorage";
import { getBadgeMeta, getProgress } from "../../storage/progressStorage";
import { getRuns } from "../../storage/runStorage";

const BATTLE_STORAGE_KEY = "BATTLE_ACTIVE_V1";

type BattleActive = {
  type: "battle_invite";
  battleId: string;
  mode: "distance" | "time";
  target?: { distanceKm: number | null; timeSec: number | null };
  host?: {
    userId?: string | null;
    nickname?: string | null;
    badgeId?: string | null;
    distanceKm: number;
    timeSec: number;
    pace: string;
  } | null;
  role?: "join" | "host";
  acceptedAt?: string;
  createdAt?: string;
};

function fmtTime(sec: number) {
  const mm = Math.floor(sec / 60);
  const ss = String(sec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function HomeScreen() {
  const { accent } = useAccentColor();

  const [nickname, setNickname] = useState("나");
  const [badgeTitle, setBadgeTitle] = useState<string>("");
  const [battle, setBattle] = useState<BattleActive | null>(null);
  const [latestRun, setLatestRun] = useState<{ distance: number; time: number; pace: string; date: string } | null>(
    null
  );
  const [coins, setCoins] = useState<number>(0);

  const load = useCallback(async () => {
    try {
      const auth = await getAuth();
      if (auth?.nickname) setNickname(auth.nickname);

      const p = await getProgress();
      setCoins(Number((p as any).coins ?? 0));

      if (p.equippedBadgeId) {
        const meta = getBadgeMeta(p.equippedBadgeId as any);
        setBadgeTitle(meta?.title ?? "");
      } else {
        setBadgeTitle("");
      }

      // active battle
      const raw = await AsyncStorage.getItem(BATTLE_STORAGE_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as BattleActive;
          if (parsed?.battleId && parsed?.type === "battle_invite") setBattle(parsed);
          else setBattle(null);
        } catch {
          setBattle(null);
        }
      } else {
        setBattle(null);
      }

      // latest run
      const runs = await getRuns();
      const r0 = runs?.[0];
      if (r0) {
        setLatestRun({
          distance: Number(r0.distance ?? 0),
          time: Number(r0.time ?? 0),
          pace: String(r0.pace ?? "0.00"),
          date: String(r0.date ?? new Date().toISOString()),
        });
      } else {
        setLatestRun(null);
      }
    } catch (e) {
      console.log("home load error:", e);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // ✅ 탭 왔다갔다 할 때도 갱신
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const meLabel = useMemo(() => (badgeTitle ? `${nickname} · ${badgeTitle}` : nickname), [nickname, badgeTitle]);

  const battleLabel = useMemo(() => {
    if (!battle) return "진행중인 대결 없음";
    const opp = battle?.host?.nickname ?? "상대";
    const mode = battle.mode === "distance" ? "같은 거리" : "같은 시간";
    const target =
      battle.mode === "distance"
        ? battle?.target?.distanceKm
          ? `${Number(battle.target.distanceKm).toFixed(2)}km`
          : "-"
        : battle?.target?.timeSec
        ? fmtTime(Number(battle.target.timeSec))
        : "-";
    return `상대: ${opp} · ${mode} · 목표 ${target}`;
  }, [battle]);

  const goBattleScan = () => router.push("/(tabs)/battle/scan");
  const goBattleCreate = () => router.push("/(tabs)/battle/create");
  const goBattleTab = () => router.push("/(tabs)/battle");
  const goRun = () => router.push("/(tabs)/running");
  const goShop = () => router.push("/(tabs)/shop"); // ✅ shop/index.tsx로 매핑

  const clearBattle = useCallback(() => {
    Alert.alert("대결 지우기", "진행중인 대결 상태를 지울까?", [
      { text: "취소", style: "cancel" },
      {
        text: "지우기",
        style: "destructive",
        onPress: async () => {
          await AsyncStorage.removeItem(BATTLE_STORAGE_KEY);
          setBattle(null);
        },
      },
    ]);
  }, []);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#000" }} contentContainerStyle={{ padding: 18, paddingTop: 22 }}>
      {/* 헤더 */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>홈</Text>
          <Text style={styles.sub}>오늘도 한 판 붙어볼까? 🔥</Text>
        </View>

        {/* ✅ 코인 pill (누르면 상점) */}
        <TouchableOpacity
          style={[styles.coinPill, { borderColor: `${accent}55`, backgroundColor: `${accent}1A` }]}
          onPress={goShop}
          activeOpacity={0.9}
        >
          <Ionicons name="cash" size={14} color={accent} />
          <Text style={[styles.coinText, { color: accent }]}>{coins}</Text>
          <Ionicons name="chevron-forward" size={14} color={accent} />
        </TouchableOpacity>

        <View style={[styles.mePill, { borderColor: `${accent}55`, backgroundColor: `${accent}1A` }]}>
          <Ionicons name="person" size={14} color={accent} />
          <Text style={styles.mePillText} numberOfLines={1}>
            {meLabel}
          </Text>
        </View>
      </View>

      {/* 메인 CTA */}
      <View style={styles.grid}>
        <TouchableOpacity
          style={[styles.bigBtn, { backgroundColor: accent, borderColor: `${accent}55` }]}
          onPress={goBattleScan}
          activeOpacity={0.9}
        >
          <Ionicons name="qr-code" size={20} color="#000" />
          <Text style={[styles.bigBtnText, { color: "#000" }]}>QR 스캔 (참가)</Text>
          <Text style={[styles.bigBtnSub, { color: "rgba(0,0,0,0.55)" }]}>상대 QR을 스캔해서 대결 시작</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bigBtn} onPress={goBattleCreate} activeOpacity={0.9}>
          <Ionicons name="add-circle" size={20} color={accent} />
          <Text style={styles.bigBtnText}>QR 만들기 (호스트)</Text>
          <Text style={styles.bigBtnSub}>내 최신 기록으로 초대 QR 생성</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bigBtn} onPress={goRun} activeOpacity={0.9}>
          <Ionicons name="walk" size={20} color="#fff" />
          <Text style={styles.bigBtnText}>러닝 시작</Text>
          <Text style={styles.bigBtnSub}>대결 중이면 러닝에서 자동 진행</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.bigBtn} onPress={goBattleTab} activeOpacity={0.9}>
          <Ionicons name="flash" size={20} color="#fff" />
          <Text style={styles.bigBtnText}>대결 탭 열기</Text>
          <Text style={styles.bigBtnSub}>대결 메뉴/상태 확인</Text>
        </TouchableOpacity>
      </View>

      {/* 상점 카드 */}
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.cardTitle}>🛒 상점</Text>
          <View style={[styles.smallPill, { borderColor: `${accent}55`, backgroundColor: `${accent}1A` }]}>
            <Ionicons name="cash" size={14} color={accent} />
            <Text style={[styles.smallPillText, { color: accent }]}>{coins}</Text>
          </View>
        </View>

        <Text style={styles.cardDesc}>코인으로 성장 부스터/스킨/아이템을 살 수 있어! (광고 완료 보상도 여기로)</Text>

        <TouchableOpacity
          style={[styles.btn, { backgroundColor: accent, borderColor: `${accent}55` }]}
          onPress={goShop}
          activeOpacity={0.9}
        >
          <Text style={[styles.btnText, { color: "#000" }]}>상점 열기</Text>
        </TouchableOpacity>
      </View>

      {/* 진행중 대결 */}
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.cardTitle}>🔥 진행중 대결</Text>
          {battle ? (
            <TouchableOpacity onPress={clearBattle} style={styles.smallGhost}>
              <Ionicons name="trash" size={14} color="#aaa" />
              <Text style={styles.smallGhostText}>지우기</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <Text style={styles.cardDesc}>{battleLabel}</Text>

        {battle ? (
          <TouchableOpacity
            style={[styles.btn, { backgroundColor: accent, borderColor: `${accent}55` }]}
            onPress={goRun}
            activeOpacity={0.9}
          >
            <Text style={[styles.btnText, { color: "#000" }]}>대결 러닝 계속하기</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
            <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={goBattleScan} activeOpacity={0.9}>
              <Text style={styles.btnText}>스캔</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={goBattleCreate} activeOpacity={0.9}>
              <Text style={styles.btnText}>만들기</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* 최근 러닝 */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>🏃 최근 러닝</Text>
        {latestRun ? (
          <Text style={styles.cardDesc}>
            {latestRun.distance.toFixed(2)}km · {fmtTime(latestRun.time)} · {latestRun.pace} min/km
          </Text>
        ) : (
          <Text style={styles.cardDesc}>아직 저장된 러닝 기록이 없어. 러닝 1번만 하면 호스트 QR도 만들 수 있어!</Text>
        )}

        <TouchableOpacity style={[styles.btn, { marginTop: 12 }]} onPress={goRun} activeOpacity={0.9}>
          <Text style={styles.btnText}>러닝 화면으로</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900" },
  sub: { color: "#777", fontWeight: "800", marginTop: 6 },

  mePill: {
    maxWidth: "42%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  mePillText: { color: "#c8ffe8", fontWeight: "900" },

  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  coinText: { fontWeight: "900" },

  grid: { marginTop: 16, gap: 12 },

  bigBtn: {
    backgroundColor: "#111",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  bigBtnText: { marginTop: 10, color: "#fff", fontWeight: "900", fontSize: 16 },
  bigBtnSub: { marginTop: 6, color: "#777", fontWeight: "800" },

  card: {
    marginTop: 14,
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  cardTitle: { color: "#fff", fontWeight: "900", fontSize: 16 },
  cardDesc: { marginTop: 10, color: "#9a9a9a", fontWeight: "800", lineHeight: 18 },

  smallGhost: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#111",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  smallGhostText: { color: "#aaa", fontWeight: "900", fontSize: 12 },

  smallPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
  },
  smallPillText: { fontWeight: "900", fontSize: 12 },

  btn: {
    marginTop: 12,
    backgroundColor: "#111",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  btnText: { color: "#fff", fontWeight: "900" },
});
