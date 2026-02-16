import { RunRecord } from "../storage/runStorage";

export function analyzeRun(run: RunRecord) {
  const { distance, time } = run;
  const paceSec = time / (distance || 1);
  const score = Math.round(distance * 10 - paceSec / 6);

  let rank: "S" | "A" | "B" | "C";
  if (score > 80) rank = "S";
  else if (score > 60) rank = "A";
  else if (score > 40) rank = "B";
  else rank = "C";

  return { score, rank };
}