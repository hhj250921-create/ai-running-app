import AsyncStorage from "@react-native-async-storage/async-storage";

export interface RunRecord {
  id: string;
  distance: number;
  time: number;
  pace: string;
  date: string;
  courseId?: string;
  courseTitle?: string;
}

const KEY = "runs";

export async function getRuns(): Promise<RunRecord[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveRun(run: RunRecord) {
  const runs = await getRuns();
  runs.unshift(run);
  await AsyncStorage.setItem(KEY, JSON.stringify(runs));
}

export async function deleteRun(id: string) {
  const runs = await getRuns();
  const filtered = runs.filter((r) => r.id !== id);
  await AsyncStorage.setItem(KEY, JSON.stringify(filtered));
  return true;
}
