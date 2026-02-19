// utils/ads.ts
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

let rewarded: any = null;
let rewardedLoaded = false;

// ✅ 실제 배포 전까지는 테스트 ID 쓰는 게 안전
const REWARDED_UNIT_ID =
  TestIds?.REWARDED ?? "ca-app-pub-3940256099942544/5224354917"; // fallback test

export async function initAds(): Promise<boolean> {
  try {
    if (isProCached()) return false;
  } catch {}

  if (!isAdsAvailable()) return false;

  try {
    await MobileAds().initialize();
    return true;
  } catch (e) {
    console.log("initAds error:", e);
    return false;
  }
}

function getRewardedAd() {
  if (!isAdsAvailable()) return null;

  if (!rewarded) {
    rewarded = RewardedAd.createForAdRequest(REWARDED_UNIT_ID, {
      requestNonPersonalizedAdsOnly: true,
    });

    rewarded.addAdEventListener(RewardedAdEventType.LOADED, () => {
      rewardedLoaded = true;
    });

    rewarded.addAdEventListener(RewardedAdEventType.CLOSED, () => {
      rewardedLoaded = false;
      // 다음번을 위해 다시 로드
      try {
        rewarded.load();
      } catch {}
    });

    rewarded.load();
  }

  return rewarded;
}

// ✅ 미션탭에서 이걸 호출하면 됨
// return: true면 보상 지급, false면 광고 실패/로딩중/스킵
export async function showRewardedAd(): Promise<boolean> {
  // Pro면 광고 스킵 (보상도 스킵할지/즉시지급할지는 네 정책)
  try {
    if (isProCached()) return false;
  } catch {}

  const ad = getRewardedAd();
  if (!ad) return false;

  // 아직 로딩 안 됐으면 일단 로드만 하고 false
  if (!rewardedLoaded) {
    try {
      ad.load();
    } catch {}
    return false;
  }

  return new Promise<boolean>((resolve) => {
    const unsubEarned = ad.addAdEventListener(
      RewardedAdEventType.EARNED_REWARD,
      () => resolve(true)
    );

    ad
      .show()
      .catch(() => resolve(false))
      .finally(() => {
        try {
          unsubEarned();
        } catch {}
      });
  });
}
