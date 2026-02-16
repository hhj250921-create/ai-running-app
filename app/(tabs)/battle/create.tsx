// app/(tabs)/battle/create.tsx
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { getAuth } from "../../../storage/authStorage";
import { getBadgeMeta, getProgress } from "../../../storage/progressStorage";
import { getRuns } from "../../../storage/runStorage";

type Mode = "distance" | "time";

type InvitePayload = {
  v: number;
  type: "battle_invite";
  battleId: string;
  mode: Mode;
  target?: { distanceKm: number | null; timeSec: number | null };
  host?: {
    userId?: string | null;
    nickname?: string | null;
    badgeId?: string | null;
    distanceKm: number;
    timeSec: number;
    pace: string;
  };
  createdAt?: string;
};

function makeBattleId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`.toUpperCase();
}

function fmtTime(sec: number) {
  const mm = Math.floor(sec / 60);
  const ss = String(sec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function BattleCreateScreen() {
  const router = useRouter();

  const [mode, setMode] = useState<Mode>("distance");
  const [distanceGoal, setDistanceGoal] = useState("3");
  const [timeGoalMin, setTimeGoalMin] = useState("10");

  const [payload, setPayload] = useState<InvitePayload | null>(null);
  const [qrValue, setQrValue] = useState<string>("");

  const target = useMemo(() => {
    if (mode === "distance") {
      const km = Number(distanceGoal);
      return { distanceKm: Number.isFinite(km) && km > 0 ? km : null, timeSec: null };
    }
    const min = Number(timeGoalMin);
    const sec = Number.isFinite(min) && min > 0 ? Math.floor(min * 60) : null;
    return { distanceKm: null, timeSec: sec };
  }, [mode, distanceGoal, timeGoalMin]);

  const targetText = useMemo(() => {
    if (mode === "distance") return target.distanceKm ? `${target.distanceKm.toFixed(2)}km` : "-";
    return target.timeSec ? `${fmtTime(target.timeSec)}` : "-";
  }, [mode, target]);

  const hostBadgeTitle = useMemo(() => {
    const bid = payload?.host?.badgeId;
    if (!bid) return "";
    const meta = getBadgeMeta(bid as any);
    return meta?.title ?? "";
  }, [payload?.host?.badgeId]);

  const createInvite = useCallback(async () => {
    try {
      const runs = await getRuns();
      const latest = runs?.[0];
      if (!latest) {
        Alert.alert("기록 없음", "대결 QR을 만들려면 러닝 기록을 1번 저장해야 해.");
        return;
      }

      if (mode === "distance") {
        if (!target.distanceKm) {
          Alert.alert("입력 오류", "거리 목표(km)를 올바르게 입력해줘.");
          return;
        }
      } else {
        if (!target.timeSec) {
          Alert.alert("입력 오류", "시간 목표(분)를 올바르게 입력해줘.");
          return;
        }
      }

      const auth = await getAuth();
      const hostUserId = (auth as any)?.user?.id ?? (auth as any)?.id ?? (auth as any)?.userId ?? null;
      const hostNickname = (auth as any)?.nickname ?? (auth as any)?.user?.nickname ?? null;

      const prog = await getProgress();
      const hostBadgeId = prog?.equippedBadgeId ? String(prog.equippedBadgeId) : null;

      const battleId = makeBattleId();

      const p: InvitePayload = {
        v: 2,
        type: "battle_invite",
        battleId,
        mode,
        target,
        host: {
          userId: hostUserId,
          nickname: hostNickname,
          badgeId: hostBadgeId,
          distanceKm: Number(latest.distance ?? 0),
          timeSec: Number(latest.time ?? 0),
          pace: String(latest.pace ?? "0.00"),
        },
        createdAt: new Date().toISOString(),
      };

      const s = JSON.stringify(p);
      setPayload(p);
      setQrValue(s);

      Alert.alert("QR 생성 완료", "상대에게 이 QR을 보여줘서 스캔하게 하면 돼!");
    } catch (e: any) {
      console.log("createInvite error:", e);
      Alert.alert("오류", e?.message ? `QR 생성 실패: ${e.message}` : "QR 생성 중 문제가 발생했어.");
    }
  }, [mode, target, distanceGoal, timeGoalMin]);

  const goScan = () => router.replace("/(tabs)/battle/scan");
  const goBattleTab = () => router.replace("/(tabs)/battle");

  return (
    <View style={styles.container}>
      <Text style={styles.title}>대결 만들기</Text>
      <Text style={styles.desc}>내 최신 러닝 기록을 “호스트 기록”으로 넣어서 대결 QR을 만들어.</Text>

      <View style={styles.modeRow}>
        <TouchableOpacity
          style={[styles.modeBtn, mode === "distance" && styles.modeBtnOn]}
          onPress={() => setMode("distance")}
        >
          <Text style={[styles.modeText, mode === "distance" && styles.modeTextOn]}>🏁 같은 거리</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.modeBtn, mode === "time" && styles.modeBtnOn]}
          onPress={() => setMode("time")}
        >
          <Text style={[styles.modeText, mode === "time" && styles.modeTextOn]}>⏱ 같은 시간</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>목표</Text>

        {mode === "distance" ? (
          <View style={styles.inputRow}>
            <TextInput
              value={distanceGoal}
              onChangeText={setDistanceGoal}
              keyboardType="decimal-pad"
              placeholder="예: 3"
              placeholderTextColor="#666"
              style={styles.input}
            />
            <Text style={styles.unit}>km</Text>
          </View>
        ) : (
          <View style={styles.inputRow}>
            <TextInput
              value={timeGoalMin}
              onChangeText={setTimeGoalMin}
              keyboardType="number-pad"
              placeholder="예: 10"
              placeholderTextColor="#666"
              style={styles.input}
            />
            <Text style={styles.unit}>분</Text>
          </View>
        )}

        <Text style={styles.hint}>
          선택된 목표: <Text style={styles.green}>{targetText}</Text>
        </Text>
      </View>

      <View style={styles.qrWrap}>
        {qrValue ? (
          <>
            {/* ✅ 스캔 잘 되게: 흰 바탕 + 큰 QR + 여백 */}
            <View style={styles.qrPanel}>
              <QRCode value={qrValue} size={290} backgroundColor="#fff" color="#000" quietZone={14} />
            </View>

            <Text style={styles.qrHint}>상대가 “대결 스캔”에서 이 QR을 스캔하면 돼.</Text>

            {payload?.host ? (
              <Text style={styles.qrSub}>
                호스트: <Text style={styles.green}>{payload.host.nickname ?? "호스트"}</Text>
                {payload.host.badgeId ? (
                  <>
                    {" "}
                    · <Text style={styles.green}>{hostBadgeTitle || payload.host.badgeId}</Text>
                  </>
                ) : null}
                {"\n"}
                기록:{" "}
                <Text style={styles.green}>
                  {payload.host.distanceKm.toFixed(2)}km / {fmtTime(payload.host.timeSec)}
                </Text>
              </Text>
            ) : null}
          </>
        ) : (
          <Text style={{ color: "#777", fontWeight: "800" }}>아직 QR이 없어요.</Text>
        )}
      </View>

      <TouchableOpacity style={[styles.btn, styles.btnGreen]} onPress={createInvite}>
        <Text style={[styles.btnText, { color: "#000" }]}>{qrValue ? "QR 다시 만들기" : "QR 만들기"}</Text>
      </TouchableOpacity>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
        <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={goScan}>
          <Text style={styles.btnText}>스캔 화면</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, { flex: 1 }]} onPress={goBattleTab}>
          <Text style={styles.btnText}>대결 탭</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 26 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900" },
  desc: { color: "#777", fontWeight: "800", marginTop: 8, marginBottom: 14, lineHeight: 18 },

  modeRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  modeBtn: {
    flex: 1,
    backgroundColor: "#111",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  modeBtnOn: { borderColor: "rgba(0,255,136,0.35)", backgroundColor: "rgba(0,255,136,0.10)" },
  modeText: { color: "#aaa", fontWeight: "900" },
  modeTextOn: { color: "#00ff88" },

  card: {
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    marginBottom: 14,
  },
  label: { color: "#888", fontWeight: "900", marginBottom: 10 },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  input: {
    flex: 1,
    backgroundColor: "#111",
    color: "#fff",
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    fontWeight: "900",
  },
  unit: { color: "#aaa", fontWeight: "900" },
  hint: { marginTop: 10, color: "#777", fontWeight: "800" },
  green: { color: "#00ff88", fontWeight: "900" },

  qrWrap: {
    flex: 1,
    minHeight: 260,
    backgroundColor: "#0c0c0c",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
  },

  qrPanel: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 14,
  },

  qrHint: { color: "#777", fontWeight: "800", marginTop: 12, textAlign: "center" },
  qrSub: { color: "#777", fontWeight: "800", marginTop: 8, textAlign: "center", lineHeight: 18 },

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
