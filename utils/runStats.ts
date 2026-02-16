// utils/runStats.ts

type RunLike = {
  distance: number; // km
  time: number;     // sec
  date?: string;
};

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

export function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${pad2(m)}:${pad2(r)}`;
  return `${m}:${pad2(r)}`;
}

/**
 * runs가 undefined여도 절대 안 터지는 안전 통계
 */
export function getRunStats(runs?: RunLike[]) {
  const list = Array.isArray(runs) ? runs : [];

  const totalDistance = (list ?? []).reduce((sum, r) => sum + (Number(r?.distance) || 0), 0);
  const totalTime = (list ?? []).reduce((sum, r) => sum + (Number(r?.time) || 0), 0);

  const avgPaceMinPerKm =
    totalDistance > 0 ? (totalTime / 60) / totalDistance : 0; // min/km

  return {
    totalDistanceKm: Number(totalDistance.toFixed(2)),
    totalTimeSec: Math.floor(totalTime),
    totalTimeText: formatTime(totalTime),
    avgPace: avgPaceMinPerKm > 0 ? avgPaceMinPerKm.toFixed(2) : "0.00",
    runsCount: list.length,
  };
}

/**
 * 이번 주(월~일) 거리 합
 */
export function getThisWeekDistanceKm(runs?: RunLike[]) {
  const list = Array.isArray(runs) ? runs : [];

  const now = new Date();
  const day = now.getDay();
  const diffToMon = (day + 6) % 7;

  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMon);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const thisWeek = list.filter((r) => {
    if (!r?.date) return false;
    const t = new Date(r.date).getTime();
    return t >= monday.getTime() && t <= sunday.getTime();
  });

  const total = (thisWeek ?? []).reduce((a, b) => a + (Number(b?.distance) || 0), 0);
  return Number(total.toFixed(2));
}
