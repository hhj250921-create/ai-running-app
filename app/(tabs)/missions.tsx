// app/(tabs)/missions.tsx
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useAccentColor } from "../../hooks/useAccentColor";

import {
  Mission,
  addMissionProgress,
  claimMissionReward,
  completeMission,
  getMissionsState,
} from "../../storage/missionStorage";

import { addCoins, addXP, getProgress } from "../../storage/progressStorage";
import { showRewardedAd } from "../../utils/ads";
import { isProCached } from "../../utils/purchases";
import { activateXpBoost } from "../../utils/xpBoost";

function withAlpha(hex: string, alpha: number) {
  // hex: #RRGGBB, alpha: 0~1 -> #RRGGBBAA
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255);
  const aa = a.toString(16).padStart(2, "0");
  return `${hex}${aa}`;
}

export default function MissionsScreen() {
  const { accent } = useAccentColor();

  const [missions, setMissions] = useState<Mission[]>([]);
  const [dailyKey, setDailyKey] = useState("");
  const [weeklyKey, setWeeklyKey] = useState("");
  const [loading, setLoading] = useState(true);

  // ✅ 광고 미션 목표치: 무료 5 / Pro 20
  const getAdTarget = useCallback(() => {
    return isProCached() ? 20 : 5;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const state = await getMissionsState();
    setMissions(state.missions);
    setDailyKey(state.dailyKey);
    setWeeklyKey(state.weeklyKey);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // ✅ 정렬: 미완료 → 완료(미수령) → 수령완료
  const sortMissions = useCallback((list: Mission[]) => {
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.claimed !== b.claimed) return a.claimed ? 1 : -1;
      return 0;
    });
  }, []);

  const daily = useMemo(
    () => sortMissions(missions.filter((m) => m.type === "daily")),
    [missions, sortMissions]
  );
  const weekly = useMemo(
    () => sortMissions(missions.filter((m) => m.type === "weekly")),
    [missions, sortMissions]
  );

  const onPressClaim = useCallback(
    async (m: Mission) => {
      if (!m.completed || m.claimed) return;

      const before = await getProgress();
      const { xp } = await claimMissionReward(m.id);

      if (xp <= 0) {
        await load();
        return;
      }

      const after = await addXP(xp);

      Alert.alert(
        "보상 수령 🎁",
        after.level > before.level
          ? `+${after.added} XP\nLv.${before.level} → Lv.${after.level}`
          : `+${after.added} XP`
      );

      await load();
    },
    [load]
  );

  const onPressManual = useCallback(
    async (m: Mission) => {
      if (m.completed || m.kind !== "manual") return;

      // ✅ 광고 미션
      if (m.metric === "ad_watch") {
        const ok = await showRewardedAd();
        if (!ok) {
          Alert.alert("광고 미완료", "광고를 끝까지 봐야 미션이 진행돼!");
          return;
        }

        // ✅ 광고 보상: 2배 XP 2시간 + 즉시 XP+70 + 코인+30
        const untilMs = await activateXpBoost(2);
        const bonusXP = 70;
        const bonusCoins = 30;

        await addXP(bonusXP);
        await addCoins(bonusCoins);

        const until = new Date(untilMs);
        const hh = String(until.getHours()).padStart(2, "0");
        const mm = String(until.getMinutes()).padStart(2, "0");

        const target = getAdTarget();

        // ✅ 진행 +1
        const after = await addMissionProgress(m.id, 1);

        // ✅ 목표치 도달하면 완료
        if ((after?.progress ?? 0) >= target) {
          await completeMission(m.id);
          Alert.alert(
            "완료!",
            `오늘 광고 미션 완료!\n+${bonusXP} XP, +${bonusCoins} 코인\n2배 XP(2시간) 활성화 ✅ (종료 ${hh}:${mm})\n이제 보상 받기를 눌러 XP를 수령해줘.`
          );
        } else {
          Alert.alert(
            "진행 +1",
            `광고 시청 완료! (${Math.floor(after?.progress ?? 0)}/${target})\n+${bonusXP} XP, +${bonusCoins} 코인\n2배 XP(2시간) 활성화 ✅ (종료 ${hh}:${mm})`
          );
        }

        await load();
        return;
      }

      // ✅ 나머지 수동 미션
      if (m.target <= 1) {
        await completeMission(m.id);
        Alert.alert("완료!", "완료됐어! 이제 보상 받기를 눌러 XP를 수령해줘.");
      } else {
        const after = await addMissionProgress(m.id, 1);
        if (after?.completed) {
          Alert.alert("완료!", "완료됐어! 이제 보상 받기를 눌러 XP를 수령해줘.");
        } else {
          Alert.alert("진행 +1", "진행됐어!");
        }
      }

      await load();
    },
    [load, getAdTarget]
  );

  const MissionCard = ({ m }: { m: Mission }) => {
    const target = useMemo(() => {
      if (m.metric === "ad_watch") return getAdTarget();
      return m.target;
    }, [m.metric, m.target, getAdTarget]);

    const pct = target > 0 ? Math.min(1, m.progress / target) : 0;
    const percentText = `${Math.floor(pct * 100)}%`;
    const canClaim = m.completed && !m.claimed;

    const progressText = useMemo(() => {
      const isCount =
        m.metric === "run_count" ||
        m.metric === "weekly_run_count" ||
        m.metric === "manual_count" ||
        m.metric === "ad_watch";

      if (m.completed) return "완료 ✅";
      if (isCount) return `${Math.floor(m.progress)}/${target} · ${percentText}`;
      return `${m.progress.toFixed(2)}/${target} · ${percentText}`;
    }, [m.completed, m.metric, m.progress, target, percentText]);

    const cardBorder = canClaim ? withAlpha(accent, 0.55) : m.completed ? withAlpha(accent, 0.2) : "rgba(255,255,255,0.06)";
    const claimBg = withAlpha(accent, 0.12);
    const claimBorder = withAlpha(accent, 0.22);

    return (
      <View style={[styles.card, { borderColor: cardBorder }]}>
        <View style={styles.rowTop}>
          <View style={{ flex: 1 }}>
            <View style={styles.titleRow}>
              <Text style={styles.cardTitle}>{m.title}</Text>

              <View style={styles.typePill}>
                <Text style={styles.typePillText}>
                  {m.type === "daily" ? "하루" : "주간"} · {m.kind === "manual" ? "수동" : "자동"}
                </Text>
              </View>

              {canClaim && (
                <View style={[styles.claimPill, { backgroundColor: claimBg, borderColor: claimBorder }]}>
                  <Ionicons name="gift" size={14} color={accent} />
                  <Text style={styles.claimPillText}>미수령</Text>
                </View>
              )}
            </View>

            <Text style={styles.desc}>{m.description}</Text>
          </View>

          <View style={[styles.rewardPill, { backgroundColor: withAlpha(accent, 0.1), borderColor: withAlpha(accent, 0.18) }]}>
            <Ionicons name="flash" size={14} color={accent} />
            <Text style={styles.rewardText}>+{m.xpReward} XP</Text>
          </View>
        </View>

        <View style={styles.progressWrap}>
          <View style={[styles.progressBar, { width: `${pct * 100}%`, backgroundColor: accent }]} />
        </View>

        <View style={styles.bottomRow}>
          <Text style={styles.progressText}>{progressText}</Text>

          <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
            {!m.completed && m.kind === "auto" && <Text style={styles.hint}>러닝으로 자동 진행</Text>}

            {!m.completed && m.kind === "manual" && (
              <TouchableOpacity
                style={[styles.btn, { backgroundColor: accent }]}
                onPress={() => onPressManual(m)}
                activeOpacity={0.9}
              >
                <Ionicons
                  name={m.metric === "ad_watch" ? "play" : target <= 1 ? "checkmark" : "add"}
                  size={16}
                  color="#000"
                />
                <Text style={[styles.btnText, { color: "#000" }]}>
                  {m.metric === "ad_watch" ? "광고 보기" : target <= 1 ? "완료" : "진행 +1"}
                </Text>
              </TouchableOpacity>
            )}

            {m.completed && (
              <TouchableOpacity
                style={[
                  styles.btn,
                  canClaim
                    ? { backgroundColor: accent }
                    : { backgroundColor: "#111", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)" },
                ]}
                onPress={() => onPressClaim(m)}
                disabled={!canClaim}
                activeOpacity={0.9}
              >
                <Ionicons name="gift" size={16} color={canClaim ? "#000" : "#777"} />
                <Text style={[styles.btnText, { color: canClaim ? "#000" : "#777" }]}>
                  {m.claimed ? "수령 완료" : "보상 받기"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: "#000" }} contentContainerStyle={{ padding: 16 }}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>미션</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <Text style={{ color: "#fff" }}>불러오는 중...</Text>
        </View>
      ) : (
        <>
          <Text style={[styles.sub, { color: accent }]}>오늘 ({dailyKey})</Text>
          {daily.length === 0 ? (
            <Text style={styles.empty}>오늘 미션이 없어요</Text>
          ) : (
            daily.map((m) => <MissionCard key={m.id} m={m} />)
          )}

          <Text style={[styles.sub, { color: accent, marginTop: 18 }]}>이번 주 ({weeklyKey})</Text>
          {weekly.length === 0 ? (
            <Text style={styles.empty}>주간 미션이 없어요</Text>
          ) : (
            weekly.map((m) => <MissionCard key={m.id} m={m} />)
          )}
        </>
      )}

      <View style={{ height: 24 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { paddingVertical: 40, alignItems: "center" },

  title: { color: "#fff", fontSize: 26, fontWeight: "900" },
  sub: { fontSize: 16, fontWeight: "800", marginTop: 10, marginBottom: 10 },
  empty: { color: "#777", marginBottom: 12 },

  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },

  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },

  rowTop: { flexDirection: "row", gap: 10 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  cardTitle: { color: "#fff", fontSize: 16, fontWeight: "800" },
  desc: { color: "#9a9a9a", marginTop: 6 },

  typePill: {
    backgroundColor: "#111",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  typePillText: { color: "#aaa", fontWeight: "800", fontSize: 12 },

  claimPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  claimPillText: { color: "#c8ffe8", fontWeight: "900", fontSize: 12 },

  rewardPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  rewardText: { color: "#c8ffe8", fontWeight: "800", fontSize: 12 },

  progressWrap: {
    height: 10,
    backgroundColor: "#1c1c1c",
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 12,
  },
  progressBar: { height: "100%" },

  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    gap: 10,
  },
  progressText: { color: "#ddd", fontWeight: "800" },
  hint: { color: "#666", fontSize: 12, fontWeight: "700" },

  btn: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
  },
  btnText: { fontWeight: "900" },
});
