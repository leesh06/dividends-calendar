import { formatCurrency } from '../../utils/formatters';
import type { StatusAmount } from '../../utils/formatters';
import { STATUS_STYLES } from '../../utils/statusStyles';
import type { Currency } from '../../types';

interface StatusBreakdownProps {
  items: StatusAmount[];
  currency: Currency;
}

/** 상태별 모양 + 이름 + 금액 */
export default function StatusBreakdown({ items, currency }: StatusBreakdownProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(6.25rem,1fr))] gap-x-2 gap-y-2">
      {items.map((item) => (
        <div key={item.label}>
          <div className="flex items-center gap-1.5">
            <span className={`w-3 h-3 rounded-[3px] ${STATUS_STYLES[item.label]}`} />
            <span className="text-[13px] text-dark-text-secondary">{item.label}</span>
          </div>
          <p className="text-base font-bold text-dark-text tabular-nums">
            {formatCurrency(item.amount, currency)}
          </p>
        </div>
      ))}
    </div>
  );
}
