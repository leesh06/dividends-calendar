import Card from '../common/Card';
import { formatCurrency, formatPercent, STATUS_LABELS } from '../../utils/formatters';
import type { StatusAmount } from '../../utils/formatters';
import type { Currency } from '../../types';

interface SummaryCardProps {
  /** 이번 달 배당 (확정/금액 확인 중/예상별) */
  monthlyBreakdown: StatusAmount[];
  annualDividend: number;
  dividendYield: number;
  currency: Currency;
  monthLabel: string;
  /** 일부 계좌만 선택했을 때 표시할 계좌 이름 */
  accountLabel: string | null;
  onToggleCurrency: () => void;
}

const PERCENT = 100;

/** 확정은 진하게, 나머지는 연하게 (월별 차트와 같은 규칙) */
function segmentColor(label: string): string {
  return label === STATUS_LABELS.actual ? 'bg-accent' : 'bg-accent/35';
}

/** 확정/확인 중 비율 막대 + 금액 */
function StatusBreakdown({ items, total, currency }: {
  items: StatusAmount[];
  total: number;
  currency: Currency;
}) {
  if (total <= 0) return null;
  return (
    <div className="mt-3">
      <div className="flex h-2 gap-0.5 rounded-full overflow-hidden">
        {items.map((item) => (
          <div
            key={item.label}
            className={segmentColor(item.label)}
            style={{ width: `${(item.amount / total) * PERCENT}%` }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-xs">
            <span className={`w-2 h-2 rounded-full ${segmentColor(item.label)}`} />
            <span className="text-dark-text-secondary">{item.label}</span>
            <span className="font-semibold text-dark-text tabular-nums">
              {formatCurrency(item.amount, currency)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 하단 보조 지표 (연간 배당, 배당률) */
function SubMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-dark-text-muted">{label}</p>
      <p className="text-money-md text-dark-text mt-0.5">{value}</p>
    </div>
  );
}

/** 배당 요약 카드 (이번 달을 크게, 연간·배당률은 아래에) */
export default function SummaryCard({
  monthlyBreakdown, annualDividend, dividendYield,
  currency, monthLabel, accountLabel, onToggleCurrency,
}: SummaryCardProps) {
  const total = monthlyBreakdown.reduce((sum, item) => sum + item.amount, 0);

  return (
    <Card className="bg-gradient-to-br from-accent/10 to-transparent">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-section-heading mb-1">
            {monthLabel} 배당 (세후){accountLabel && ` · ${accountLabel}`}
          </p>
          <p className="text-money-lg text-accent-light">{formatCurrency(total, currency)}</p>
        </div>
        <button
          onClick={onToggleCurrency}
          className="px-4 py-2 rounded-xl bg-dark-bg/60 border border-dark-border text-xs font-bold text-dark-text-secondary hover:text-dark-text transition-colors"
        >
          {currency}
        </button>
      </div>
      <StatusBreakdown items={monthlyBreakdown} total={total} currency={currency} />
      <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-dark-border/60">
        <SubMetric label="연간 배당" value={formatCurrency(annualDividend, currency)} />
        <SubMetric label="배당률" value={formatPercent(dividendYield)} />
      </div>
      <p className="text-[11px] text-dark-text-muted mt-3">
        배당락일 기준이에요. 실제 입금은 며칠 늦어 다음 달에 들어올 수 있어요.
      </p>
    </Card>
  );
}
