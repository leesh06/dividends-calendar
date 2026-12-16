import { useMemo } from 'react';
import { useDataStore } from '../stores/dataStore';
import { useTaxRates } from './useTaxRates';
import { formatDate } from '../utils/formatters';
import { generateEstimatedDividendsForYear } from '../utils/dividendEstimator';
import { afterTaxRateOf } from '../utils/tax';
import type { Dividend, DividendEvent, DividendEventItem, Holding } from '../types';

interface UseDividendsReturn {
  /** 올해 전체 배당 (확정 + 추정), exDate 연도 기준 */
  dividends: Dividend[];
  /** 전체 배당 이력 (수익률 계산용) */
  allDividends: Dividend[];
  /** 캘린더 이벤트 (날짜별 그룹) */
  calendarEvents: Map<string, DividendEvent>;
  /** 보여줄 데이터가 아직 하나도 없는 첫 로딩 중 */
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/** 캘린더에 찍히는 날짜: payDate 우선, 없으면 exDate */
function displayDateOf(div: Dividend): Date {
  return new Date(div.payDate || div.exDate);
}

/** 종목+월 키 (확정 데이터가 있는 달의 추정치를 걸러내는 용도) */
function tickerMonthKey(div: Dividend): string {
  return `${div.ticker}_${new Date(div.exDate).getMonth() + 1}`;
}

/** 확정 데이터가 있는 종목+월은 추정치에서 제외 */
function excludeConfirmed(estimated: Dividend[], actual: Dividend[]): Dividend[] {
  const actualKeys = new Set(actual.map(tickerMonthKey));
  return estimated.filter((d) => !actualKeys.has(tickerMonthKey(d)));
}

/** ticker → 해당 종목을 보유한 계좌별 holding 목록 */
function groupByTicker(holdings: Holding[]): Map<string, Holding[]> {
  const map = new Map<string, Holding[]>();
  holdings.forEach((h) => {
    const list = map.get(h.ticker) || [];
    list.push(h);
    map.set(h.ticker, list);
  });
  return map;
}

/** 배당 1건 × 보유 계좌 1개 → 캘린더 항목 (세후 금액 포함) */
function toEventItem(div: Dividend, h: Holding, rates: Map<string, number>): DividendEventItem {
  const totalAmount = div.amount * h.quantity;
  return {
    ticker: div.ticker,
    name: div.name,
    amount: div.amount,
    totalAmount,
    netAmount: totalAmount * afterTaxRateOf(rates, h.accountId),
    quantity: h.quantity,
    currency: div.currency,
    status: div.status,
    accountId: h.accountId,
  };
}

/** 배당 목록을 날짜별 캘린더 이벤트로 묶기 */
function buildCalendarEvents(
  dividends: Dividend[],
  holdings: Holding[],
  rates: Map<string, number>,
): Map<string, DividendEvent> {
  const holdingMap = groupByTicker(holdings);
  const events = new Map<string, DividendEvent>();

  dividends.forEach((div) => {
    const hList = holdingMap.get(div.ticker);
    if (!hList || !div.exDate) return;

    const date = formatDate(displayDateOf(div));
    const event = events.get(date)
      || { date, dividends: [], totalAmount: 0, currency: div.currency };
    hList.forEach((h) => {
      const item = toEventItem(div, h, rates);
      event.dividends.push(item);
      event.totalAmount += item.totalAmount;
    });
    events.set(date, event);
  });

  return events;
}

export function useDividends(
  accountIds: string[],
  month: Date,
  holdings: Holding[],
): UseDividendsReturn {
  const allDividends = useDataStore((s) => s.dividends);
  const isFetching = useDataStore((s) => s.isLoading);
  const lastFetchedAt = useDataStore((s) => s.lastFetchedAt);
  const error = useDataStore((s) => s.error);
  const load = useDataStore((s) => s.load);
  const rates = useTaxRates();

  const year = month.getFullYear();
  const currentMonth = month.getMonth() + 1;

  // 올해 확정 배당 (exDate 연도 기준 — 홈 화면 월별 집계용)
  const thisYearActual = useMemo(
    () => allDividends.filter((d) => new Date(d.exDate).getFullYear() === year),
    [allDividends, year],
  );

  // 미발표월은 작년 동월 기준 추정 (확정 데이터가 있는 종목+월은 제외)
  const estimated = useMemo(() => {
    const all = generateEstimatedDividendsForYear(
      holdings, allDividends, year, currentMonth,
    );
    return excludeConfirmed(all, thisYearActual);
  }, [thisYearActual, allDividends, holdings, year, currentMonth]);

  const annualDividends = useMemo(
    () => [...thisYearActual, ...estimated],
    [thisYearActual, estimated],
  );

  // 캘린더는 "표시 날짜"의 연도로 고름
  // (exDate가 1월 1일인데 실제 날짜가 전년 12월 말인 배당이 어느 달에도 안 나오던 문제 방지)
  const calendarEvents = useMemo(() => {
    const shown = allDividends.filter((d) => displayDateOf(d).getFullYear() === year);
    const visibleHoldings = holdings.filter(
      (h) => accountIds.length === 0 || accountIds.includes(h.accountId),
    );
    return buildCalendarEvents([...shown, ...estimated], visibleHoldings, rates);
  }, [allDividends, estimated, holdings, accountIds, rates, year]);

  return {
    dividends: annualDividends,
    allDividends,
    calendarEvents,
    isLoading: isFetching && lastFetchedAt === null,
    error,
    refetch: load,
  };
}
