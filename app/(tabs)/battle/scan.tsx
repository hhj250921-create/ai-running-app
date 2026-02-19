// app/(tabs)/battle/scan.tsx
import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { router } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";

// ✅ create.tsx에서 만든 invite 스키마(v4) + 구버전(v3)도 호환
type InvitePayload = {
  v: number;
  type: "battle_invite";
  battleId: string;
  rule?: "distance_first_then_time";
  host: {
    userId?: string | null;
    nickname?: string | null;
    badgeId?: string | null;
    distanceKm: number;
    timeSec: number;
    pace: string;
  };
  createdAt?: string;
};

function safeParseInvite(raw: string): InvitePayload | null {
  try {
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== "object") return null;
    if (obj.type !== "battle_invite") return null;
    if (!obj.battleId) return null;
    if (!obj.host) return null;
    if (typeof obj.host.distanceKm !== "number") return null;
    if (typeof obj.host.timeSec !== "number") return null;
    return obj as InvitePayload;
  } catch {
    return null;
  }
}

export default function BattleScanScreen() {
  const [permission, requestPermission] = useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const lastValueRef = useRef<string>("");

  const canUseCamera = useMemo(() => permission?.granted === true, [permission?.granted]);

  const goBack = () => router.back();

  const goAccept = useCallback((invite: InvitePayload) => {
    // ✅ accept.tsx가 payload JSON을 params로 받는 구조 유지
    router.replace({
      pathname: "/(tabs)/battle/accept",
      params: {
        role: "join",
        payload: JSON.stringify(invite),
      },
    });
  }, []);

  const onBarcodeScanned = useCallback(
    (event: { data?: string }) => {
      const data = String(event?.data ?? "");
      if (!data) return;

      // ✅ 중복/연속 스캔 방지
      if (scanned) return;
      if (lastValueRef.current === data) return;

      setScanned(true);
      lastValueRef.current = data;

      const invite = safeParseInvite(data);
      if (!invite) {
        Alert.alert("지원하지 않는 QR", "이 앱에서 만든 대결 QR이 아닌 것 같아.", [
          {
            text: "다시 스캔",
            onPress: () => {
              lastValueRef.current = "";
              setScanned(false);
            },
          },
        ]);
        return;
      }

      // ✅ 성공: accept로
      goAccept(invite);
    },
    [scanned, goAccept]
  );

  // 권한 로딩 중
  if (!permission) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>대결 스캔</Text>
        <Text style={styles.sub}>카메라 권한 확인 중…</Text>
      </View>
    );
  }

  // 권한 없음
  if (!canUseCamera) {
    return (
      <View style={styles.container}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={goBack} style={styles.backBtn} activeOpacity={0.85}>
            <Ionicons name="chevron-back" size={18} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>대결 스캔</Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.panel}>
          <Ionicons name="camera" size={24} color="#00ff88" />
          <Text style={styles.panelTitle}>카메라 권한이 필요해</Text>
          <Text style={styles.panelSub}>대결 QR을 스캔하려면 카메라 접근을 허용해야 해.</Text>

          <TouchableOpacity style={styles.bigGreenBtn} onPress={requestPermission} activeOpacity={0.9}>
            <Text style={styles.bigGreenBtnText}>권한 허용하기</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.bigGhostBtn} onPress={goBack} activeOpacity={0.9}>
            <Text style={styles.bigGhostBtnText}>뒤로</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // 권한 OK
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={goBack} style={styles.backBtn} activeOpacity={0.85}>
          <Ionicons name="chevron-back" size={18} color="#fff" />
        </TouchableOpacity>

        <Text style={styles.title}>대결 스캔</Text>

        <TouchableOpacity
          onPress={() => router.replace("/(tabs)/battle")}
          style={styles.iconBtn}
          activeOpacity={0.85}
        >
          <Ionicons name="grid" size={18} color="#fff" />
        </TouchableOpacity>
      </View>

      <Text style={styles.sub}>상대의 QR을 사각형 안에 맞춰 스캔해줘.</Text>

      <View style={styles.cameraWrap}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={onBarcodeScanned}
        />

        {/* 오버레이 */}
        <View style={styles.overlay}>
          <View style={styles.frame} />
          <Text style={styles.overlayHint}>{scanned ? "처리 중…" : "QR을 프레임 안에 맞추세요"}</Text>
        </View>
      </View>

      {/* 하단 버튼 */}
      <View style={styles.bottomRow}>
        <TouchableOpacity
          style={[styles.btn, !scanned && { opacity: 0.6 }]}
          onPress={() => {
            lastValueRef.current = "";
            setScanned(false);
          }}
          disabled={!scanned}
          activeOpacity={0.9}
        >
          <Ionicons name="refresh" size={16} color="#fff" />
          <Text style={styles.btnText}>다시 스캔</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btn, styles.btnAccent]}
          onPress={() => router.push("/battle/create")}
          activeOpacity={0.9}
        >
          <Ionicons name="add-circle" size={16} color="#000" />
          <Text style={[styles.btnText, { color: "#000" }]}>대결 만들기</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 18, paddingTop: 22 },

  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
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
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: "#111",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.10)",
    alignItems: "center",
    justifyContent: "center",
  },

  title: { color: "#fff", fontSize: 24, fontWeight: "900" },
  sub: { color: "#777", marginTop: 10, fontWeight: "800" },

  cameraWrap: {
    marginTop: 14,
    flex: 1,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "#0b0b0b",
  },

  overlay: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center", paddingBottom: 18 },
  frame: {
    width: 240,
    height: 240,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: "rgba(0,255,136,0.65)",
    backgroundColor: "rgba(0,0,0,0.10)",
  },
  overlayHint: { color: "#cfcfcf", fontWeight: "900", marginTop: 14 },

  bottomRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  btn: {
    flex: 1,
    backgroundColor: "#111",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  btnAccent: { backgroundColor: "#00ff88", borderColor: "rgba(0,255,136,0.25)" },
  btnText: { color: "#fff", fontWeight: "900" },

  panel: {
    marginTop: 16,
    backgroundColor: "#0f0f0f",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    gap: 10,
  },
  panelTitle: { color: "#fff", fontWeight: "900", fontSize: 16, marginTop: 6 },
  panelSub: { color: "#888", fontWeight: "800", textAlign: "center", lineHeight: 18 },

  bigGreenBtn: {
    marginTop: 8,
    width: "100%",
    backgroundColor: "#00ff88",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  bigGreenBtnText: { color: "#000", fontWeight: "900" },

  bigGhostBtn: {
    width: "100%",
    backgroundColor: "#111",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.08)",
  },
  bigGhostBtnText: { color: "#fff", fontWeight: "900" },
});
