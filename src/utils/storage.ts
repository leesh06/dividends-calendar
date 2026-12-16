/** localStorage 키 접두사 (다른 앱/버전과 충돌 방지) */
const KEY_PREFIX = 'dividends-calendar:';

/** 기기에 저장하는 항목별 키 */
export const STORAGE_KEYS = {
  /** 마지막으로 받아온 시트 데이터 (앱 실행 직후 바로 보여주기용) */
  DATA: 'data:v1',
  /** 표시 통화 + 마지막 환율 */
  CURRENCY: 'currency:v1',
  /** 선택한 계좌 목록 */
  SELECTED_ACCOUNTS: 'selectedAccounts:v1',
} as const;

/** 저장된 JSON 읽기 (없거나 깨졌으면 null) */
export function loadJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

/** JSON 저장 (용량 초과·사생활 보호 모드 등 실패는 무시 — 캐시일 뿐이라 없어도 동작) */
export function saveJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(KEY_PREFIX + key, JSON.stringify(value));
  } catch {
    // 저장 실패 시 다음 실행 때 네트워크로 다시 받아오면 됨
  }
}

/** 저장된 항목 삭제 */
export function removeJson(key: string): void {
  try {
    localStorage.removeItem(KEY_PREFIX + key);
  } catch {
    // 무시
  }
}
