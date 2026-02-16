import { getIsPro, setIsPro } from "../storage/subscriptionStorage";

let proCached = false;
let inited = false;

// ✅ 현재 Pro 상태 (메모리 캐시)
export function isProCached() {
  return proCached;
}

// ✅ 초기화
export async function initPurchases(): Promise<boolean> {
  if (inited) return true;
  inited = true;

  try {
    proCached = await getIsPro();
    return true;
  } catch {
    proCached = false;
    return false;
  }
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

// ✅ (중요) app/_layout.tsx가 부르는 함수 이름이 refreshPro라서,
// syncProStatus를 refreshPro로도 제공해줘야 함
export async function refreshPro(): Promise<boolean> {
  return await syncProStatus();
}

// ✅ Pro 강제 설정 (구매 성공 시)
export async function setPro(value: boolean) {
  proCached = value;
  await setIsPro(value);
}

// ===============================
// 🔽 아래는 UI가 요구하는 함수들
// ===============================

// ✅ 상품 목록 (지금은 가짜 패키지 반환)
export async function getProducts() {
  return {
    monthly: {
      identifier: "pro_monthly",
      product: {
        priceString: "₩4,900",
      },
    },
    lifetime: {
      identifier: "pro_lifetime",
      product: {
        priceString: "₩19,900",
      },
    },
  };
}

// ✅ 구매 처리 (지금은 로컬 Pro 처리)
export async function purchase(pkg: any): Promise<boolean> {
  try {
    await setPro(true);
    return true;
  } catch {
    return false;
  }
}

// ✅ 복구 처리 (로컬 기준)
export async function restore(): Promise<boolean> {
  try {
    const isPro = await getIsPro();
    proCached = isPro;
    return isPro;
  } catch {
    return false;
  }
}
