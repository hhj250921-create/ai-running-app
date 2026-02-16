import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { getRunStats } from "../../utils/runStats";


export default function StatsScreen() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const s = await getRunStats();
      setStats(s);
    })();
  }, []);

  if (!stats) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>불러오는 중...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🏆 러닝 통계</Text>

      <Stat label="총 러닝 횟수" value={`${stats.count}회`} />
      <Stat label="누적 거리" value={`${stats.totalDistance} km`} />
      <Stat label="누적 시간" value={`${stats.totalTime}분`} />
      <Stat label="최장 거리" value={`${stats.bestDistance} km`} />
      <Stat label="최고 페이스" value={stats.bestPace} />
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statRow}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000", padding: 20 },
  title: { color: "#00ff88", fontSize: 28, fontWeight: "800", textAlign: "center", marginVertical: 20 },
  title: { color: "#00ff88", fontSize: 24, fontWeight: "800", textAlign: "center", marginBottom: 30 },
  statRow: { flexDirection: "row", justifyContent: "space-between", marginVertical: 12, paddingHorizontal: 10 },
  label: { color: "#bbb", fontSize: 16 },
  value: { color: "#fff", fontSize: 18, fontWeight: "700" },
  center: { flex: 1, backgroundColor: "#000", justifyContent: "center", alignItems: "center" },
  text: { color: "#888", fontSize: 16 }
});
