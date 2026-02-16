// utils/auth.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "token";

// ✅ 네 PC IPv4로 통일 (폰에서 열리는 IP로!)
export const API_BASE = "http://192.168.219.102:8083";

export async function saveToken(token: string) {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

export async function getToken() {
  return await AsyncStorage.getItem(TOKEN_KEY);
}

export async function removeToken() {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function registerApi(email: string, password: string, nickname?: string) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, nickname }),
  });

  if (!res.ok) {
    const msg = await safeMsg(res);
    throw new Error(msg || "회원가입 실패");
  }
  return await res.json(); // { token, user }
}

export async function loginApi(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const msg = await safeMsg(res);
    throw new Error(msg || "로그인 실패");
  }
  return await res.json(); // { token, user }
}

export async function meApi(token: string) {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) throw new Error("토큰 만료/무효");
  return await res.json(); // { id, email, nickname }
}

async function safeMsg(res: Response) {
  try {
    const j = await res.json();
    return j?.message;
  } catch {
    return null;
  }
}
