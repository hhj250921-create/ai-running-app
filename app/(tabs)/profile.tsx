// app/(tabs)/profile.tsx
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import { getRingStyle } from "../../constants/theme";
import { useAccentColor } from "../../hooks/useAccentColor";

import { clearAuth, getAuth, saveAuth } from "../../storage/authStorage";
import {
  BADGES,
  BadgeId,
  getBadgeMeta,
  getLevelProgress,
  getProgress,
  setEquippedBadge,
} from "../../storage/progressStorage";

import { getShopState } from "../../storage/shopStorage";

import { getIsPro } from "../../storage/subscriptionStorage";
import { getProducts, initPurchases, purchase, restore, syncProStatus } from "../../utils/purchases";

type BadgeRow = {
  id: BadgeId;
  title: string;
  subtitle: string;
  hidden: boolean;
  unlocked: boolean;
  equipped: boolean;
};

export default function ProfileScreen() {
  const { accent } = useAccentColor();

  const [loading, setLoading] = useState(true);

  // account
  const [email, setEmail] = useState<string>("");
  const [nicknameInput, setNicknameInput] = useState<string>("");
  const [nicknameShown, setNicknameShown] = useState<string>("");

  // progress
  const [totalXP, setTotalXP] = useState(0);
  const [level, setLevel] = useState(1);
  const [streakDays, setStreakDays] = useState(0);
  const [equippedBadgeId, setEquippedBadgeId] = useState<BadgeId | null>(null);
  const [unlockedBadges, setUnlockedBadges] = useState<BadgeId[]>([]);
  const [coins, setCoins] = useState<number>(0);

  // shop cosmetic
  const [equippedRing, setEquippedRing] = useState<"NONE" | "BRONZE" | "NEON">("NONE");

  // ui
  const [showHidden, setShowHidden] = useState(false);

  // ✅ 구독(광고 제거)
  const [isPro, setIsProState] = useState(false);
  const [purchaseReady, setPurchaseReady] = useState(false);
  const [monthlyPrice, setMonthlyPrice] = useState<string>("");
  const [lifetimePrice, setLifetimePrice] = useState<string>("");
  const [monthlyPkg, setMonthlyPkg] = useState<any>(null);
  const [lifetimePkg, setLifetimePkg] = useState<any>(null);

  // ✅ 2배 XP 이벤트(남은 시간 표시)
  const [boostLeftMs, setBoostLeftMs] = useState<number>(0);

  const loadBoostLeft = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem("xp_boost_until");
      if (!raw) {
        setBoostLeftMs(0);
        return;
      }
      const until = Number(raw);
      const left = until - Date.now();
      setBoostLeftMs(left > 0 ? left : 0);
    } catch {
      setBoostLeftMs(0);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const auth = await getAuth();
      setEmail(auth?.email ?? "");
      setNicknameInput(auth?.nickname ?? "");
      setNicknameShown(auth?.nickname ?? "");

      const p = await getProgress();
      setTotalXP(p.totalXP ?? 0);
      setLevel(p.level ?? 1);
      setStreakDays(p.streakDays ?? 0);
      setEquippedBadgeId((p.equippedBadgeId ?? null) as any);
      setUnlockedBadges((p.unlockedBadges ?? []) as any);
      setCoins(Number((p as any)?.coins ?? 0));

      // ✅ 상점(링)
      const s = await getShopState();
      setEquippedRing((s?.equippedRing ?? "NONE") as any);

      // ✅ 구독 상태/가격 로드
      const localPro = await getIsPro();
      setIsProState(localPro);

      const ok = await initPurchases();
      setPurchaseReady(ok);

      // 서버에서 pro 상태 재동기화 (실기기/dev build)
      const synced = await syncProStatus();
      setIsProState(synced);

      if (ok) {
        const products = await getProducts();
        setMonthlyPkg(products.monthly ?? null);
        setLifetimePkg(products.lifetime ?? null);

        const mp = products.monthly?.product?.priceString ?? "";
        const lp = products.lifetime?.product?.priceString ?? "";
        setMonthlyPrice(mp);
        setLifetimePrice(lp);
      }

      await loadBoostLeft();
    } finally {
      setLoading(false);
    }
  }, [loadBoostLeft]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // ✅ 1초마다 남은 시간 갱신(활성일 때만)
  useEffect(() => {
    if (boostLeftMs <= 0) return;
    const id = setInterval(() => {
      loadBoostLeft();
    }, 1000);
    return () => clearInterval(id);
  }, [boostLeftMs, loadBoostLeft]);

  const boostText = useMemo(() => {
    if (boostLeftMs <= 0) return "";
    const totalSec = Math.floor(boostLeftMs / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;

    if (h > 0) return `${h}시간 ${m}분 남음`;
    if (m > 0) return `${m}분 ${s}초 남음`;
    return `${s}초 남음`;
  }, [boostLeftMs]);

  const lp = useMemo(() => getLevelProgress(totalXP), [totalXP]);
  const nextNeed = lp.xpToNext ?? 0;
  const inLevel = lp.xpInLevel ?? 0;
  const remain = Math.max(0, nextNeed - inLevel);
  const progressPct = Math.round((lp.progress ?? 0) * 100);

  const equippedTitle = useMemo(() => {
    if (!equippedBadgeId) return "없음";
    const meta = getBadgeMeta(equippedBadgeId);
    return meta?.title ?? String(equippedBadgeId);
  }, [equippedBadgeId]);

  const badgeList: BadgeRow[] = useMemo(() => {
    const ids = Object.keys(BADGES) as BadgeId[];
    return ids.map((id) => {
      const meta = getBadgeMeta(id);
      const unlocked = unlockedBadges.includes(id);
      const equipped = equippedBadgeId === id;

      return {
        id,
        title: meta.title,
        subtitle: meta.subtitle,
        hidden: Boolean(meta.hidden),
        unlocked,
        equipped,
      };
    });
  }, [unlockedBadges, equippedBadgeId]);

  const visibleBadges = useMemo(() => {
    return badgeList.filter((b) => (showHidden ? true : !b.hidden));
  }, [badgeList, showHidden]);

  const unlockedCount = useMemo(() => badgeList.filter((b) => b.unlocked && !b.hidden).length, [badgeList]);

  const ringStyle = useMemo(() => getRingStyle(equippedRing), [equippedRing]);

  const onSaveNickname = useCallback(async () => {
    const nn = nicknameInput.trim();
    if (!nn) {
      Alert.alert("닉네임", "닉네임을 입력해줘.");
      return;
    }
    const auth = await getAuth();
    if (!auth?.token) {
      Alert.alert("로그인 필요", "로그인 후 닉네임을 저장할 수 있어.");
      return;
    }

    await saveAuth({
      token: auth.token,
      email: auth.email,
      nickname: nn,
    });

    setNicknameShown(nn);
    Alert.alert("저장 완료", "닉네임이 저장됐어!");
  }, [nicknameInput]);

  const onToggleEquip = useCallback(
    async (b: BadgeRow) => {
      if (!b.unlocked) return;

      if (b.equipped) {
        await setEquippedBadge(null);
        await load();
        return;
      }

      await setEquippedBadge(b.id);
      await load();
    },
    [load]
  );

  const onLogout = useCallback(() => {
    Alert.alert("로그아웃", "정말 로그아웃 할까?", [
      { text: "취소", style: "cancel" },
      {
        text: "로그아웃",
        style: "destructive",
        onPress: async () => {
          await clearAuth();
          router.replace("/(auth)/login");
        },
      },
    ]);
  }, []);

  // ✅ 결제
  const onBuyMonthly = useCallback(async () => {
    if (!purchaseReady || !monthlyPkg) {
      Alert.alert(
        "결제 준비 안됨",
        "1) Expo Go가 아닌 dev build인지\n2) RevenueCat API Key를 넣었는지\n3) Offerings에 월 구독 패키지가 있는지 확인해줘."
      );
      return;
    }

    try {
      setLoading(true);
      const ok = await purchase(monthlyPkg);
      setIsProState(ok);
      Alert.alert("완료", ok ? "광고 제거(구독) 적용 완료!" : "구매는 됐는데 Pro 인식이 안 돼. RevenueCat Entitlement(pro) 설정 확인!");
    } catch (e: any) {
      Alert.alert("실패", e?.message ?? "결제 실패");
    } finally {
      setLoading(false);
    }
  }, [purchaseReady, monthlyPkg]);

  const onBuyLifetime = useCallback(async () => {
    if (!purchaseReady || !lifetimePkg) {
      Alert.alert(
        "결제 준비 안됨",
        "1) Expo Go가 아닌 dev build인지\n2) RevenueCat API Key를 넣었는지\n3) Offerings에 평생 패키지가 있는지 확인해줘."
      );
      return;
    }

    try {
      setLoading(true);
      const ok = await purchase(lifetimePkg);
      setIsProState(ok);
      Alert.alert("완료", ok ? "광고 제거(평생) 적용 완료!" : "구매는 됐는데 Pro 인식이 안 돼. RevenueCat Entitlement(pro) 설정 확인!");
    } catch (e: any) {
      Alert.alert("실패", e?.message ?? "결제 실패");
    } finally {
      setLoading(false);
    }
  }, [purchaseReady, lifetimePkg]);

  const onRestore = useCallback(async () => {
    if (!purchaseReady) {
      Alert.alert("복구 불가", "Expo Go에서는 복구가 안 돼. dev build에서만 가능해.");
      return;
    }

    try {
      setLoading(true);
      const ok = await restore();
      setIsProState(ok);
      Alert.alert("복구 완료", ok ? "구매 복구 완료! (광고 제거 적용)" : "복구했지만 Pro가 아니야.");
    } catch (e: any) {
      Alert.alert("실패", e?.message ?? "복구 실패");
    } finally {
      setLoading(false);
    }
  }, [purchaseReady]);

  const goShop = () => router.push("/(tabs)/shop");

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 28 }}>
      <View style={styles.topRow}>
        <Text style={styles.pageTitle}>프로필</Text>

        {/* 코인 pill + 상점 이동 */}
        <TouchableOpacity
          style={[
            styles.coinPill,
            { borderColor: `${accent}55`, backgroundColor: `${accent}1a` },
          ]}
          onPress={goShop}
          activeOpacity={0.9}
        >
          <Ionicons name="cash" size={16} color={accent} />
          <Text style={styles.coinText}>{coins}</Text>
          <Ionicons name="chevron-forward" size={16} color="#c8ffe8" />
        </TouchableOpacity>
      </View>

      {/* ✅ 광고 제거(구독/평생) */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>광고 제거</Text>

          <View style={[styles.proPill, isPro ? styles.proOn : styles.proOff]}>
            <Ionicons name={isPro ? "checkmark-circle" : "close-circle"} size={16} color={isPro ? accent : "#777"} />
            <Text style={[styles.proPillText, { color: isPro ? accent : "#aaa" }]}>{isPro ? "PRO 활성" : "무료"}</Text>
          </View>
        </View>

        <Text style={styles.subText}>
          {isPro ? "✅ 구독/평생 이용중이라 광고가 표시되지 않아야 해." : "월 4,900원(추천) 또는 평생 구매로 광고를 제거할 수 있어."}
        </Text>

        <View style={{ flexDirection: "row", gap: 10, marginTop: 12, flexWrap: "wrap" }}>
          <TouchableOpacity
            style={[styles.buyBtn, { backgroundColor: accent }]}
            onPress={onBuyMonthly}
            disabled={loading || isPro}
          >
            <Ionicons name="repeat" size={16} color="#000" />
            <Text style={styles.buyText}>월 4,900원 {monthlyPrice ? `(${monthlyPrice})` : ""}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.buyBtn, { backgroundColor: accent }]}
            onPress={onBuyLifetime}
            disabled={loading || isPro}
          >
            <Ionicons name="infinite" size={16} color="#000" />
            <Text style={styles.buyText}>평생 {lifetimePrice ? `(${lifetimePrice})` : ""}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.buyBtn, styles.buyGhost]} onPress={onRestore} disabled={loading}>
            <Ionicons name="refresh" size={16} color="#fff" />
            <Text style={[styles.buyText, { color: "#fff" }]}>구매 복구</Text>
          </TouchableOpacity>
        </View>

        {!purchaseReady && (
          <Text style={[styles.subText, { marginTop: 10 }]}>
            ⚠️ 지금은 결제 모듈이 준비되지 않았어. (대부분: Expo Go이거나 RevenueCat API Key 미설정)
          </Text>
        )}

        {/* ✅ 2배 XP 이벤트 표시 */}
        {boostLeftMs > 0 && (
          <View
            style={{
              marginTop: 14,
              paddingVertical: 10,
              paddingHorizontal: 12,
              borderRadius: 14,
              backgroundColor: "rgba(255,170,0,0.08)",
              borderWidth: 1,
              borderColor: "rgba(255,170,0,0.35)",
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Ionicons name="flame" size={16} color="#ffaa00" />
            <Text style={{ color: "#ffaa00", fontWeight: "900" }}>2배 XP 활성 · {boostText}</Text>
          </View>
        )}
      </View>

      {/* 계정 카드 */}
      <View style={styles.card}>
        <View style={styles.cardHeaderRow}>
          <Text style={styles.cardTitle}>계정</Text>

          <View style={{ flexDirection: "row", gap: 10 }}>
            <TouchableOpacity style={styles.logoutBtn} onPress={onLogout}>
              <Ionicons name="log-out-outline" size={16} color="#fff" />
              <Text style={styles.logoutText}>로그아웃</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.pillBtn, { borderColor: `${accent}55` }]}
              onPress={() =>
                Alert.alert("로그인 정보", email ? `이메일: ${email}\n닉네임: ${nicknameShown || "-"}` : "로그인이 필요해요")
              }
            >
              <Ionicons name="person" size={16} color={accent} />
              <Text style={[styles.pillText, { color: accent }]}>로그인 정보</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.label}>닉네임</Text>
        <View style={styles.nickRow}>
          <TextInput
            value={nicknameInput}
            onChangeText={setNicknameInput}
            placeholder="닉네임"
            placeholderTextColor="#666"
            style={styles.input}
          />
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: accent }]} onPress={onSaveNickname}>
            <Text style={styles.saveBtnText}>저장</Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.subText}>
          현재 표시: <Text style={[styles.green, { color: accent }]}>{nicknameShown || "-"}</Text>
        </Text>
      </View>

      {/* 진행도 카드 */}
      <View style={styles.card}>
        <Text style={styles.levelTitle}>
          Lv. <Text style={[styles.green, { color: accent }]}>{level}</Text>
        </Text>

        <Text style={styles.xpLine}>
          XP {inLevel} / {nextNeed} (다음 레벨까지 {remain} XP)
        </Text>

        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%`, backgroundColor: accent }]} />
        </View>

        <Text style={styles.subText}>누적 XP: {totalXP}</Text>

        <Text style={[styles.streak, { color: accent }]}>🔥 연속 {streakDays}일</Text>

        {/* ✅ 링이 “진짜 적용되는 곳” */}
        <View style={{ marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            <View
              style={[
                {
                  width: 44,
                  height: 44,
                  borderRadius: 999,
                  backgroundColor: "#111",
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.08)",
                },
                ringStyle ? ringStyle : null,
              ]}
            >
              <Ionicons name="ribbon" size={20} color={accent} />
            </View>

            <View>
              <Text style={{ color: "#777", fontWeight: "900" }}>장착중 뱃지</Text>
              <Text style={{ color: "#fff", fontWeight: "900", marginTop: 4 }}>{equippedTitle}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.shopBtn, { borderColor: `${accent}55`, backgroundColor: `${accent}1a` }]}
            onPress={goShop}
            activeOpacity={0.9}
          >
            <Ionicons name="cart" size={16} color={accent} />
            <Text style={{ color: "#c8ffe8", fontWeight: "900" }}>상점</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 뱃지 */}
      <View style={styles.badgeHeader}>
        <View>
          <Text style={styles.badgeTitle}>뱃지</Text>
          <Text style={styles.badgeSub}>{unlockedCount}개 획득 · 탭하면 장착/해제</Text>
        </View>

        <TouchableOpacity style={styles.hiddenBtn} onPress={() => setShowHidden((v) => !v)}>
          <Text style={styles.hiddenBtnText}>{showHidden ? "히든(표시중)" : "히든(숨김)"}</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <Text style={{ color: "#777", marginTop: 10 }}>불러오는 중...</Text>
      ) : (
        visibleBadges.map((b) => {
          const lockIcon = b.unlocked ? "lock-open" : "lock-closed";
          return (
            <TouchableOpacity key={b.id} activeOpacity={0.9} onPress={() => onToggleEquip(b)} disabled={!b.unlocked}>
              <View
                style={[
                  styles.badgeCard,
                  b.unlocked ? styles.badgeUnlocked : styles.badgeLocked,
                  b.equipped && { borderColor: `${accent}88`, backgroundColor: `${accent}1a` },
                ]}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                  <Ionicons name={lockIcon as any} size={18} color={b.unlocked ? accent : "#555"} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.badgeName, !b.unlocked && { color: "#777" }]}>
                      {b.title}
                      {b.equipped ? " (장착중)" : ""}
                      {b.hidden ? " · 히든" : ""}
                    </Text>
                    <Text style={styles.badgeHint}>{b.subtitle}</Text>
                  </View>
                </View>

                {b.equipped ? <Ionicons name="checkmark-circle" size={18} color={accent} /> : null}
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 16 },

  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 10 },
  pageTitle: { color: "#fff", fontSize: 26, fontWeight: "900" },

  coinPill: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  coinText: { color: "#c8ffe8", fontWeight: "900" },

  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    marginBottom: 12,
  },

  cardHeaderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardTitle: { color: "#fff", fontWeight: "900", fontSize: 15 },

  proPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  proOn: { borderColor: "rgba(0,255,136,0.35)", backgroundColor: "rgba(0,255,136,0.08)" },
  proOff: { borderColor: "rgba(255,255,255,0.10)", backgroundColor: "#111" },
  proPillText: { fontWeight: "900", fontSize: 12 },

  buyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 14,
  },
  buyGhost: { backgroundColor: "#111", borderWidth: 1, borderColor: "rgba(255,255,255,0.10)" },
  buyText: { color: "#000", fontWeight: "900" },

  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#111",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
  },
  pillText: { fontWeight: "900", fontSize: 12 },

  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
  },
  logoutText: { color: "#fff", fontWeight: "900", fontSize: 12 },

  label: { color: "#888", fontWeight: "900", marginTop: 10, marginBottom: 8 },

  nickRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  input: {
    flex: 1,
    backgroundColor: "#111",
    color: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    fontWeight: "900",
  },
  saveBtn: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 14 },
  saveBtnText: { color: "#000", fontWeight: "900" },

  subText: { color: "#777", marginTop: 10, fontWeight: "800" },
  green: { fontWeight: "900" },

  levelTitle: { color: "#fff", fontSize: 24, fontWeight: "900" },
  xpLine: { color: "#aaa", fontWeight: "800", marginTop: 8 },

  progressTrack: {
    height: 12,
    backgroundColor: "#111",
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  progressFill: { height: "100%" },

  streak: { marginTop: 10, fontWeight: "900" },

  shopBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },

  badgeHeader: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  badgeTitle: { color: "#fff", fontSize: 18, fontWeight: "900" },
  badgeSub: { color: "#777", marginTop: 6, fontWeight: "800" },

  hiddenBtn: {
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 999,
  },
  hiddenBtnText: { color: "#aaa", fontWeight: "900", fontSize: 12 },

  badgeCard: {
    marginTop: 10,
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
  },
  badgeLocked: { borderColor: "rgba(255,255,255,0.06)", opacity: 0.65 },
  badgeUnlocked: { borderColor: "rgba(255,255,255,0.08)" },

  badgeName: { color: "#fff", fontWeight: "900" },
  badgeHint: { color: "#777", fontWeight: "800", fontSize: 12, marginTop: 6 },
});
