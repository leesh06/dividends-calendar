import type { Currency, Holding, Market } from '../types';
import type { HoldingInput } from '../services/sheetsApi';

/** 국내 종목코드: 숫자로 시작하는 6자리 (KRX 2024 개편으로 영문 혼합 가능) */
const KR_TICKER_PATTERN = /^\d[0-9A-Z]{5}$/;
/** 미국 티커: 영문으로 시작 (BRK-B처럼 기호 포함 가능) */
const US_TICKER_PATTERN = /^[A-Z][A-Z0-9.-]{0,9}$/;

const CASH_INFO: Record<Currency, { ticker: string; name: string; market: Market; decimals: number }> = {
  KRW: { ticker: 'CASH_KRW', name: '원화예수금', market: 'KR', decimals: 0 },
  USD: { ticker: 'CASH_USD', name: '달러예수금', market: 'US', decimals: 2 },
};

/** 예수금(CASH_KRW / CASH_USD) 항목 여부 */
export function isCashTicker(ticker: string): boolean {
  return ticker.startsWith('CASH');
}

/** 종목코드로 시장 판별 (형식이 맞지 않으면 null) */
export function detectMarket(ticker: string): Market | null {
  if (isCashTicker(ticker)) return null;
  if (KR_TICKER_PATTERN.test(ticker)) return 'KR';
  return US_TICKER_PATTERN.test(ticker) ? 'US' : null;
}

/** 목록에 보여줄 이름: 미국 종목은 티커, 국내 종목·예수금은 이름 */
export function displayName(ticker: string, name: string): string {
  return detectMarket(ticker) === 'US' ? ticker : name;
}

/** 계좌의 해당 통화 예수금 */
export function findCash(holdings: Holding[], accountId: string, currency: Currency): Holding | undefined {
  return holdings.find(
    (h) => h.accountId === accountId && h.ticker === CASH_INFO[currency].ticker,
  );
}

/** 통화별 최소 단위로 반올림 (0.1 + 0.2 같은 소수점 오차 제거) */
export function roundMoney(amount: number, currency: Currency): number {
  const unit = 10 ** CASH_INFO[currency].decimals;
  return Math.round(amount * unit) / unit;
}

/** 예수금은 수량 1 · 단가 = 잔액으로 저장 */
export function cashValues(balance: number) {
  return { quantity: 1, avgPrice: balance, currentPrice: balance };
}

/** 새 예수금 항목 */
export function newCash(currency: Currency, balance: number): HoldingInput {
  const { ticker, name, market } = CASH_INFO[currency];
  return { ticker, name, currency, market, ...cashValues(balance) };
}

/** 입력 중인 숫자에 콤마 추가 (숫자와 소수점 하나만 허용) */
export function formatNumericInput(raw: string): string {
  const [integer, ...decimals] = raw.replace(/[^0-9.]/g, '').split('.');
  const grouped = integer.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, ',');
  return decimals.length > 0 ? `${grouped || '0'}.${decimals.join('')}` : grouped;
}

/** 콤마가 들어간 입력값 → 숫자 (비어 있으면 null) */
export function parseNumericInput(text: string): number | null {
  const raw = text.replace(/,/g, '');
  return raw === '' ? null : Number(raw);
}
