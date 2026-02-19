// utils/iap.ts
import DeviceInfo from "react-native-device-info";

let didInit = false;
let didSkipLog = false;

export const isEmulatorAsync = async () => {
  try {
    return await DeviceInfo.isEmulator();
  } catch {
    return false;
  }
};

export async function initIap(): Promise<boolean> {
  // ✅ 절대 중복 실행 방지
  if (didInit) return false;
  didInit = true;

  const isEmu = await isEmulatorAsync();
  if (isEmu) {
    if (!didSkipLog) {
      didSkipLog = true;
      console.log("IAP skipped: emulator environment");
    }
    return false;
  }

  // 여기 아래는 “실기기”에서만 실행되게 됨
  try {
    const RNIap = require("react-native-iap");
    await RNIap.initConnection();
    // Android 권장
    try {
      await RNIap.flushFailedPurchasesCachedAsPendingAndroid?.();
    } catch {}
    return true;
  } catch (e) {
    console.log("initIap error:", e);
    return false;
  }
}
