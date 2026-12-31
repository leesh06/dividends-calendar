import { formatCurrency, formatPercent, sumAmounts } from '../../utils/formatters';
import type { StatusAmount } from '../../utils/formatters';
import { STATUS_STYLES } from '../../utils/statusStyles';
import type { Currency } from '../../types';
import CurrencyToggle from '../common/CurrencyToggle';
import StatusBreakdown from '../common/StatusBreakdown';

interface SummaryCardProps {
  /** 이번 달 배당 (확정/금액 확인 중/예상별) */
  monthlyBreakdown: StatusAmount[];
  annualDividend: number;
  dividendYield: number;
  totalAsset: number;
  currency: Currency;
  monthLabel: string;
}

/** 이보다 긴 금액은 통화 선택 버튼과 겹치지 않게 글씨를 줄임 */
const LONG_AMOUNT_LENGTH = 9;

/** 배당 요약 (이번 달을 크게, 연간·배당률·총 자산은 아래에) */
export default function SummaryCard({
  monthlyBreakdown, annualDividend, dividendYield, totalAsset, currency, monthLabel,
}: SummaryCardProps) {
  const total = sumAmounts(monthlyBreakdown);
  const totalText = formatCurrency(total, currency);
  const metrics = [
    { label: '올해 배당', value: formatCurrency(annualDividend, currency) },
    { label: '배당률', value: formatPercent(dividendYield) },
    { label: '총 자산', value: formatCurrency(totalAsset, currency) },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[15px] font-semibold text-dark-text-secondary">{monthLabel} 배당 (세후)</h1>
          <p className={`font-extrabold tracking-tighter leading-tight text-dividend tabular-nums ${
            totalText.length > LONG_AMOUNT_LENGTH ? 'text-[2rem]' : 'text-[2.75rem]'
          }`}>
            {totalText}
          </p>
        </div>
        <CurrencyToggle />
      </div>

      {total > 0 && (
        <>
          <div className="flex h-3.5 gap-[3px]">
            {monthlyBreakdown.map((item) => (
              <div
                key={item.label}
                className={`rounded min-w-1.5 ${STATUS_STYLES[item.label]}`}
                style={{ flexGrow: item.amount, flexBasis: 0 }}
              />
            ))}
          </div>
          <StatusBreakdown items={monthlyBreakdown} currency={currency} />
        </>
      )}

      <dl className="flex justify-between gap-3 pt-4 border-t border-dark-border">
        {metrics.map((m) => (
          <div key={m.label}>
            <dt className="text-[13px] text-dark-text-muted">{m.label}</dt>
            <dd className="text-base font-bold text-dark-text tabular-nums whitespace-nowrap">{m.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-dark-text-muted">
        배당락일 기준이라 실제 입금은 다음 달에 될 수도 있어요.
      </p>
    </section>
  );
}
