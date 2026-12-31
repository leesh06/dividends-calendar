import type { ReactNode } from 'react';
import { useCurrency } from '../../hooks/useCurrency';
import { formatCurrency, formatDividendStatus, formatNumber } from '../../utils/formatters';
import { displayName } from '../../utils/holdings';
import type { DividendEventItem } from '../../types';

interface DividendRowProps {
  item: DividendEventItem;
  /** 배당락일 (YYYY-MM-DD) */
  date: string;
  /** 왼쪽 칸 (날짜 등) */
  leading?: ReactNode;
}

/** 배당 한 건 (세후 금액은 표시 통화, 주당 배당금은 원래 통화) */
export default function DividendRow({ item, date, leading }: DividendRowProps) {
  const { format } = useCurrency();

  return (
    <div className="flex items-center gap-3.5 min-h-15">
      {leading}
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-semibold text-dark-text truncate">
          {displayName(item.ticker, item.name)}
        </p>
        <p className="text-xs text-dark-text-muted truncate tabular-nums">
          {formatNumber(item.quantity)}주 · 주당 {formatCurrency(item.amount, item.currency)}
        </p>
      </div>
      <div className="text-right shrink-0">
        <p className={`text-[15px] font-bold tabular-nums ${
          item.status === 'actual' ? 'text-dividend' : 'text-dark-text'
        }`}>
          {format(item.netAmount, item.currency)}
        </p>
        <p className="text-xs text-dark-text-secondary">{formatDividendStatus(item.status, date)}</p>
      </div>
    </div>
  );
}
