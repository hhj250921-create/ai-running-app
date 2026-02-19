// app/(tabs)/battle/create.tsx
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { getAuth } from "../../../storage/authStorage";
import { getBadgeMeta, getProgress } from "../../../storage/progressStorage";

type InvitePayload = {
  v: number;
  type: "battle_invite";
  battleId: string;

  // ✅ 단일 룰: 거리 우선 / 같으면 시간
  rule: "distance_first_then_time";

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

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function fmtTime(sec: number) {
  const mm = Math.floor(sec / 60);
  const ss = sec % 60;
  return `${mm}:${pad2(ss)}`;
}

// (초 / km) -> mm:ss
function calcPace(distanceKm: number, timeSec: number) {
  if (!distanceKm || distanceKm <= 0 || !timeSec || timeSec <= 0) return "0.00";
  const paceSec = Math.round(timeSec / distanceKm);
  const mm = Math.floor(paceSec / 60);
  const ss = paceSec % 60;
  return `${mm}:${pad2(ss)}`;
}

export default function BattleCreateScreen() {
  const router = useRouter();

  // ✅ 호스트 기록만 입력
  const [hostDistanceKmInput, setHostDistanceKmInput] = useState("3");
  const [hostTimeMinInput, setHostTimeMinInput] = useState("20");
  const [hostTimeSecInput, setHostTimeSecInput] = useState("00");

  const [payload, setPayload] = useState<InvitePayload | null>(null);
  const [qrValue, setQrValue] = useState<string>("");

  const hostRecord = useMemo(() => {
    const d = Number(hostDistanceKmInput);
    const hm = Number(hostTimeMinInput);
    const hs = Number(hostTimeSecInput);

    const distanceKm = Number.isFinite(d) && d > 0 ? d : 3;
    const timeSecRaw =
      (Number.isFinite(hm) && hm >= 0 ? hm : 20) * 60 + (Number.isFinite(hs) && hs >= 0 ? hs : 0);

    const timeSec = Math.max(1, timeSecRaw); // 0초 방지
    const pace = calcPace(distanceKm, timeSec);

    return { distanceKm, timeSec, pace };
  }, [hostDistanceKmInput, hostTimeMinInput, hostTimeSecInput]);

  const hostBadgeTitle = useMemo(() => {
    const bid = payload?.host?.badgeId;
    if (!bid) return "";
    const meta = getBadgeMeta(bid as any);
    return meta?.title ?? "";
  }, [payload?.host?.badgeId]);

  const createInvite = useCallback(async () => {
    try {
      // ✅ 최소 입력 검증 (너무 말도 안 되게 만들지만 않게)
      if (!hostRecord.distanceKm || hostRecord.distanceKm <= 0) {
        Alert.alert("입력 오류", "거리를 올바르게 입력해줘.");
        return;
      }
      if (!hostRecord.timeSec || hostRecord.timeSec <= 0) {
        Alert.alert("입력 오류", "시간을 올바르게 입력해줘.");
        return;
      }

      const auth = await getAuth();
      const hostUserId = (auth as any)?.user?.id ?? (auth as any)?.id ?? (auth as any)?.userId ?? null;
      const hostNickname = (auth as any)?.nickname ?? (auth as any)?.user?.nickname ?? "호스트";

      const prog = await getProgress();
      const hostBadgeId = prog?.equippedBadgeId ? String(prog.equippedBadgeId) : null;

      const battleId = makeBattleId();

      const p: InvitePayload = {
        v: 4,
        type: "battle_invite",
        battleId,
        rule: "distance_first_then_time",
        host: {
          userId: hostUserId,
          nickname: hostNickname,
          badgeId: hostBadgeId,
          distanceKm: hostRecord.distanceKm,
          timeSec: hostRecord.timeSec,
          pace: hostRecord.pace,
        },
        createdAt: new Date().toISOString(),
      };

      setPayload(p);
      setQrValue(JSON.stringify(p));

      Alert.alert("QR 생성 완료", "상대에게 이 QR을 보여줘서 스캔하게 하면 돼!");
    } catch (e: any) {
      console.log("createInvite error:", e);
      Alert.alert("오류", e?.message ? `QR 생성 실패: ${e.message}` : "QR 생성 중 문제가 발생했어.");
    }
  }, [hostRecord]);

  const goScan = () => router.replace("/(tabs)/battle/scan");
  const goBattleTab = () => router.replace("/(tabs)/battle");

  return (
    <View style={styles.container}>
      <Text style={styles.title}>대결 만들기</Text>
      <Text style={styles.desc}>호스트 기록만 입력해서 QR을 만들 수 있어. (룰: 거리 우선 / 같으면 시간)</Text>

      <View style={styles.card}>
        <Text style={styles.label}>호스트 기록(직접 입력)</Text>

        <View style={styles.inputRow}>
          <TextInput
            value={hostDistanceKmInput}
            onChangeText={setHostDistanceKmInput}
            keyboardType="decimal-pad"
            placeholder="예: 3"
            placeholderTextColor="#666"
            style={styles.input}
          />
          <Text style={styles.unit}>km</Text>
        </View>

        <View style={[styles.inputRow, { marginTop: 10 }]}>
          <TextInput
            value={hostTimeMinInput}
            onChangeText={setHostTimeMinInput}
            keyboardType="number-pad"
            placeholder="예: 20"
            placeholderTextColor="#666"
            style={styles.inputHalf}
          />
          <Text style={styles.unit}>분</Text>

          <TextInput
            value={hostTimeSecInput}
            onChangeText={setHostTimeSecInput}
            keyboardType="number-pad"
            placeholder="00"
            placeholderTextColor="#666"
            style={styles.inputHalf}
          />
          <Text style={styles.unit}>초</Text>
        </View>

        <Text style={styles.hint}>
          입력된 기록:{" "}
          <Text style={styles.green}>
            {hostRecord.distanceKm.toFixed(2)}km / {fmtTime(hostRecord.timeSec)} · pace {hostRecord.pace}
          </Text>
        </Text>
      </View>

      <View style={styles.qrWrap}>
        {qrValue ? (
          <>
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
  inputHalf: {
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
  qrPanel: { backgroundColor: "#fff", padding: 12, borderRadius: 14 },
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
