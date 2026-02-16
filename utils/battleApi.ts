import { apiFetch } from "./api";

export type BattlePayload = {
  battleId: string;
  host: {
    distanceKm: number;
    timeSec: number;
    pace: string;
    userId: string | null;
  };
  join: {
    distanceKm: number;
    timeSec: number;
    pace: string;
  };
  winner: "host" | "join" | "draw";
};

export async function saveBattle(payload: BattlePayload) {
  // ✅ 로그인 안 했으면 서버가 401 줄 수 있음 (토큰 포함됨)
  return apiFetch<{ ok: true; battle: any }>("/battles", {
    method: "POST",
    body: payload,
    auth: true,
  });
}

export async function fetchLeaderboard() {
  // [{ userId, nickname, wins, draws, losses, points }]
  return apiFetch<
    Array<{
      userId: string;
      nickname: string;
      wins: number;
      draws: number;
      losses: number;
      points: number;
    }>
  >("/leaderboard", { method: "GET", auth: false });
}
