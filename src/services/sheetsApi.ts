import { GAS_WEB_APP_URL } from '../utils/constants';
import type { Account, Holding, Dividend } from '../types';

/** GAS 응답 형식 */
interface GasResponse<T> {
  success: boolean;
  data: T;
  error: string | null;
}

/** 전체 데이터 (앱 초기 로딩용) */
export interface AllData {
  accounts: Account[];
  holdings: Holding[];
  dividends: Dividend[];
  settings: Record<string, string>;
}

/** GAS 간헐 장애(드라이브 404 페이지 등) 대비 재시도 횟수 */
const RETRY_COUNT = 2;
/** 재시도 간격 기본값 (시도마다 배수로 증가) */
const RETRY_BASE_DELAY_MS = 800;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * GAS 웹앱은 구글 쪽 간헐 장애로 404(드라이브 오류 페이지)를 반환할 때가 있어
 * 실패 시 자동 재시도. (모든 POST 액션이 멱등이라 재시도 안전)
 */
async function fetchWithRetry(url: string, init?: RequestInit): Promise<Response> {
  let lastError = new Error('GAS 요청 실패');
  for (let attempt = 0; attempt <= RETRY_COUNT; attempt++) {
    if (attempt > 0) await sleep(RETRY_BASE_DELAY_MS * attempt);
    try {
      const res = await fetch(url, init);
      if (res.ok) return res;
      lastError = new Error(`GAS 요청 실패: ${res.status} ${res.statusText}`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastError;
}

/** GET 요청 헬퍼 */
async function gasGet<T>(action: string, params?: Record<string, string>): Promise<T> {
  const url = new URL(GAS_WEB_APP_URL);
  url.searchParams.set('action', action);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }

  const res = await fetchWithRetry(url.toString());
  const json: GasResponse<T> = await res.json();
  if (!json.success) {
    throw new Error(json.error || '알 수 없는 오류가 발생했습니다.');
  }
  return json.data;
}

/** POST 요청 헬퍼 */
async function gasPost<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetchWithRetry(GAS_WEB_APP_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(body),
  });

  const json: GasResponse<T> = await res.json();
  if (!json.success) {
    throw new Error(json.error || '알 수 없는 오류가 발생했습니다.');
  }
  return json.data;
}

/** 국내 종목코드 자릿수 */
const KR_TICKER_LENGTH = 6;
/** ISO 문자열에서 날짜(yyyy-MM-dd) 부분 길이 */
const ISO_DATE_LENGTH = 10;

/** 한국 종목코드 6자리 패딩 (Sheets가 숫자로 저장해서 앞자리 0이 빠지는 문제) */
function padTicker(raw: unknown): string {
  const ticker = String(raw).trim();
  return /^\d+$/.test(ticker) ? ticker.padStart(KR_TICKER_LENGTH, '0') : ticker;
}

/** Holding 데이터 숫자 필드 변환 + 빈 행/유령 종목 필터 */
function normalizeHoldings(holdings: Holding[]): Holding[] {
  return holdings
    .filter((h) => h.ticker && h.ticker.toString().trim() !== '')
    .map((h) => {
      const ticker = padTicker(h.ticker);
      const avgPrice = Number(h.avgPrice) || 0;
      const currentPrice = Number(h.currentPrice) || 0;
      // 예수금은 avgPrice가 곧 금액 (currentPrice 칸은 GAS 현재가 갱신 경합으로 오염된 이력 있음)
      const isCash = ticker.startsWith('CASH');
      return {
        ...h,
        ticker,
        sheetTicker: h.ticker,
        quantity: Number(h.quantity) || 0,
        avgPrice,
        currentPrice: isCash && avgPrice > 0 ? avgPrice : currentPrice,
      };
    })
    .filter((h) => h.quantity > 0 && (h.ticker.startsWith('CASH') || h.currentPrice > 0));
}

/**
 * Dividend 데이터 숫자 필드 변환 + 빈 행 필터 + 중복 제거 + 누락 필드 기본값
 *
 * 시트의 exDate는 Yahoo의 "월 묶음" 날짜라 실제 날짜가 아님. 실제 배당락일은 payDate 칸에 있음.
 * - 진행 중인 달의 두 번째 배당은 exDate가 매일 바뀌어 같은 배당이 날마다 새로 쌓임
 * - 12월 말 배당이 다음 해 1월 1일로 찍혀 1월 배당으로 잘못 집계됨
 * → exDate를 실제 배당락일로 바꾼 뒤 중복 제거
 */
