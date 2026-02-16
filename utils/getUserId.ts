import AsyncStorage from "@react-native-async-storage/async-storage";

const USER_KEY = "userId";

export async function getUserId(): Promise<string> {
  let id = await AsyncStorage.getItem(USER_KEY);
  if (!id) {
    id = Date.now().toString();
    await AsyncStorage.setItem(USER_KEY, id);
  }
  return id;
}
