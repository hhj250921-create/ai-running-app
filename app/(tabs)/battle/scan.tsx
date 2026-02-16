// app/(tabs)/battle/scan.tsx
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRouter } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

type InvitePayload = {
  v: number;
  type: "battle_invite";
  battleId: string;
  mode: "distance" | "time";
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

export default function BattleScanScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const [debugText, setDebugText] = useState("");

  const scanningRef = useRef(false);
  const hasPerm = useMemo(() => permission?.granted === true, [permission]);

  const handleScan = useCallback(
    (raw: string) => {
      if (scanningRef.current) return;
      scanningRef.current = true;

      // ✅ "아예 반응 없음" 방지: 일단 찍혔는지 화면에 표시
      setDebugText(raw?.slice(0, 120) ?? "");

      try {
        const parsed = JSON.parse(raw) as InvitePayload;

        if (!parsed || parsed.type !== "battle_invite" || !parsed.battleId) {
          Alert.alert("실패", "이 QR은 대결 초대 QR이 아니야.");
          return;
        }

        setScanned(true);

        router.replace({
          pathname: "/(tabs)/battle/accept",
          params: { payload: JSON.stringify(parsed) },
        });
      } catch (e) {
        Alert.alert("실패", "QR 데이터가 올바르지 않아. (QR을 더 크게 띄워봐!)");
      } finally {
        // ✅ 실패했을 때 다시 스캔 가능하게
        setTimeout(() => {
          scanningRef.current = false;
        }, 900);
      }
    },
    [router]
  );

  if (!permission) {
    return (
      <View style={styles.center}>
        <Text style={{ color: "#fff" }}>카메라 준비 중...</Text>
      </View>
    );
  }

  if (!hasPerm) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>카메라 권한 필요</Text>
        <Text style={styles.desc}>QR 스캔을 위해 카메라 권한을 허용해줘.</Text>

        <TouchableOpacity style={styles.btnGreen} onPress={requestPermission}>
          <Text style={styles.btnGreenText}>권한 허용</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
          <Text style={styles.btnText}>뒤로</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.topTitle}>QR 스캔</Text>
      <Text style={styles.topDesc}>상대가 만든 대결 QR을 카메라에 맞춰줘. (QR은 밝게/크게!)</Text>

      <View style={styles.cameraWrap}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={(ev) => {
            if (scanned) return;
            if (!ev?.data) return;
            handleScan(String(ev.data));
          }}
        />
        <View style={styles.frame} />
      </View>

      {!!debugText && <Text style={styles.debug}>스캔 콜백 옴: {debugText}</Text>}

      <TouchableOpacity style={styles.btn} onPress={() => router.back()}>
        <Text style={styles.btnText}>취소</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.btn, { marginTop: 10 }]}
        onPress={() => {
          setScanned(false);
          scanningRef.current = false;
          setDebugText("");
          Alert.alert("재시도", "다시 스캔해봐!");
        }}
      >
        <Text style={styles.btnText}>다시 스캔</Text>
      </TouchableOpacity>

      {/* ✅ 최후의 체크: 콜백 자체가 안 오면 QR 품질/밝기 문제일 확률이 매우 큼 */}
      <TouchableOpacity
        style={[styles.btnGhost, { marginTop: 10 }]}
        onPress={() =>
          Alert.alert(
            "팁",
            "폰에 QR 띄울 때:\n1) 화면 밝기 최대로\n2) QR 크게(지금 290)\n3) 반사 없게 각도 조절\n4) 너무 가까이 말고 15~30cm 거리\n\n※ 그래도 debug가 안 뜨면 카메라가 QR을 인식 못하는 상태야."
          )
        }
      >
        <Text style={styles.btnGhostText}>스캔 안 될 때 팁</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 24 },
  topTitle: { color: "#fff", fontSize: 22, fontWeight: "900" },
  topDesc: { color: "#777", fontWeight: "800", marginTop: 8, marginBottom: 12 },

  cameraWrap: {
    flex: 1,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    position: "relative",
  },
  frame: {
    position: "absolute",
    left: "12%",
    top: "25%",
    width: "76%",
    height: "50%",
    borderWidth: 2,
    borderColor: "#00ff88",
    borderRadius: 16,
    backgroundColor: "rgba(0,0,0,0.08)",
  },

  debug: {
    marginTop: 10,
    color: "#00ff88",
    fontWeight: "800",
    fontSize: 12,
  },

  btn: {
    marginTop: 14,
    backgroundColor: "#111",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  btnText: { color: "#fff", fontWeight: "900" },

  btnGhost: {
    backgroundColor: "transparent",
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(0,255,136,0.25)",
  },
  btnGhostText: { color: "#00ff88", fontWeight: "900" },

  center: { flex: 1, backgroundColor: "#000", justifyContent: "center", alignItems: "center", padding: 20 },
  title: { color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 8 },
  desc: { color: "#777", fontWeight: "800", textAlign: "center", marginBottom: 14 },
  btnGreen: { backgroundColor: "#00ff88", paddingVertical: 14, paddingHorizontal: 26, borderRadius: 14 },
  btnGreenText: { color: "#000", fontWeight: "900" },
});
