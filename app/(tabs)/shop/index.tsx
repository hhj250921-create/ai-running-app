// app/(tabs)/shop/index.tsx
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { addXP, getProgress, spendCoins } from "../../../storage/progressStorage";
import { activateXpBoost } from "../../../utils/xpBoost";
import { buyCoins, SKUS } from "../../../utils/purchases"; // ✅ 추가

type ShopItem = {
  id: string;
  title: string;
  desc: string;
  cost: number;
  icon: any;
  onBuy: () => Promise<void>;
};

export default function ShopScreen() {
  const [coins, setCoins] = useState(0);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const p = await getProgress();
    setCoins(Number((p as any).coins ?? 0));
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const buy = useCallback(
    async (item: ShopItem) => {
      if (loadingId) return;

      try {
        setLoadingId(item.id);

        const pay = await spendCoins(item.cost);
        if (!pay.ok) {
          Alert.alert("코인 부족", `코인이 부족해! (필요 ${item.cost}, 보유 ${pay.coins})`);
          return;
        }

        await item.onBuy();
        await load();

        Alert.alert("구매 완료", `${item.title} 적용 완료!`);
      } catch (e: any) {
        Alert.alert("실패", e?.message ?? "구매 중 오류가 발생했어.");
      } finally {
        setLoadingId(null);
      }
    },
    [loadingId, load]
  );

  const items: ShopItem[] = useMemo(() => {
    return [
      {
        id: "xp70",
        title: "XP +70 (즉시)",
        desc: "바로 XP 70을 지급해. 레벨업이 빨라져!",
        cost: 120,
        icon: "flash",
        onBuy: async () => {
          await addXP(70);
        },
      },
      {
        id: "boost2h",
        title: "2배 XP (2시간)",
        desc: "2시간 동안 러닝/미션 XP가 2배로 적용!",
        cost: 250,
        icon: "flame",
        onBuy: async () => {
          await activateXpBoost(2);
        },
      },
      {
        id: "box",
        title: "랜덤 보너스 상자",
        desc: "50~150 XP 랜덤! 운 좋으면 대박",
        cost: 180,
        icon: "cube",
        onBuy: async () => {
          const bonus = 50 + Math.floor(Math.random() * 101); // 50~150
          await addXP(bonus);
        },
      },
    ];
  }, []);

  const buyCoinsPack = useCallback(
    async (sku: string, label: string) => {
      if (loadingId) return;

      try {
        setLoadingId(sku);

        const ok = await buyCoins(sku);
        if (!ok) {
          Alert.alert(
            "결제 실패",
            "에뮬레이터에서는 결제가 안 돼.\n실기기 + Play 내부 테스트 설치로 다시 해줘."
          );
          return;
        }

        await load();
        Alert.alert("충전 완료", `${label} 충전 완료!`);
      } catch (e: any) {
        Alert.alert("결제 실패", e?.message ?? "결제 중 오류가 발생했어.");
      } finally {
        setLoadingId(null);
      }
    },
    [loadingId, load]
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#000" }} contentContainerStyle={{ padding: 16, paddingBottom: 28 }}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.8}>
          <Ionicons name="chevron-back" size={18} color="#fff" />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>상점</Text>
          <Text style={styles.sub}>코인으로 성장 부스터를 구매해!</Text>
        </View>

        <View style={styles.coinPill}>
          <Ionicons name="cash" size={14} color="#00ff88" />
          <Text style={styles.coinText}>{coins}</Text>
        </View>
      </View>

      {/* ✅ 실제 결제(인앱결제) 코인 충전 */}
      <View style={styles.card}>
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <View style={styles.iconWrap}>
            <Ionicons name="card" size={18} color="#00ff88" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>코인 500 충전 (결제)</Text>
            <Text style={styles.cardDesc}>실제 결제로 코인 500개를 충전해!</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.buyBtn, loadingId === SKUS.COIN_500 && { opacity: 0.6 }]}
          onPress={() => buyCoinsPack(SKUS.COIN_500, "코인 500")}
          disabled={loadingId === SKUS.COIN_500}
          activeOpacity={0.9}
        >
          <Ionicons name="card" size={16} color="#000" />
          <Text style={styles.buyText}>{loadingId === SKUS.COIN_500 ? "처리중..." : "코인 500 충전"}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
          <View style={styles.iconWrap}>
            <Ionicons name="card" size={18} color="#00ff88" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>코인 1200 충전 (결제)</Text>
            <Text style={styles.cardDesc}>실제 결제로 코인 1200개를 충전해!</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.buyBtn, loadingId === SKUS.COIN_1200 && { opacity: 0.6 }]}
          onPress={() => buyCoinsPack(SKUS.COIN_1200, "코인 1200")}
          disabled={loadingId === SKUS.COIN_1200}
          activeOpacity={0.9}
        >
          <Ionicons name="card" size={16} color="#000" />
          <Text style={styles.buyText}>{loadingId === SKUS.COIN_1200 ? "처리중..." : "코인 1200 충전"}</Text>
        </TouchableOpacity>
      </View>

      {/* ✅ 코인으로 부스터 구매(기존) */}
      {items.map((it) => {
        const busy = loadingId === it.id;
        return (
          <View key={it.id} style={styles.card}>
            <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
              <View style={styles.iconWrap}>
                <Ionicons name={it.icon} size={18} color="#00ff88" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{it.title}</Text>
                <Text style={styles.cardDesc}>{it.desc}</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.buyBtn, busy && { opacity: 0.6 }]}
              onPress={() => buy(it)}
              disabled={busy}
              activeOpacity={0.9}
            >
              <Ionicons name="cart" size={16} color="#000" />
              <Text style={styles.buyText}>{busy ? "처리중..." : `${it.cost} 코인으로 구매`}</Text>
            </TouchableOpacity>
          </View>
        );
      })}

      <View style={styles.noteCard}>
        <Text style={styles.noteTitle}>코인은 어디서 얻어?</Text>
        <Text style={styles.noteText}>• 광고 시청 완료 시 코인 지급</Text>
        <Text style={styles.noteText}>• (추가 예정) 주간 미션/연속 스트릭 보너스</Text>
        <Text style={styles.noteText}>• 코인 충전은 실기기 + Play 내부 테스트 설치에서만 동작</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },
  title: { color: "#fff", fontSize: 26, fontWeight: "900" },
  sub: { color: "#777", fontWeight: "800", marginTop: 6 },

  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,255,136,0.10)",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.22)",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  coinText: { color: "#c8ffe8", fontWeight: "900" },

  card: {
    marginTop: 12,
    backgroundColor: "#0f0f0f",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(0,255,136,0.08)",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: { color: "#fff", fontWeight: "900", fontSize: 16 },
  cardDesc: { color: "#888", fontWeight: "800", marginTop: 6, lineHeight: 18 },

  buyBtn: {
    marginTop: 12,
    backgroundColor: "#00ff88",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  buyText: { color: "#000", fontWeight: "900" },

  noteCard: {
    marginTop: 14,
    backgroundColor: "#0f0f0f",
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  noteTitle: { color: "#fff", fontWeight: "900", fontSize: 14 },
  noteText: { color: "#888", fontWeight: "800", marginTop: 8 },
});
