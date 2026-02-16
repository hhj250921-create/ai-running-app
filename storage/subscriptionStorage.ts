// storage/subscriptionStorage.ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "IS_PRO";

export async function getIsPro(): Promise<boolean> {
  const v = await AsyncStorage.getItem(KEY);
  return v === "1";
}

export async function setIsPro(v: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY, v ? "1" : "0");
}
