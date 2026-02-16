// app/(tabs)/battle/share.tsx
import * as FileSystem from "expo-file-system";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Sharing from "expo-sharing";
import React, { useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import ViewShot, { captureRef } from "react-native-view-shot";

function fmtTime(sec: number) {
  const mm = Math.floor(sec / 60);
  const ss = String(sec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function BattleShareScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const ref = useRef<View>(null);
  const [saving, setSaving] = useState(false);

  const data = useMemo(() => {
    const battleId = String(params.battleId ?? "");
    const winner = String(params.winner ?? "draw"); // join|host|draw
    const mode = String(params.battleMode ?? "distance");

    const meName = String(params.meName ?? "나");
    const opName = String(params.opName ?? "상대");

    const meDistance = Number(String(params.meDistanceKm ?? "0"));
    const meTime = Number(String(params.meTimeSec ?? "0"));
    const mePace = String(params.mePace ?? "0.00");

    const opDistance = Number(String(params.opDistanceKm ?? "0"));
    const opTime = Number(String(params.opTimeSec ?? "0"));
    const opPace = String(params.opPace ?? "0.00");

    const title =
      winner === "join" ? "🏆 WIN" : winner === "host" ? "😵 LOSE" : "🤝 DRAW";

    const rule =
      mode === "time"
        ? "⏱ 같은 시간, 누가 더 멀리"
        : "🏁 같은 거리, 누가 더 빠르게";

    return {
      battleId,
      winner,
      mode,
      title,
      rule,
      me: { name: meName, distanceKm: meDistance, timeSec: meTime, pace: mePace },
      op: { name: opName, distanceKm: opDistance, timeSec: opTime, pace: opPace },
    };
  }, [params]);

  const onShareImage = async () => {
    if (saving) return;
    setSaving(true);

    try {
      if (!ref.current) throw new Error("no ref");

      const uri = await captureRef(ref, {
        format: "png",
        quality: 1,
      });

      // iOS에서 sharing 시 file:// 필요, Android도 안정적으로 맞춰줌
      const filename = `battle_${data.battleId || "result"}_${Date.now()}.png`;
      const dest = FileSystem.cacheDirectory + filename;
      await FileSystem.copyAsync({ from: uri, to: dest });

      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert("공유 불가", "이 기기에서는 공유 기능을 사용할 수 없어.");
        return;
      }

      await Sharing.shareAsync(dest, {
        mimeType: "image/png",
        dialogTitle: "대결 결과 공유",
        UTI: "public.png",
      });
    } catch (e) {
      console.log("share error:", e);
      Alert.alert("오류", "공유 이미지를 만드는 중 문제가 발생했어.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* ✅ 캡처될 카드 영역 */}
      <ViewShot style={styles.shotWrap}>
        <View ref={ref} style={styles.card}>
          <View style={styles.top}>
            <View>
              <Text style={styles.small}>AI RUNNING BATTLE</Text>
              <Text style={styles.big}>{data.title}</Text>
              <Text style={styles.rule}>{data.rule}</Text>
            </View>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                #{(data.battleId || "----").slice(0, 8)}
              </Text>
            </View>
          </View>

          <View style={styles.hr} />

          <View style={styles.row}>
            <View style={[styles.userBox, styles.meBox]}>
              <Text style={styles.userName}>{data.me.name}</Text>
              <Text style={styles.kv}>
                거리 <Text style={styles.green}>{data.me.distanceKm.toFixed(2)}km</Text>
              </Text>
              <Text style={styles.kv}>
                시간 <Text style={styles.green}>{fmtTime(data.me.timeSec)}</Text>
              </Text>
              <Text style={styles.kv}>
                페이스 <Text style={styles.green}>{data.me.pace}</Text>
              </Text>
            </View>

            <View style={[styles.userBox, styles.opBox]}>
              <Text style={styles.userName}>{data.op.name}</Text>
              <Text style={styles.kv}>
                거리 <Text style={styles.green}>{data.op.distanceKm.toFixed(2)}km</Text>
              </Text>
              <Text style={styles.kv}>
                시간 <Text style={styles.green}>{fmtTime(data.op.timeSec)}</Text>
              </Text>
              <Text style={styles.kv}>
                페이스 <Text style={styles.green}>{data.op.pace}</Text>
              </Text>
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>#AIRunning #러닝대결</Text>
          </View>
        </View>
      </ViewShot>

      {/* ✅ 버튼 */}
      <TouchableOpacity
        style={[styles.btn, styles.btnGreen, saving && { opacity: 0.6 }]}
        onPress={onShareImage}
        disabled={saving}
      >
        <Text style={[styles.btnText, { color: "#000" }]}>
          {saving ? "이미지 만드는 중..." : "인스타/틱톡 공유(이미지)"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
        <Text style={styles.btnText}>← 결과로 돌아가기</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 26 },

  shotWrap: { alignItems: "center" },
  card: {
    width: "100%",
    borderRadius: 22,
    backgroundColor: "#0c0c0c",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    padding: 16,
  },

  top: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  small: { color: "#7b7b7b", fontWeight: "900", letterSpacing: 1 },
  big: { color: "#fff", fontWeight: "900", fontSize: 36, marginTop: 6 },
  rule: { color: "#9a9a9a", fontWeight: "800", marginTop: 6 },

  badge: {
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.25)",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  badgeText: { color: "#00ff88", fontWeight: "900" },

  hr: { height: 1, backgroundColor: "rgba(255,255,255,0.08)", marginVertical: 14 },

  row: { flexDirection: "row", gap: 12 },
  userBox: {
    flex: 1,
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  meBox: { borderColor: "rgba(0,255,136,0.22)" },
  opBox: { borderColor: "rgba(255,255,255,0.12)" },

  userName: { color: "#fff", fontWeight: "900", fontSize: 16, marginBottom: 10 },
  kv: { color: "#bdbdbd", fontWeight: "800", marginTop: 6 },
  green: { color: "#00ff88", fontWeight: "900" },

  footer: { marginTop: 14, alignItems: "center" },
  footerText: { color: "#8a8a8a", fontWeight: "800" },

  btn: {
    marginTop: 14,
    backgroundColor: "#111",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  btnGreen: { backgroundColor: "#00ff88", borderColor: "rgba(0,255,136,0.25)" },
  btnText: { color: "#fff", fontWeight: "900" },
});
