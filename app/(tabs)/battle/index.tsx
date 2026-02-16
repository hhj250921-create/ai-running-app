// app/(tabs)/battle/index.tsx
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getAuth } from "../../../storage/authStorage";
import { getBadgeMeta, getProgress } from "../../../storage/progressStorage";

export default function BattleScreen() {
  const [nickname, setNickname] = useState<string>("나");
  const [badgeText, setBadgeText] = useState<string>("");

  useEffect(() => {
    (async () => {
      const auth = await getAuth();
      if (auth?.nickname) setNickname(auth.nickname);

      const p = await getProgress();
      const bid = p.equippedBadgeId;
      if (bid) {
        const meta = getBadgeMeta(bid as any);
        setBadgeText(meta?.title ?? "");
      } else {
        setBadgeText("");
      }
    })().catch(() => {});
  }, []);

  const meLabel = useMemo(() => {
    if (!badgeText) return nickname;
    return `${nickname} · ${badgeText}`;
  }, [nickname, badgeText]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>대결</Text>

        <View style={styles.mePill}>
          <Ionicons name="person" size={14} color="#00ff88" />
          <Text style={styles.mePillText} numberOfLines={1}>
            {meLabel}
          </Text>
        </View>
      </View>

      <Text style={styles.sub}>QR로 상대 기록을 스캔해서 대결해요.</Text>

      {/* ✅ 그룹 세그먼트 (tabs) 빼고 이동 */}
      <TouchableOpacity style={styles.btn} onPress={() => router.push("/battle/scan")}>
        <Ionicons name="qr-code" size={18} color="#000" />
        <Text style={styles.btnText}>QR 스캔하기</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnGhost} onPress={() => router.push("/battle/create")}>
        <Ionicons name="add-circle" size={18} color="#00ff88" />
        <Text style={styles.btnGhostText}>대결 만들기(호스트)</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 22 },

  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  title: { color: "#fff", fontSize: 24, fontWeight: "900" },

  mePill: {
    maxWidth: "62%",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,255,136,0.12)",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.22)",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  mePillText: { color: "#c8ffe8", fontWeight: "900" },

  sub: { color: "#777", marginTop: 8, fontWeight: "800" },

  btn: {
    marginTop: 18,
    backgroundColor: "#00ff88",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  btnText: { color: "#000", fontWeight: "900" },

  btnGhost: {
    marginTop: 12,
    backgroundColor: "#111",
    paddingVertical: 14,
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
