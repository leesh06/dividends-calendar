import type { Dividend, Holding } from '../types';
import { AFTER_TAX_RATE } from './constants';

const MONTHS_IN_YEAR = 12;

/** 전년도 동월 배당금으로 미발표 배당 추정 */
export function estimateDividend(
  ticker: string,
  targetMonth: number,
  targetYear: number,
  historicalDividends: Dividend[],
): number {
  // 전년도 동월 배당 찾기
  const lastYearDivs = historicalDividends.filter((d) => {
    if (d.ticker !== ticker) return false;
    const date = new Date(d.exDate);
    return (
      date.getMonth() + 1 === targetMonth &&
      date.getFullYear() === targetYear - 1 &&
      d.status === 'actual'
    );
  });

  if (lastYearDivs.length > 0) {
    return lastYearDivs.reduce((sum, d) => sum + d.amount, 0);
  }

  // 작년 동월 데이터가 없으면 배당 없는 달 → 0
  return 0;
}

/** 연간 배당 수익률 계산 (세후)
 * TTM 방식: 올해 각 월에 확정 배당이 있으면 사용, 없으면 작년 동월로 보완
 * @param afterTaxRate 세후 비율 (일반 계좌 0.846, 연금·ISA 계좌 1)
 */
export function calcAnnualYield(
  holding: Holding,
  dividends: Dividend[],
  afterTaxRate: number = AFTER_TAX_RATE,
): number {
  if (holding.currentPrice === 0) return 0;

  const tickerDivs = dividends.filter((d) => d.ticker === holding.ticker);
  if (tickerDivs.length === 0) return 0;

  const now = new Date();
  const thisYear = now.getFullYear();
  const lastYear = thisYear - 1;

  let annualDividend = 0;

  for (let m = 1; m <= MONTHS_IN_YEAR; m++) {
    // 올해 해당 월의 확정 배당
    const thisYearDivs = tickerDivs.filter((d) => {
      const date = new Date(d.exDate);
      return date.getFullYear() === thisYear
        && date.getMonth() + 1 === m
        && d.status === 'actual';
    });

    if (thisYearDivs.length > 0) {
      annualDividend += thisYearDivs.reduce((sum, d) => sum + d.amount, 0);
    } else {
      // 없으면 작년 동월 배당으로 대체
      const lastYearDivs = tickerDivs.filter((d) => {
        const date = new Date(d.exDate);
        return date.getFullYear() === lastYear
          && date.getMonth() + 1 === m
          && d.status === 'actual';
      });
      annualDividend += lastYearDivs.reduce((sum, d) => sum + d.amount, 0);
    }
  }

  const PERCENT = 100;
  return (annualDividend * afterTaxRate / holding.currentPrice) * PERCENT;
}

/** 월별 예상 배당 생성 (미발표 월) - 단일 월 */
export function generateEstimatedDividends(
  holdings: Holding[],
  historicalDividends: Dividend[],
  year: number,
  month: number,
): Dividend[] {
  const estimated: Dividend[] = [];
  const existingTickers = new Set(
    historicalDividends
      .filter((d) => {
        const date = new Date(d.exDate);
        return date.getFullYear() === year && date.getMonth() + 1 === month;
      })
      .map((d) => d.ticker),
  );

  const uniqueTickers = [...new Set(holdings.map((h) => h.ticker))];

  uniqueTickers.forEach((ticker) => {
    if (existingTickers.has(ticker)) return;

    const amount = estimateDividend(ticker, month, year, historicalDividends);
    if (amount === 0) return;

    const holding = holdings.find((h) => h.ticker === ticker);
    if (!holding) return;

    const MID_MONTH = 15;
    estimated.push({
      dividendId: `est_${ticker}_${year}${String(month).padStart(2, '0')}`,
      ticker,
      name: holding.name,
      exDate: `${year}-${String(month).padStart(2, '0')}-${MID_MONTH}`,
      payDate: '',
      amount,
      currency: holding.currency,
      frequency: 'monthly',
      status: 'estimated',
      source: 'finnhub',
      updatedAt: new Date().toISOString(),
    });
  });

  return estimated;
}

/**
 * 연간 예상 배당 생성
 * - 올해 이미 확정 데이터가 있는 월은 건너뜀
 * - 아직 데이터 없는 월은 작년 동월 기준으로 추정
 * @param currentMonth 현재 월 (참고용, 미래 월만 추정하는 게 아니라 데이터 없는 모든 월을 추정)
 */
export function generateEstimatedDividendsForYear(
  holdings: Holding[],
  historicalDividends: Dividend[],
  year: number,
  _currentMonth: number,
): Dividend[] {
  const allEstimated: Dividend[] = [];

  for (let m = 1; m <= MONTHS_IN_YEAR; m++) {
    const monthEstimates = generateEstimatedDividends(
      holdings, historicalDividends, year, m,
    );
    allEstimated.push(...monthEstimates);
  }

  return allEstimated;
}
