import { formatCurrency, formatPercent, sumAmounts } from '../../utils/formatters';
import type { StatusAmount } from '../../utils/formatters';
import { STATUS_STYLES } from '../../utils/statusStyles';
import type { Currency } from '../../types';
import Card from '../common/Card';
import StatusBreakdown from '../common/StatusBreakdown';

interface SummaryCardProps {
  /** 이번 달 배당 (확정/금액 확인 중/예상별) */
  monthlyBreakdown: StatusAmount[];
  annualDividend: number;
  dividendYield: number;
  currency: Currency;
  monthLabel: string;
}

/** 배당 요약 (이번 달을 크게, 연간·배당률은 아래에) */
export default function SummaryCard({
  monthlyBreakdown, annualDividend, dividendYield, currency, monthLabel,
}: SummaryCardProps) {
  const total = sumAmounts(monthlyBreakdown);
  const metrics = [
    { label: '올해 배당 (세후)', value: formatCurrency(annualDividend, currency) },
    { label: '배당률', value: formatPercent(dividendYield) },
  ];

  return (
    <Card className="space-y-4">
      <div>
        <h2 className="text-[15px] font-semibold text-dark-text-secondary">{monthLabel} 배당 (세후)</h2>
        <p className="text-[2rem] font-extrabold tracking-tighter leading-tight text-dividend tabular-nums">
          {formatCurrency(total, currency)}
        </p>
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

      <dl className="grid grid-cols-2 gap-2 pt-4 border-t border-dark-border">
        {metrics.map((m) => (
          <div key={m.label}>
            <dt className="text-[13px] text-dark-text-muted">{m.label}</dt>
            <dd className="text-lg font-bold text-dividend tabular-nums whitespace-nowrap">{m.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-dark-text-muted break-keep">
        배당락일 기준이라 실제 입금은 다음 달에 될 수도 있어요.
      </p>
    </Card>
  );
}
