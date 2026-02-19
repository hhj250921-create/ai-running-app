// utils/purchases.ts
import { Platform } from "react-native";
import { getIsPro, setIsPro } from "../storage/subscriptionStorage";
import { addCoins } from "../storage/progressStorage";
import { initIap, isEmulatorAsync } from "./iap";

let proCached = false;
let inited = false;

let RNIap: any = null;
let connected = false;

// ✅ Play Console 상품ID (너가 만든 ID로 꼭 맞춰줘!)
export const SKUS = {
  PRO_MONTHLY: "pro_monthly",
  COIN_500: "coin_500",
  COIN_1200: "coin_1200",
};

function loadIapLib() {
  if (RNIap) return;
  try {
    RNIap = require("react-native-iap");
  } catch {
    RNIap = null;
  }
}

// ✅ 현재 Pro 상태 (메모리 캐시)
export function isProCached() {
  return proCached;
}

// ✅ 초기화 (RootLayout에서 부름)
export async function initPurchases(): Promise<boolean> {
  if (inited) return true;
  inited = true;

  // ✅ 기존 로컬 Pro 캐시 로드
  try {
    proCached = await getIsPro();
  } catch {
    proCached = false;
  }

  // ✅ 안드로이드만 IAP 시도
  if (Platform.OS !== "android") return true;

  // ✅ 에뮬레이터면 결제 모듈 스킵 (너가 원하던 동작)
  const isEmu = await isEmulatorAsync();
  if (isEmu) {
    console.log("IAP skipped: emulator environment");
    return true;
  }

  const ok = await initIap(); // 여기서 Billing 연결 시도
  if (!ok) {
    console.log("initIap failed");
    return true; // 앱 자체는 죽지 않게 true 유지
  }

  loadIapLib();
  if (!RNIap) return true;

  connected = true;

  try {
    await RNIap.flushFailedPurchasesCachedAsPendingAndroid?.();
  } catch {}

  return true;
}

// ✅ 서버 동기화용 (지금은 로컬만 사용)
export async function syncProStatus(): Promise<boolean> {
  try {
    proCached = await getIsPro();
  } catch {
    proCached = false;
  }
  return proCached;
}

// ✅ RootLayout이 부르는 이름 유지
export async function refreshPro(): Promise<boolean> {
  return await syncProStatus();
}

// ✅ Pro 강제 설정 (구매 성공 시)
export async function setPro(value: boolean) {
  proCached = value;
  await setIsPro(value);
}

// ===============================
// ✅ “UI가 요구하는 함수들” 유지
// ===============================

// ✅ 상품 목록 (가격 표시는 일단 고정 문자열)
// 나중에 진짜 가격을 보여주려면 getSubscriptions/getProducts로 받아오면 됨
export async function getProducts() {
  return {
    monthly: {
      identifier: SKUS.PRO_MONTHLY,
      product: {
        priceString: "₩4,900",
      },
    },
    // 너는 안드로이드 월 구독만 한다고 했으니 lifetime은 비워도 됨
    lifetime: null,
  };
}

// ✅ 구매 처리 (프로필에서 “구독하기” 누를 때 이걸 호출하고 있을 가능성 큼)
export async function purchase(pkg: any): Promise<boolean> {
  // pkg.identifier 가 pro_monthly 라고 가정
  if (!pkg?.identifier) return false;
  if (pkg.identifier !== SKUS.PRO_MONTHLY) return false;

  return await buyProMonthly();
}

// ✅ 복구 처리 (로컬 기준 + 가능하면 Billing에서 복구도 시도)
export async function restore(): Promise<boolean> {
  // 1) 로컬
  try {
    const isPro = await getIsPro();
    proCached = isPro;
  } catch {
    proCached = false;
  }

  // 2) 가능하면 Billing에서 active subscription 체크(간단 버전)
  if (Platform.OS === "android") {
    const isEmu = await isEmulatorAsync();
    if (!isEmu) {
      loadIapLib();
      if (RNIap) {
        try {
          const subs = await RNIap.getAvailablePurchases();
          const has = Array.isArray(subs) && subs.some((p: any) => p.productId === SKUS.PRO_MONTHLY);
          if (has) {
            await setPro(true);
            return true;
          }
        } catch {}
      }
    }
  }

  return proCached;
}

// ===============================
// ✅ 상점에서 쓰는 “진짜 결제 함수”
// ===============================

export async function buyProMonthly(): Promise<boolean> {
  if (Platform.OS !== "android") return false;

  // init 안됐으면 한번 더 시도
  if (!inited) await initPurchases();

  const isEmu = await isEmulatorAsync();
  if (isEmu) return false;

  if (!connected) {
    // 연결이 안되면 결제 불가
    return false;
  }

  loadIapLib();
  if (!RNIap) return false;

  try {
    const purchase = await RNIap.requestSubscription({ sku: SKUS.PRO_MONTHLY });

    await setPro(true);

    try {
      await RNIap.finishTransaction({ purchase, isConsumable: false });
    } catch {}

    return true;
  } catch (e) {
    console.log("buyProMonthly error:", e);
    return false;
  }
}

export async function buyCoins(sku: string): Promise<boolean> {
  if (Platform.OS !== "android") return false;

  if (!inited) await initPurchases();

  const isEmu = await isEmulatorAsync();
  if (isEmu) return false;

  if (!connected) return false;

  loadIapLib();
  if (!RNIap) return false;

  const coinMap: Record<string, number> = {
    [SKUS.COIN_500]: 500,
    [SKUS.COIN_1200]: 1200,
  };

  try {
    const purchase = await RNIap.requestPurchase({ sku });

    const coins = coinMap[sku] ?? 0;
    if (coins > 0) await addCoins(coins);

    try {
      await RNIap.finishTransaction({ purchase, isConsumable: true });
    } catch {}

    return true;
  } catch (e) {
    console.log("buyCoins error:", e);
    return false;
  }
}
