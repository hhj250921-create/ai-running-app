import AsyncStorage from "@react-native-async-storage/async-storage";

const KEY = "AD_COUNT_TODAY";
const DATE_KEY = "AD_DATE";

export async function canWatchAd(limit: number) {
  const today = new Date().toDateString();

  const savedDate = await AsyncStorage.getItem(DATE_KEY);
  const countStr = await AsyncStorage.getItem(KEY);

  let count = Number(countStr ?? 0);

  if (savedDate !== today) {
    await AsyncStorage.setItem(DATE_KEY, today);
    await AsyncStorage.setItem(KEY, "0");
    return true;
  }

  return count < limit;
}

export async function increaseAdCount() {
  const countStr = await AsyncStorage.getItem(KEY);
  const count = Number(countStr ?? 0) + 1;
  await AsyncStorage.setItem(KEY, String(count));
}
