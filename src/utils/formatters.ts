import type { Currency, DividendStatus } from '../types';

const LOCALE = 'ko-KR';

/** 배당 상태 표시 문구 (표시 순서대로) */
export const STATUS_LABELS = {
  actual: '확정',
  pending: '금액 확인 중',
  upcoming: '예상',
} as const;

export type StatusLabel = typeof STATUS_LABELS[keyof typeof STATUS_LABELS];

/** 통화 포맷 */
export function formatCurrency(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(LOCALE, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: currency === 'KRW' ? 0 : 2,
    maximumFractionDigits: currency === 'KRW' ? 0 : 2,
  }).format(amount);
}

const TEN_THOUSAND = 10000;
const THOUSAND = 1000;

/** 좁은 칸에 넣는 축약 금액 (통화 기호 없음, 1 미만은 빈 문자열) */
export function formatShortAmount(n: number, currency: Currency): string {
  if (n < 1) return '';
  if (currency === 'USD') {
    return n >= THOUSAND ? `${(n / THOUSAND).toFixed(1)}k` : String(Math.round(n));
  }
  if (n >= TEN_THOUSAND) return `${Math.round(n / TEN_THOUSAND)}만`;
  if (n >= THOUSAND) return `${Math.round(n / THOUSAND)}천`;
  return String(Math.round(n));
}

/** 날짜 포맷 (YYYY-MM-DD) */
export function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * 배당 상태 표시 문구
 * 배당락일이 지난 예상치는 배당 자체는 정해졌고 Yahoo에 금액만 안 올라온 상태라 따로 구분
 * @param date 배당락일 (YYYY-MM-DD)
 */
export function formatDividendStatus(
  status: DividendStatus,
  date: string,
  today: Date = new Date(),
): StatusLabel {
  if (status === 'actual') return STATUS_LABELS.actual;
  return date <= formatDate(today) ? STATUS_LABELS.pending : STATUS_LABELS.upcoming;
}

/** 상태 문구별 금액 */
export interface StatusAmount {
  label: StatusLabel;
  amount: number;
}

/** 상태 구분 없이 모두 합산 */
export function sumAmounts(items: StatusAmount[]): number {
  return items.reduce((sum, item) => sum + item.amount, 0);
}

/** 상태 문구별 합계 (확정 → 금액 확인 중 → 예상 순, 0원은 제외) */
export function sumByStatusLabel(entries: StatusAmount[]): StatusAmount[] {
  return Object.values(STATUS_LABELS)
    .map((label) => ({
      label,
      amount: entries
        .filter((e) => e.label === label)
        .reduce((sum, e) => sum + e.amount, 0),
    }))
    .filter((e) => e.amount > 0);
}

/** 월 문자열 포맷 (YYYY-MM) */
export function formatMonth(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/** 숫자에 콤마 추가 */
export function formatNumber(num: number): string {
  return new Intl.NumberFormat(LOCALE).format(num);
}

/** 퍼센트 포맷 */
export function formatPercent(value: number): string {
  return `${value.toFixed(2)}%`;
}
