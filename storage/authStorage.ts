import AsyncStorage from "@react-native-async-storage/async-storage";

const AUTH_KEY = "auth_v1";

export type UserAuth = {
  token: string;
  email: string;
  nickname?: string;
};

export async function saveAuth(auth: UserAuth) {
  await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(auth));
}

export async function getAuth(): Promise<UserAuth | null> {
  const raw = await AsyncStorage.getItem(AUTH_KEY);
  return raw ? JSON.parse(raw) : null;
}

export async function clearAuth() {
  await AsyncStorage.removeItem(AUTH_KEY);
}

// ✅ 너가 지금처럼 AuthStorage.saveAuth() 로 쓰는 코드가 많으면
// default export도 같이 제공해줘야 안 깨짐
const AuthStorage = { saveAuth, getAuth, clearAuth };
export default AuthStorage;
