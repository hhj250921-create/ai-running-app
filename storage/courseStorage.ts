// storage/courseStorage.ts
import { getRuns } from "./runStorage";

export type CourseStat = {
  courseId: string;
  courseTitle: string;
  runsCount: number;
  lastRunAt: string;
  avgDistanceKm: number;
};

export async function getRecommendedCourses(limit = 6): Promise<CourseStat[]> {
  const runs = await getRuns();
  const map = new Map<string, { title: string; count: number; last: string; sumDist: number }>();

  runs.forEach((r) => {
    if (!r.courseId || !r.courseTitle) return;
    const cur = map.get(r.courseId);
    const date = r.date ?? new Date().toISOString();

    if (!cur) {
      map.set(r.courseId, { title: r.courseTitle, count: 1, last: date, sumDist: r.distance });
      return;
    }

    cur.count += 1;
    cur.sumDist += r.distance;
    if (date > cur.last) cur.last = date;
  });

  return Array.from(map.entries())
    .map(([courseId, v]) => ({
      courseId,
      courseTitle: v.title,
      runsCount: v.count,
      lastRunAt: v.last,
      avgDistanceKm: v.sumDist / v.count,
    }))
    .sort((a, b) => b.lastRunAt.localeCompare(a.lastRunAt) || b.runsCount - a.runsCount)
    .slice(0, limit);
}
