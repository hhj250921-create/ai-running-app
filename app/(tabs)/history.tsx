import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, Text, TouchableOpacity, View } from "react-native";
import { deleteRun, getRuns, RunRecord } from "../../storage/runStorage";

export default function HistoryScreen() {
  const [runs, setRuns] = useState<RunRecord[]>([]);

  const loadRuns = useCallback(async () => {
    try {
      const data = await getRuns();
      setRuns(data);
    } catch (e) {
      console.error("Load Error:", e);
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  useFocusEffect(
    useCallback(() => {
      loadRuns();
    }, [loadRuns])
  );

  const handleDelete = async (id: string) => {
    try {
      const url = `http://192.168.219.102:8083/runs/${id}`; // ⭐ 집 Wi-Fi IP
      console.log("🗑 DELETE 요청:", url);

      const res = await fetch(url, {
        method: "DELETE",
        headers: { "Connection": "close" },
      });

      console.log("📡 서버 응답 status:", res.status);

      if (res.status !== 204) {
        throw new Error(`서버 삭제 실패 (status ${res.status})`);
      }

      // ⭐ 로컬에서도 삭제
      await deleteRun(id);
      setRuns(prev => prev.filter(r => r.id !== id));

      Alert.alert("삭제 완료", "기록이 삭제되었습니다.");
    } catch (err) {
      console.log("❗삭제 오류:", err);
      Alert.alert("삭제 실패", "네트워크 연결을 다시 확인해주세요.");
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#000", padding: 16 }}>
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "bold", marginBottom: 12 }}>
        러닝 기록
      </Text>

      {runs.length === 0 ? (
        <Text style={{ color: "#888", textAlign: "center", marginTop: 40 }}>
          아직 저장된 러닝 기록이 없어요
        </Text>
      ) : (
        <FlatList
          data={runs}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={{ backgroundColor: "#111", padding: 16, borderRadius: 12, marginBottom: 12 }}
              onPress={() => router.push({ pathname: "/(tabs)/history-detail", params: item })}
              onLongPress={() =>
                Alert.alert("기록 삭제", "이 기록을 삭제할까요?", [
                  { text: "취소", style: "cancel" },
                  { text: "삭제", style: "destructive", onPress: () => handleDelete(item.id) },
                ])
              }
            >
              <Text style={{ color: "#aaa", fontSize: 12, textAlign: "center", marginBottom: 4 }}>
                {new Date(item.date).toLocaleString("ko-KR")}
              </Text>
              <Text style={{ color: "#fff", fontSize: 16, textAlign: "center" }}>
                🏃 {item.distance.toFixed(2)}km · ⏱ {Math.floor(item.time / 60)}분
              </Text>
              <Text style={{ color: "#00ff88", fontSize: 14, fontWeight: "600", textAlign: "center", marginTop: 4 }}>
                PACE {item.pace}
              </Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}
