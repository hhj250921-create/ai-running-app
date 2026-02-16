// app/(tabs)/battle/run.tsx
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { Alert, ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { getAuth } from "../../../storage/authStorage";
import { getBadgeMeta, getEquippedBadgeId } from "../../../storage/progressStorage";

const API_BASE = "http://192.168.219.102:8083";

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${pad2(s)}`;
}

export default function BattleRunScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();

  const battleId = String(params.battleId ?? "");

  const hostDistanceKm = Number(params.hostDistanceKm ?? 0);
  const hostTimeSec = Number(params.hostTimeSec ?? 0);
  const hostPace = String(params.hostPace ?? "0.00");

  const myDistanceKm = Number(params.myDistanceKm ?? 0);
  const myTimeSec = Number(params.myTimeSec ?? 0);
  const myPace = String(params.myPace ?? "0.00");

  // ✅ 상대(호스트) 닉네임/뱃지
  const hostNickname = String(params.hostNickname ?? "호스트");
  const hostBadgeId = String(params.hostBadgeId ?? "");

  const winner =
    myDistanceKm > hostDistanceKm
      ? "join"
      : myDistanceKm < hostDistanceKm
      ? "host"
      : myTimeSec < hostTimeSec
      ? "join"
      : myTimeSec > hostTimeSec
      ? "host"
      : "draw";

  const [saving, setSaving] = useState(false);
  const [loadingMe, setLoadingMe] = useState(true);

  const [myNickname, setMyNickname] = useState("나");
  const [myBadgeId, setMyBadgeId] = useState<string>("");
  const [myBadgeTitle, setMyBadgeTitle] = useState<string>("");

  const hostBadgeTitle = useMemo(() => {
    if (!hostBadgeId) return "";
    const meta = getBadgeMeta(hostBadgeId as any);
    return meta?.title ?? "";
  }, [hostBadgeId]);

  useEffect(() => {
    (async () => {
      setLoadingMe(true);

      const auth = await getAuth();
      if (auth?.nickname) setMyNickname(auth.nickname);

      const bid = await getEquippedBadgeId();
      if (bid) {
        setMyBadgeId(String(bid));
        const meta = getBadgeMeta(bid as any);
        setMyBadgeTitle(meta?.title ?? "");
      } else {
        setMyBadgeId("");
        setMyBadgeTitle("");
      }
    })()
      .catch(() => {})
      .finally(() => setLoadingMe(false));
  }, []);

  const hostLabel = useMemo(() => {
    if (!hostBadgeTitle) return hostNickname;
    return `${hostNickname} · ${hostBadgeTitle}`;
  }, [hostNickname, hostBadgeTitle]);

  const myLabel = useMemo(() => {
    if (!myBadgeTitle) return myNickname;
    return `${myNickname} · ${myBadgeTitle}`;
  }, [myNickname, myBadgeTitle]);

  const titleText = winner === "join" ? "🏆 승리!" : winner === "host" ? "😭 패배" : "🤝 무승부";

  const saveBattle = async () => {
    if (saving) return;
    setSaving(true);

    try {
      const auth = await getAuth();
      if (!auth?.token) {
        Alert.alert("로그인 필요", "대결 결과 저장은 로그인 후 가능해요.");
        setSaving(false);
        return;
      }

      const res = await fetch(`${API_BASE}/battles`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.token}`,
        },
        body: JSON.stringify({
          battleId,
          host: {
            nickname: hostNickname,
            badgeId: hostBadgeId || null,
            distanceKm: hostDistanceKm,
            timeSec: hostTimeSec,
            pace: hostPace,
          },
          join: {
            nickname: myNickname,
            badgeId: myBadgeId || null,
            distanceKm: myDistanceKm,
            timeSec: myTimeSec,
            pace: myPace,
          },
          winner,
        }),
      });

      if (!res.ok) {
        const msg = await res.text().catch(() => "");
        Alert.alert("저장 실패", msg || "서버 오류");
        setSaving(false);
        return;
      }

      router.replace("/(tabs)/ranking");
    } catch (e) {
      console.log("saveBattle error:", e);
      Alert.alert("네트워크 오류", "서버에 연결할 수 없습니다.");
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{titleText}</Text>
      <Text style={styles.sub}>거리 우선 / 같으면 시간이 더 짧은 사람이 승리</Text>

      <View style={styles.row}>
        <View style={[styles.card, styles.cardMe]}>
          <Text style={styles.cardTitle}>{loadingMe ? "나" : myLabel}</Text>
          <Text style={styles.item}>
            거리 <Text style={styles.green}>{myDistanceKm.toFixed(2)}km</Text>
          </Text>
          <Text style={styles.item}>
            시간 <Text style={styles.green}>{fmtTime(myTimeSec)}</Text>
          </Text>
          <Text style={styles.item}>
            페이스 <Text style={styles.green}>{myPace}</Text>
          </Text>
        </View>

        <View style={[styles.card, styles.cardOp]}>
          <Text style={styles.cardTitle}>{hostLabel}</Text>
          <Text style={styles.item}>
            거리 <Text style={styles.green}>{hostDistanceKm.toFixed(2)}km</Text>
          </Text>
          <Text style={styles.item}>
            시간 <Text style={styles.green}>{fmtTime(hostTimeSec)}</Text>
          </Text>
          <Text style={styles.item}>
            페이스 <Text style={styles.green}>{hostPace}</Text>
          </Text>
        </View>
      </View>

      <TouchableOpacity style={[styles.btn, saving && { opacity: 0.7 }]} onPress={saveBattle} disabled={saving}>
        {saving ? <ActivityIndicator /> : <Text style={styles.btnText}>결과 저장</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={styles.btnGhost} onPress={() => router.replace("/(tabs)/battle")}>
        <Text style={styles.btnGhostText}>대결 탭으로</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 22 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900" },
  sub: { color: "#777", marginTop: 8, fontWeight: "800" },

  row: { flexDirection: "row", gap: 10, marginTop: 16 },

  card: {
    flex: 1,
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  cardMe: { borderColor: "rgba(0,255,136,0.28)" },
  cardOp: { borderColor: "rgba(255,255,255,0.10)" },

  cardTitle: { color: "#fff", fontSize: 14, fontWeight: "900", marginBottom: 8 },
  item: { color: "#aaa", marginTop: 6, fontWeight: "800" },
  green: { color: "#00ff88", fontWeight: "900" },

  btn: {
    marginTop: 18,
    backgroundColor: "#00ff88",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  btnText: { fontWeight: "900", color: "#000" },

  btnGhost: {
    marginTop: 12,
    backgroundColor: "#111",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  btnGhostText: { color: "#fff", fontWeight: "900" },
});
