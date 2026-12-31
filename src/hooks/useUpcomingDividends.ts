import { useMemo } from 'react';
import { useDataStore } from '../stores/dataStore';
import { useCurrency } from './useCurrency';
import { displayDateOf } from './useDividends';
import { formatDate, formatDividendStatus } from '../utils/formatters';
import type { StatusLabel } from '../utils/formatters';
import { generateEstimatedDividends } from '../utils/dividendEstimator';
import { displayName } from '../utils/holdings';
import type { Holding } from '../types';

export interface UpcomingDividend {
  id: string;
  /** 배당락일 (YYYY-MM-DD) */
  date: string;
  name: string;
  /** 세후 합계 (표시 통화 기준) */
  amount: number;
  status: StatusLabel;
}

/**
 * 오늘 이후 가장 가까운 배당 (연말에도 비지 않도록 내년 예상까지 포함)
 * @param netQuantity 종목별 세후 환산 수량
 */
export function useUpcomingDividends(
  holdings: Holding[],
  netQuantity: Map<string, number>,
  limit: number,
): UpcomingDividend[] {
  const allDividends = useDataStore((s) => s.dividends);
  const { convert } = useCurrency();

  return useMemo(() => {
    const now = new Date();
    const today = formatDate(now);
    const names = new Map(holdings.map((h) => [h.ticker, displayName(h.ticker, h.name)]));
    const held = allDividends.filter((d) => names.has(d.ticker));

    return [
      ...held,
      ...generateEstimatedDividends(held, now.getFullYear(), now),
      ...generateEstimatedDividends(held, now.getFullYear() + 1, now),
    ]
      .map((d) => ({ dividend: d, date: formatDate(displayDateOf(d)) }))
      .filter(({ date }) => date >= today)
      .map(({ dividend, date }) => ({
        id: `${dividend.ticker}_${date}`,
        date,
        name: names.get(dividend.ticker) ?? dividend.name,
        amount: convert(dividend.amount * (netQuantity.get(dividend.ticker) ?? 0), dividend.currency),
        status: formatDividendStatus(dividend.status, date, now),
      }))
      .sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount)
      .slice(0, limit);
  }, [allDividends, holdings, netQuantity, convert, limit]);
}
