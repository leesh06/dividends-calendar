import type { Dividend, Holding } from '../types';
import { AFTER_TAX_RATE } from './constants';
import { formatDate } from './formatters';

const DAY_MS = 24 * 60 * 60 * 1000;
const PERCENT = 100;

/**
 * 작년 배당과 올해 배당을 같은 회차로 볼 배당락일 차이
 * (실측: 같은 회차는 해마다 최대 6일 차이, 한 달에 두 번 주는 종목의 간격은 최소 16일)
 */
const SAME_PAYOUT_WINDOW_DAYS = 10;

/**
 * 배당락일이 지났는데 확정 데이터가 없을 때 기다리는 기간
 * - 이 안이면 Yahoo 반영이 늦는 것으로 보고 추정치 유지
 * - 넘으면 이번 회차는 배당을 건너뛴 것으로 보고 제외
 */
const PENDING_DAYS = 60;

function yearOf(d: Dividend): number {
  return new Date(d.exDate).getFullYear();
}

/** 배당락일이 비슷해 같은 회차로 볼 수 있는지 */
function isSamePayout(a: Dividend, b: Dividend): boolean {
  const gap = Math.abs(new Date(a.exDate).getTime() - new Date(b.exDate).getTime());
  return gap <= SAME_PAYOUT_WINDOW_DAYS * DAY_MS;
}

/** 아직 확정 데이터가 올라올 수 있는 배당인지 (미래 배당 포함) */
function isPending(d: Dividend, today: Date): boolean {
  return new Date(d.exDate).getTime() >= today.getTime() - PENDING_DAYS * DAY_MS;
}

/** 지난 배당을 같은 월·일의 다른 해 예상 배당으로 변환 */
function toEstimate(d: Dividend, year: number): Dividend {
  const base = new Date(d.exDate);
  const exDate = formatDate(new Date(year, base.getMonth(), base.getDate()));
  return {
    ...d,
    dividendId: `est_${d.ticker}_${exDate}`,
    exDate,
    payDate: '',
    status: 'estimated',
  };
}

/**
 * 한 종목의 해당 연도 예상 배당
 * 데이터가 있는 첫 해부터 한 해씩 넘기며 전년 회차 중 확정 배당이 없는 것만 남김
 * (전년 회차도 아직 확정 전이면 재작년 값이 이어져서, Yahoo가 늦어도 다음 해 예상이 비지 않음)
 */
function estimateTicker(actuals: Dividend[], year: number, today: Date): Dividend[] {
  const firstYear = Math.min(...actuals.map(yearOf));
  let previous = actuals.filter((d) => yearOf(d) === firstYear);
  let estimated: Dividend[] = [];

  for (let y = firstYear + 1; y <= year; y++) {
    estimated = previous
      .map((d) => toEstimate(d, y))
      .filter((e) => isPending(e, today) && !actuals.some((a) => isSamePayout(a, e)));
    previous = [...actuals.filter((d) => yearOf(d) === y), ...estimated];
  }
  return estimated;
}

/** 해당 연도에 확정 데이터가 없는 회차의 예상 배당 (전 종목) */
export function generateEstimatedDividends(
  dividends: Dividend[],
  year: number,
  today: Date = new Date(),
): Dividend[] {
  const byTicker = new Map<string, Dividend[]>();
  dividends.forEach((d) => {
    const list = byTicker.get(d.ticker) ?? [];
    list.push(d);
    byTicker.set(d.ticker, list);
  });
  return [...byTicker.values()].flatMap((list) => estimateTicker(list, year, today));
}

/**
 * 연간 배당 수익률 (세후) = 올해 확정 배당 + 예상 배당 기준
 * @param afterTaxRate 세후 비율 (일반 계좌 0.846, 연금·ISA 계좌 1)
 */
export function calcAnnualYield(
  holding: Holding,
  dividends: Dividend[],
  afterTaxRate: number = AFTER_TAX_RATE,
  today: Date = new Date(),
): number {
  if (holding.currentPrice === 0) return 0;

  const year = today.getFullYear();
  const tickerDivs = dividends.filter((d) => d.ticker === holding.ticker);
  const annualDividend = [
    ...tickerDivs.filter((d) => yearOf(d) === year),
    ...generateEstimatedDividends(tickerDivs, year, today),
  ].reduce((sum, d) => sum + d.amount, 0);

  return (annualDividend * afterTaxRate / holding.currentPrice) * PERCENT;
}
