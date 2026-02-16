// app/(tabs)/run-summary.tsx
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { getXpBoostInfo, startXpBoost } from "../../storage/xpBoostStorage";
import { loadInterstitial, showInterstitialAdOnce, showRewardedAd } from "../../utils/ads";
import { analyzeRun } from "../../utils/runAnalysis";

// ✅ 하루 광고 제한(무료 3회 / Pro 20회)
import { canWatchAd, increaseAdCount } from "../../storage/adLimitStorage";
// ✅ Pro면 광고 없이 혜택 제공용
import { isProCached } from "../../utils/purchases";

export default function RunSummaryScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const distanceKm = Number(params.distanceKm ?? 0);
  const timeSec = Number(params.timeSec ?? 0);
  const pace = String(params.pace ?? "0.00");

  // ✅ 기본 숨김, showQR=1일 때만
  const showQR = String(params.showQR ?? "0") === "1";

  const analysis = useMemo(() => analyzeRun(distanceKm, timeSec), [distanceKm, timeSec]);

  const mm = Math.floor(timeSec / 60);
  const ss = String(timeSec % 60).padStart(2, "0");
  const timeText = `${mm}:${ss}`;

  const qrValue = `distanceKm=${distanceKm.toFixed(2)}&timeSec=${timeSec}&pace=${pace}`;

  const [boostLoading, setBoostLoading] = useState(false);
  const [boostInfo, setBoostInfo] = useState<{
    active: boolean;
    multiplier: number;
    endsAt?: string | null;
  } | null>(null);

  // ✅ 전면광고는 화면 진입 시 "딱 1번만" 시도
  const interstitialTriedRef = useRef(false);

  React.useEffect(() => {
    (async () => {
      // 1) XP 부스트 상태 읽기
      try {
        const info = await getXpBoostInfo();
        setBoostInfo(info);
      } catch {
        setBoostInfo(null);
      }

      // 2) 전면 광고 미리 로드 (Pro면 내부에서 스킵됨)
      try {
        loadInterstitial();
      } catch {}

      // 3) 전면 광고 25% 확률 노출 (Pro면 스킵)
      try {
        if (interstitialTriedRef.current) return;
        interstitialTriedRef.current = true;

        if (!isProCached() && Math.random() < 0.25) {
          await showInterstitialAdOnce();
        }
      } catch {}
    })();
  }, []);

  const onPressBoost2x = async () => {
    if (boostLoading) return;

    try {
      setBoostLoading(true);

      // 이미 2배 활성 상태면 안내만
      if (boostInfo?.active && (boostInfo?.multiplier ?? 1) >= 2) {
        Alert.alert("이미 2배 XP 진행중", "현재 이벤트가 진행중이야! 달려서 XP를 더 받아봐 🔥");
        return;
      }

      // ✅ Pro면 광고 없이 바로 부스트
      const isPro = isProCached();

      // ✅ 하루 제한: 무료 3회 / Pro 20회
      const limit = isPro ? 20 : 3;
      const allowed = await canWatchAd(limit);

      if (!allowed) {
        Alert.alert(
          "오늘은 여기까지 😢",
          isPro ? "오늘 보상 사용 한도(20회)를 다 썼어!" : "무료는 하루 3회까지 가능해.\nPro면 하루 20회 가능!"
        );
        return;
      }

      // ✅ 무료면 광고 시청 필요, Pro면 스킵
      if (!isPro) {
        const ok = await showRewardedAd();
        if (!ok) {
          Alert.alert("광고 미완료", "광고를 끝까지 봐야 2배 XP가 적용돼!");
          return;
        }
      }

      // ✅ 하루 카운트 +1 (광고든 Pro든 '보상 사용'으로 카운트)
      await increaseAdCount();

      // ✅ 2시간 부스트 적용
      await startXpBoost(2);

      const info = await getXpBoostInfo();
      setBoostInfo(info);

      Alert.alert("2배 XP 시작!", "지금부터 2시간 동안 러닝 XP가 2배야 🔥");
    } catch (e: any) {
      Alert.alert("오류", e?.message ?? "2배 XP 처리 중 문제가 발생했어.");
    } finally {
      setBoostLoading(false);
    }
  };

  const boostLabel = useMemo(() => {
    if (!boostInfo) return "광고 보고 2배 XP 받기 (2시간)";
    if (boostInfo.active && boostInfo.multiplier >= 2) return "2배 XP 진행중 🔥";
    return "광고 보고 2배 XP 받기 (2시간)";
  }, [boostInfo]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>러닝 분석 결과</Text>

      <View style={styles.card}>
        <Text style={styles.text}>거리: {distanceKm.toFixed(2)} km</Text>
        <Text style={styles.text}>시간: {timeText}</Text>
        <Text style={styles.text}>페이스: {pace} min/km</Text>

        <Text style={styles.result}>칼로리(예측): {analysis.calories} kcal</Text>
        <Text style={styles.result}>등급: {analysis.grade}</Text>
      </View>

      {/* ✅ 2배 XP 버튼 */}
      <View style={styles.boostCard}>
        <Text style={styles.boostTitle}>🔥 이벤트</Text>
        <Text style={styles.boostSub}>
          {isProCached() ? (
            <>
              Pro는 <Text style={styles.green}>광고 없이</Text> 2시간 2배 XP (하루 20회)
            </>
          ) : (
            <>
              광고 1번 보면 <Text style={styles.green}>2시간</Text> 동안 러닝 XP가 2배! (하루 3회)
            </>
          )}
        </Text>

        <TouchableOpacity
          style={[
            styles.boostBtn,
            (boostLoading || (boostInfo?.active && (boostInfo?.multiplier ?? 1) >= 2)) && styles.btnDisabled,
          ]}
          onPress={onPressBoost2x}
          disabled={boostLoading || (boostInfo?.active && (boostInfo?.multiplier ?? 1) >= 2)}
        >
          <Text style={styles.boostBtnText}>{boostLoading ? "로딩중..." : boostLabel}</Text>
        </TouchableOpacity>
      </View>

      {showQR && (
        <View style={{ marginTop: 18 }}>
          <QRCode value={qrValue} size={200} />
        </View>
      )}

      <View style={styles.row}>
        <TouchableOpacity style={[styles.button, styles.gray]} onPress={() => router.replace("/(tabs)/history")}>
          <Text style={[styles.buttonText, { color: "#fff" }]}>기록 보기</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.button} onPress={() => router.replace("/(tabs)/running")}>
          <Text style={styles.buttonText}>다시 달리기</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", justifyContent: "center", alignItems: "center", padding: 20 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", marginBottom: 16 },

  card: {
    width: "100%",
    backgroundColor: "#0f0f0f",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },

  text: { color: "#ddd", fontSize: 16, marginVertical: 4, fontWeight: "700" },
  result: { color: "#00ff88", fontSize: 18, fontWeight: "900", marginTop: 10 },

  boostCard: {
    width: "100%",
    marginTop: 14,
    backgroundColor: "#0f0f0f",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.14)",
  },
  boostTitle: { color: "#00ff88", fontWeight: "900", fontSize: 16 },
  boostSub: { marginTop: 8, color: "#aaa", fontWeight: "800" },
  green: { color: "#00ff88", fontWeight: "900" },

  boostBtn: {
    marginTop: 12,
    backgroundColor: "#00ff88",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  boostBtnText: { color: "#000", fontWeight: "900", fontSize: 14 },
  btnDisabled: { opacity: 0.55 },

  row: { flexDirection: "row", gap: 12, marginTop: 22 },
  button: { backgroundColor: "#00ff88", paddingVertical: 12, paddingHorizontal: 18, borderRadius: 14 },
  gray: { backgroundColor: "#333" },
  buttonText: { color: "#000", fontSize: 16, fontWeight: "900" },
});
