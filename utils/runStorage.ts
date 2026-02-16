import AsyncStorage from "@react-native-async-storage/async-storage";

const RUN_KEY = "runs";

export type RunRecord = {
  id: string;
  date: string;
  time: number;
  distance: number;
  pace: string;
};

// 저장
export async function saveRun(run: RunRecord) {
  const existing = await AsyncStorage.getItem(RUN_KEY);
  const runs: RunRecord[] = existing ? JSON.parse(existing) : [];

  runs.unshift(run);
  await AsyncStorage.setItem(RUN_KEY, JSON.stringify(runs));
}

// 불러오기
export async function getRuns(): Promise<RunRecord[]> {
  const json = await AsyncStorage.getItem(RUN_KEY);
  return json ? JSON.parse(json) : [];
}

// 🗑 삭제 (추가됨)
export async function deleteRun(id: string): Promise<boolean> {
  try {
    const runs = await getRuns();
    const filtered = runs.filter((r) => r.id !== id);

    if (runs.length === filtered.length) return false;

    await AsyncStorage.setItem(RUN_KEY, JSON.stringify(filtered));
    return true;
  } catch (err) {
    console.error("Delete error:", err);
    return false;
  }
}
