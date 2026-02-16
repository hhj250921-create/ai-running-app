// storage/userStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const TOKEN_KEY = "token";
const USER_KEY = "user";

export type UserAuth = {
  email?: string;
  nickname?: string;
};

// ✅ 토큰 저장
export async function saveToken(token: string) {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

// ✅ 토큰 가져오기
export async function getToken(): Promise<string | null> {
  return await AsyncStorage.getItem(TOKEN_KEY);
}

// ✅ 토큰 삭제
export async function removeToken() {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// ✅ 유저 저장(옵션)
export async function saveUser(user: UserAuth) {
  await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
}

// ✅ 유저 가져오기(옵션)
export async function getUser(): Promise<UserAuth | null> {
  const raw = await AsyncStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

// ✅ 유저 삭제(옵션)
export async function clearUser() {
  await AsyncStorage.removeItem(USER_KEY);
}

// ✅ 로그아웃 한번에
export async function clearAuth() {
  await Promise.all([removeToken(), clearUser()]);
}
