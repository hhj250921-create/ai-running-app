import { isProCached } from "./purchases"; // ✅ Pro면 광고 스킵

let MobileAds: any = null;
let RewardedAd: any = null;
let RewardedAdEventType: any = null;
let TestIds: any = null;

try {
  const gma = require("react-native-google-mobile-ads");
  MobileAds = gma.default;
  RewardedAd = gma.RewardedAd;
  RewardedAdEventType = gma.RewardedAdEventType;
  TestIds = gma.TestIds;
} catch {}

const isAdsAvailable = () => !!MobileAds && !!RewardedAd && !!RewardedAdEventType;

export async function initAds(): Promise<boolean> {
  // ✅ Pro면 광고 자체를 켤 필요 없음
  try {
    if (isProCached()) return false;
  } catch {}

  // ✅ Expo Go / 네이티브 모듈 없으면 안전하게 스킵
  if (!isAdsAvailable()) return false;

  try {
    await MobileAds().initialize();
    return true;
  } catch (e) {
    console.log("initAds error:", e);
    return false;
  }
}
