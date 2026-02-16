const express = require("express");
const cors = require("cors");
const crypto = require("crypto");

const app = express();

app.use(cors({ origin: "*", methods: ["GET", "POST", "DELETE", "OPTIONS"] }));
app.use(express.json());

// ====== In-memory DB (임시) ======
let runs = [];
let users = []; // { id, email, password, nickname }
let sessions = new Map(); // token -> userId

// ✅ 대결 기록
let battles = []; // { id, hostUserId, joinUserId, host, join, winner, createdAt }

const makeToken = () => crypto.randomBytes(24).toString("hex");

// ✅ auth middleware
function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ message: "No token" });

  const userId = sessions.get(token);
  if (!userId) return res.status(401).json({ message: "Invalid token" });

  req.userId = userId;
  next();
}

// ====== AUTH ======

// 회원가입
app.post("/auth/register", (req, res) => {
  const { email, password, nickname } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: "email/password 필요" });

  const exists = users.find((u) => u.email === email);
  if (exists) return res.status(409).json({ message: "이미 존재하는 이메일" });

  const user = {
    id: Date.now().toString(),
    email,
    password, // ⚠️ 데모용 평문 (나중에 해시)
    nickname: nickname || email.split("@")[0],
  };
  users.push(user);

  const token = makeToken();
  sessions.set(token, user.id);

  return res.status(201).json({
    token,
    user: { id: user.id, email: user.email, nickname: user.nickname },
  });
});

// 로그인
app.post("/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: "email/password 필요" });

  const user = users.find((u) => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ message: "이메일/비번 틀림" });

  const token = makeToken();
  sessions.set(token, user.id);

  return res.json({
    token,
    user: { id: user.id, email: user.email, nickname: user.nickname },
  });
});

// 자동로그인 검증 (내 정보)
app.get("/auth/me", (req, res) => {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ message: "No token" });

  const userId = sessions.get(token);
  if (!userId) return res.status(401).json({ message: "Invalid token" });

  const user = users.find((u) => u.id === userId);
  if (!user) return res.status(401).json({ message: "User not found" });

  return res.json({ id: user.id, email: user.email, nickname: user.nickname });
});

// ====== RUNS ======

app.post("/runs", (req, res) => {
  const run = { ...req.body };
  if (!run.id) run.id = Date.now().toString();
  if (!run.date) run.date = new Date().toISOString();

  runs.unshift(run);
  res.status(201).json(run);
});

app.get("/runs", (req, res) => {
  res.json(runs);
});

app.delete("/runs/:id", (req, res) => {
  const { id } = req.params;
  runs = runs.filter((run) => run.id !== id);
  res.status(204).send();
});

// =======================
// ✅ BATTLES
// =======================

// 참가자가 결과를 저장 (Join 쪽에서 저장하는 MVP 방식)
app.post("/battles", requireAuth, (req, res) => {
  const { battleId, host, join, winner } = req.body || {};
  if (!battleId || !host || !join || !winner) {
    return res.status(400).json({ message: "battleId/host/join/winner 필요" });
  }

  const record = {
    id: battleId,
    hostUserId: host.userId || null, // 호스트 userId 모르면 null
    joinUserId: req.userId,
    host,
    join: { ...join, userId: req.userId },
    winner, // "host" | "join" | "draw"
    createdAt: new Date().toISOString(),
  };

  const idx = battles.findIndex((b) => b.id === battleId);
  if (idx >= 0) battles[idx] = record;
  else battles.unshift(record);

  return res.status(201).json(record);
});

// 내 대결 리스트
app.get("/battles", requireAuth, (req, res) => {
  const myId = req.userId;
  const mine = battles.filter((b) => b.joinUserId === myId || b.hostUserId === myId);
  return res.json(mine);
});

// ✅ 랭킹 (승3/무1/패0)  // MVP: 로그인 없이 조회 가능
app.get("/leaderboard", (req, res) => {
  const scoreMap = new Map();

  const ensure = (userId) => {
    if (!userId) return null;
    if (!scoreMap.has(userId)) scoreMap.set(userId, { userId, wins: 0, draws: 0, losses: 0, points: 0 });
    return scoreMap.get(userId);
  };

  battles.forEach((b) => {
    const hostId = b.hostUserId;
    const joinId = b.joinUserId;
    const hostStat = ensure(hostId);
    const joinStat = ensure(joinId);
    if (!hostStat || !joinStat) return;

    if (b.winner === "draw") {
      hostStat.draws += 1; hostStat.points += 1;
      joinStat.draws += 1; joinStat.points += 1;
    } else if (b.winner === "host") {
      hostStat.wins += 1; hostStat.points += 3;
      joinStat.losses += 1;
    } else if (b.winner === "join") {
      joinStat.wins += 1; joinStat.points += 3;
      hostStat.losses += 1;
    }
  });

  const list = Array.from(scoreMap.values())
    .map((s) => {
      const u = users.find((x) => x.id === s.userId);
      return { ...s, nickname: u?.nickname || "유저" };
    })
    .sort((a, b) => b.points - a.points || b.wins - a.wins);

  return res.json(list);
});

app.listen(8083, "0.0.0.0", () => {
  console.log("서버 실행됨 (포트 8083)");
});