function normalizeDividends(dividends: Dividend[]): Dividend[] {
  const seen = new Set<string>();
  return dividends
    .filter((d) => d.ticker && d.ticker.toString().trim() !== '')
    .map((d) => ({
      ...d,
      ticker: padTicker(d.ticker),
      exDate: d.payDate || d.exDate,
      amount: Number(d.amount) || 0,
      currency: d.currency || 'USD',
      status: d.status || 'actual',
      frequency: d.frequency || 'monthly',
      source: d.source || 'finnhub',
      updatedAt: d.updatedAt || '',
    }))
    .filter((d) => {
      const key = `${d.ticker}_${String(d.exDate).slice(0, ISO_DATE_LENGTH)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

/** Account 데이터 빈 행 필터 */
function normalizeAccounts(accounts: Account[]): Account[] {
  return accounts.filter(
    (a) => a.accountId && a.accountName && String(a.accountName).trim() !== '',
  );
}

/** 전체 데이터 일괄 조회 */
export async function getAll(): Promise<AllData> {
  const data = await gasGet<AllData>('getAll');
  return {
    ...data,
    accounts: normalizeAccounts(data.accounts),
    holdings: normalizeHoldings(data.holdings),
    dividends: normalizeDividends(data.dividends),
  };
}

/** 계좌 목록 조회 */
export function getAccounts(): Promise<Account[]> {
  return gasGet<Account[]>('getAccounts');
}

/** 보유 종목 조회 */
export async function getHoldings(accountId?: string): Promise<Holding[]> {
  const params = accountId ? { accountId } : undefined;
  const data = await gasGet<Holding[]>('getHoldings', params);
  return normalizeHoldings(data);
}

/** 배당 데이터 조회 */
export async function getDividends(month?: string): Promise<Dividend[]> {
  const params = month ? { month } : undefined;
  const data = await gasGet<Dividend[]>('getDividends', params);
  return normalizeDividends(data);
}

/** 시트에 저장할 보유 종목 (기존 행을 고칠 때 ticker는 Holding.sheetTicker 값) */
export type HoldingInput = Omit<Holding, 'holdingId' | 'accountId' | 'updatedAt' | 'ticker' | 'sheetTicker'> & {
  ticker: string | number;
};

/**
 * 시트에 처음 넣는 종목코드 (시트가 숫자로 바꿔 저장하는 코드는 처음부터 숫자로 보냄)
 * 저장은 됐는데 응답만 실패해 자동 재시도될 때, GAS가 방금 넣은 행을 찾지 못해 한 줄 더 추가하는 것 방지
 */
function toNewSheetTicker(ticker: string | number): string | number {
  return /^\d+$/.test(String(ticker)) ? Number(ticker) : ticker;
}

/** 새 보유 종목 추가 */
export function insertHolding(accountId: string, holding: HoldingInput): Promise<{ updated: number }> {
  return upsertHoldings(accountId, [{ ...holding, ticker: toNewSheetTicker(holding.ticker) }]);
}

/** 보유 종목 upsert (캡처 결과 저장 · 직접 수정) */
export function upsertHoldings(
  accountId: string,
  holdings: HoldingInput[],
): Promise<{ updated: number }> {
  return gasPost<{ updated: number }>({
    action: 'upsertHoldings',
    accountId,
    holdings,
  });
}

/**
 * 캡처 결과 저장
 * 이미 시트에 있는 종목은 시트에 적힌 종목코드 원본으로 보냄
 * (시트가 '005930'을 숫자 5930으로 저장하면 GAS가 다른 종목으로 보고 같은 종목을 한 줄 더 추가함)
 */
export async function saveCapturedHoldings(accountId: string, holdings: HoldingInput[]): Promise<void> {
  // normalizeHoldings는 현재가가 0인 행을 숨기므로 시트 원본으로 비교
  const rows = await gasGet<Holding[]>('getHoldings', { accountId });
  const sheetTickers = new Map<string, string | number>(rows.map((h) => [padTicker(h.ticker), h.ticker]));
  await upsertHoldings(
    accountId,
    holdings.map((h) => ({ ...h, ticker: sheetTickers.get(padTicker(h.ticker)) ?? toNewSheetTicker(h.ticker) })),
  );
}

/** 계좌 추가 */
export function addAccount(
  account: Omit<Account, 'accountId' | 'createdAt' | 'updatedAt'>,
): Promise<Account> {
  return gasPost<Account>({
    action: 'addAccount',
    account,
  });
}

/** 계좌 삭제 (계좌 + 해당 보유종목 모두 삭제) */
export function deleteAccount(
  accountId: string,
): Promise<{ deleted: string }> {
  return gasPost<{ deleted: string }>({
    action: 'deleteAccount',
    accountId,
  });
}

/** 보유 종목 삭제 */
export function deleteHolding(
  accountId: string,
  ticker: string | number,
): Promise<{ deleted: number }> {
  return gasPost<{ deleted: number }>({
    action: 'deleteHolding',
    accountId,
    ticker,
  });
}

/** 설정 변경 */
export function updateSetting(key: string, value: string): Promise<void> {
  return gasPost<void>({
    action: 'updateSetting',
    key,
    value,
  });
}

/** GAS에서 환율 조회 */
export function getExchangeRate(): Promise<{ rate: number; lastUpdated: string }> {
  return gasGet<{ rate: number; lastUpdated: string }>('getExchangeRate');
}

/** GAS에서 현재가 업데이트 트리거 */
export function updateQuotes(): Promise<{ updated: number }> {
  return gasPost<{ updated: number }>({ action: 'updateQuotes' });
}

/** 배당 데이터 수집 트리거 */
export function fetchDividends(): Promise<{ success: boolean }> {
  return gasPost<{ success: boolean }>({ action: 'fetchDividends' });
}

/** 전체 초기화 (계좌 + 보유종목 삭제, 빈 행 정리) */
export function resetAll(): Promise<Record<string, number>> {
  return gasPost<Record<string, number>>({ action: 'resetAll' });
}

/** 캡처 이미지 분석 (Gemini AI) */
export interface CaptureResult {
  broker: string;
  holdings: {
    name: string;
    ticker: string;
    quantity: number;
    avgPrice: number;
    currentPrice: number;
    evalAmount: number;
    purchaseAmount: number;
    profitLoss: number;
    currency: string;
    market: string;
  }[];
}

export function parseCapture(imageBase64: string): Promise<CaptureResult> {
  return gasPost<CaptureResult>({
    action: 'parseCapture',
    imageBase64,
  });
}
