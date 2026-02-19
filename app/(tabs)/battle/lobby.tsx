// app/(tabs)/battle/lobby.tsx
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { getAuth } from "../../../storage/authStorage";
import { getRuns } from "../../../storage/runStorage";

type Mode = "distance" | "time";

type InvitePayloadV3 = {
  v: 3;
  type: "battle_invite";
  battleId: string;
  host: {
    userId?: string | null;
    nickname?: string | null;
    badgeId?: string | null;
    distanceKm: number;
    timeSec: number;
    pace: string;
  };
  createdAt: string;
};

type SetupPayloadV3 = {
  v: 3;
  type: "battle_setup";
  battleId: string;
  mode: Mode;
  target: { distanceKm: number | null; timeSec: number | null };
  host: InvitePayloadV3["host"];
  join: {
    userId?: string | null;
    nickname?: string | null;
    distanceKm: number;
    timeSec: number;
    pace: string;
  };
  createdAt: string;
};

function fmtTime(sec: number) {
  const mm = Math.floor(sec / 60);
  const ss = String(sec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export default function BattleLobbyScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  // scan.tsx에서 invite json을 string으로 넘겨줄 예정
  const invite: InvitePayloadV3 | null = useMemo(() => {
    try {
      const raw = String(params.invite ?? "");
      if (!raw) return null;
      return JSON.parse(decodeURIComponent(raw));
    } catch {
      return null;
    }
  }, [params.invite]);

  const [mode, setMode] = useState<Mode>("distance");
  const [distanceGoal, setDistanceGoal] = useState("3");
  const [timeGoalMin, setTimeGoalMin] = useState("10");

  const [qrValue, setQrValue] = useState("");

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

  const buildSetupQr = useCallback(async () => {
    if (!invite) {
      Alert.alert("오류", "초대 정보가 없어. 다시 스캔해줘.");
      return;
    }

    const runs = await getRuns();
    const latest = runs?.[0];
    if (!latest) {
      Alert.alert("기록 없음", "대결 설정 QR을 만들려면 러닝 기록을 1번 저장해야 해.");
      return;
    }

    if (mode === "distance" && !target.distanceKm) {
      Alert.alert("입력 오류", "거리 목표(km)를 올바르게 입력해줘.");
      return;
    }
    if (mode === "time" && !target.timeSec) {
      Alert.alert("입력 오류", "시간 목표(분)를 올바르게 입력해줘.");
      return;
    }

    const auth = await getAuth();
    const joinUserId = (auth as any)?.user?.id ?? (auth as any)?.id ?? (auth as any)?.userId ?? null;
    const joinNickname = (auth as any)?.nickname ?? (auth as any)?.user?.nickname ?? null;

    const setup: SetupPayloadV3 = {
      v: 3,
      type: "battle_setup",
      battleId: invite.battleId,
      mode,
      target,
      host: invite.host,
      join: {
        userId: joinUserId,
        nickname: joinNickname,
        distanceKm: Number(latest.distance ?? 0),
        timeSec: Number(latest.time ?? 0),
        pace: String(latest.pace ?? "0.00"),
      },
      createdAt: new Date().toISOString(),
    };

    setQrValue(JSON.stringify(setup));
    Alert.alert("설정 QR 생성 완료", "이제 호스트가 ‘대결 스캔’으로 이 QR을 스캔하면 시작할 수 있어!");
  }, [invite, mode, target, distanceGoal, timeGoalMin]);

  if (!invite) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>대결 설정</Text>
        <Text style={styles.desc}>초대 정보를 불러오지 못했어. 스캔을 다시 해줘.</Text>
        <TouchableOpacity style={[styles.btn]} onPress={() => router.replace("/(tabs)/battle/scan")}>
          <Text style={styles.btnText}>스캔 화면으로</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>대결 설정(동시 셋팅)</Text>
      <Text style={styles.desc}>
        호스트: <Text style={styles.green}>{invite.host.nickname ?? "호스트"}</Text>{"\n"}
        이제 목표를 같이 정하고 “설정 QR”을 만들어서 호스트에게 보여줘!
      </Text>

      <View style={styles.modeRow}>
        <TouchableOpacity style={[styles.modeBtn, mode === "distance" && styles.modeBtnOn]} onPress={() => setMode("distance")}>
          <Text style={[styles.modeText, mode === "distance" && styles.modeTextOn]}>🏁 같은 거리</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.modeBtn, mode === "time" && styles.modeBtnOn]} onPress={() => setMode("time")}>
          <Text style={[styles.modeText, mode === "time" && styles.modeTextOn]}>⏱ 같은 시간</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>목표</Text>

        {mode === "distance" ? (
          <View style={styles.inputRow}>
            <TextInput value={distanceGoal} onChangeText={setDistanceGoal} keyboardType="decimal-pad" placeholder="예: 3" placeholderTextColor="#666" style={styles.input} />
            <Text style={styles.unit}>km</Text>
          </View>
        ) : (
          <View style={styles.inputRow}>
            <TextInput value={timeGoalMin} onChangeText={setTimeGoalMin} keyboardType="number-pad" placeholder="예: 10" placeholderTextColor="#666" style={styles.input} />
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
            <View style={styles.qrPanel}>
              <QRCode value={qrValue} size={290} backgroundColor="#fff" color="#000" quietZone={14} />
            </View>
            <Text style={styles.qrHint}>호스트가 “대결 스캔”에서 이 QR을 스캔하면 시작 가능!</Text>
          </>
        ) : (
          <Text style={{ color: "#777", fontWeight: "800" }}>아직 설정 QR이 없어요.</Text>
        )}
      </View>

      <TouchableOpacity style={[styles.btn, styles.btnGreen]} onPress={buildSetupQr}>
        <Text style={[styles.btnText, { color: "#000" }]}>{qrValue ? "설정 QR 다시 만들기" : "설정 QR 만들기"}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.btn]} onPress={() => router.replace("/(tabs)/battle/scan")}>
        <Text style={styles.btnText}>스캔 화면(호스트가 스캔할 때 사용)</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 26 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900" },
  desc: { color: "#777", fontWeight: "800", marginTop: 8, marginBottom: 14, lineHeight: 18 },
  green: { color: "#00ff88", fontWeight: "900" },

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
  qrPanel: { backgroundColor: "#fff", padding: 12, borderRadius: 14 },
  qrHint: { color: "#777", fontWeight: "800", marginTop: 12, textAlign: "center" },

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
