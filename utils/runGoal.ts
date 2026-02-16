// utils/runGoal.ts

type RunLike = {
  distance: number; // km 기준이어야 함
  date?: string;
};

export function getLastWeekTotalDistanceKm(runs?: RunLike[]) {
  const list = Array.isArray(runs) ? runs : [];

  const now = new Date();
  const day = now.getDay(); // 0=일
  const diffToMon = (day + 6) % 7;

  const monday = new Date(now);
  monday.setDate(now.getDate() - diffToMon);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const lastWeek = list.filter((r) => {
    if (!r?.date) return false;
    const t = new Date(r.date).getTime();
    return t >= monday.getTime() && t <= sunday.getTime();
  });

  const total = (lastWeek ?? []).reduce((a, b) => a + (Number(b?.distance) || 0), 0);
  return Number(total.toFixed(2));
}
