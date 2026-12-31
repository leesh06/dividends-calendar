import { useState, useMemo } from 'react';
import { useCurrency } from '../../hooks/useCurrency';
import { formatNumber, formatPercent } from '../../utils/formatters';
import type { Holding, Dividend } from '../../types';
import { calcAnnualYield } from '../../utils/dividendEstimator';
import { useTaxRates } from '../../hooks/useTaxRates';
import { afterTaxRateOf } from '../../utils/tax';
import { displayName, isCashTicker } from '../../utils/holdings';
import { useAccountStore } from '../../stores/accountStore';
import Card from '../common/Card';
import HoldingEditSheet from '../holdings/HoldingEditSheet';
import HoldingAddSheet from '../holdings/HoldingAddSheet';

interface HoldingsListProps {
  holdings: Holding[];
  dividends: Dividend[];
}

type SortMode = 'value' | 'yield';

const SORT_LABELS: Record<SortMode, string> = {
  value: '평가금액순',
  yield: '배당률순',
};

/** 접었을 때 보여줄 종목 수 */
const COLLAPSED_COUNT = 5;
const PERCENT = 100;

/** 보유 종목 목록 (막대는 전체 자산에서 차지하는 비중) */
export default function HoldingsList({ holdings, dividends }: HoldingsListProps) {
  const { format, convert } = useCurrency();
  const [sortMode, setSortMode] = useState<SortMode>('value');
  const rates = useTaxRates();
  const accounts = useAccountStore((s) => s.accounts);
  const [editing, setEditing] = useState<Holding | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  /** 같은 종목이 여러 계좌에 있으면 어느 계좌 것인지 구분할 이름 */
  const accountNameMap = useMemo(() => {
    const names = new Map(accounts.map((a) => [a.accountId, a.accountName]));
    const counts = new Map<string, number>();
    holdings.forEach((h) => counts.set(h.ticker, (counts.get(h.ticker) ?? 0) + 1));
    return new Map(
      holdings
        .filter((h) => (counts.get(h.ticker) ?? 0) > 1)
        .map((h) => [h.holdingId, names.get(h.accountId) ?? '']),
    );
  }, [holdings, accounts]);

  /** 이름 아래 작은 줄: 수량 · 비중 · (필요하면) 계좌 이름 */
  function describe(h: Holding, weight: number): string {
    const parts = [
      ...(isCashTicker(h.ticker) ? [] : [`${formatNumber(h.quantity)}주`]),
      `비중 ${weight.toFixed(1)}%`,
    ];
    const accountName = accountNameMap.get(h.holdingId);
    return (accountName ? [...parts, accountName] : parts).join(' · ');
  }

  // 종목별 수익률 미리 계산 (정렬용)
  const yieldMap = useMemo(() => {
    const map = new Map<string, number>();
    holdings.forEach((h) => {
      map.set(h.holdingId, calcAnnualYield(h, dividends, afterTaxRateOf(rates, h.accountId)));
    });
    return map;
  }, [holdings, dividends, rates]);

  // 정렬 적용
  const sortedHoldings = useMemo(() => {
    const sorted = [...holdings];
    if (sortMode === 'value') {
      sorted.sort((a, b) =>
        convert(b.currentPrice * b.quantity, b.currency)
        - convert(a.currentPrice * a.quantity, a.currency),
      );
    } else {
      sorted.sort((a, b) =>
        (yieldMap.get(b.holdingId) || 0) - (yieldMap.get(a.holdingId) || 0),
      );
    }
    return sorted;
  }, [holdings, sortMode, yieldMap, convert]);

  if (accounts.length === 0) return null;

  const totalValue = holdings.reduce(
    (sum, h) => sum + convert(h.currentPrice * h.quantity, h.currency), 0,
  );
  const visibleHoldings = isExpanded ? sortedHoldings : sortedHoldings.slice(0, COLLAPSED_COUNT);
  const nextSort = SORT_LABELS[sortMode === 'value' ? 'yield' : 'value'];

  return (
    <section>
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-section-heading">보유 종목</h2>
        <div className="flex items-center">
          {holdings.length > 1 && (
            <button
              type="button"
              onClick={() => setSortMode(sortMode === 'value' ? 'yield' : 'value')}
              aria-label={`${SORT_LABELS[sortMode]} 정렬 중, ${nextSort}으로 바꾸기`}
              className="flex items-center gap-1 min-h-11 px-3 text-sm font-medium text-dark-text-secondary"
            >
              {SORT_LABELS[sortMode]}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 4v16m0 0l-3-3m3 3l3-3M16 20V4m0 0l-3 3m3-3l3 3" />
              </svg>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="min-h-11 pl-3 text-sm font-semibold text-dark-text"
          >
            + 추가
          </button>
        </div>
      </div>

      {holdings.length > 0 && (
        <Card className="!py-1 divide-y divide-dark-border">
          {visibleHoldings.map((holding) => {
            const weight = totalValue > 0
              ? (convert(holding.currentPrice * holding.quantity, holding.currency) / totalValue) * PERCENT
              : 0;
            const yieldRate = yieldMap.get(holding.holdingId) || 0;

            return (
              <button
                type="button"
                key={holding.holdingId}
                onClick={() => setEditing(holding)}
                aria-label={`${holding.name} 수정`}
                className="block w-full text-left pt-2.5 pb-3"
              >
                <div className="flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold text-dark-text truncate">
                      {displayName(holding.ticker, holding.name)}
                    </p>
                    <p className="text-xs text-dark-text-muted truncate tabular-nums">
                      {describe(holding, weight)}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="text-[15px] font-bold text-dark-text">
                      {format(holding.currentPrice * holding.quantity, holding.currency)}
                    </p>
                    {yieldRate > 0 && (
                      <p className="text-xs font-semibold text-dividend">배당률 {formatPercent(yieldRate)}</p>
                    )}
                  </div>
                </div>
                <div className="mt-2 h-1 rounded-full bg-dark-border" aria-hidden="true">
                  <div className="h-full rounded-full bg-dark-text-secondary" style={{ width: `${weight}%` }} />
                </div>
              </button>
            );
          })}
          {sortedHoldings.length > COLLAPSED_COUNT && (
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full min-h-12 text-sm font-semibold text-dark-text"
            >
              {isExpanded ? '접기' : `전체 ${sortedHoldings.length}개 보기`}
            </button>
          )}
        </Card>
      )}

      {editing && <HoldingEditSheet holding={editing} onClose={() => setEditing(null)} />}
      {isAdding && <HoldingAddSheet onClose={() => setIsAdding(false)} />}
    </section>
  );
}
