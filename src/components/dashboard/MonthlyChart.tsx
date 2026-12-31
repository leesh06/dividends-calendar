import { useState } from 'react';
import { MONTH_LABELS } from '../../utils/constants';
import { formatCurrency, formatShortAmount, sumAmounts } from '../../utils/formatters';
import type { StatusAmount } from '../../utils/formatters';
import { STATUS_STYLES } from '../../utils/statusStyles';
import type { Currency } from '../../types';

export interface MonthlyDividendData {
  month: number;
  /** 확정 → 금액 확인 중 → 예상 순 */
  items: StatusAmount[];
}

interface MonthlyChartProps {
  data: MonthlyDividendData[];
  year: number;
  currentMonth: number;
  currency: Currency;
}

/** 가장 긴 막대 높이 (px) */
const MAX_BAR_HEIGHT = 112;
/** 막대 위 금액과 아래 달 숫자가 차지하는 높이 (px) */
const LABEL_HEIGHT = 48;

const TEN_THOUSAND = 10000;
/** 이 값(만원) 이상이면 소수점 생략 */
const WHOLE_MAN = 10;

/** 막대 위 금액: 칸이 좁아 원화는 만원 단위 숫자만 표시 */
function formatBarAmount(amount: number, currency: Currency): string {
  if (currency === 'USD') return formatShortAmount(amount, currency);
  if (amount < 1) return '';
  const man = amount / TEN_THOUSAND;
  return String(man >= WHOLE_MAN ? Math.round(man) : Number(man.toFixed(1)));
}

/** 월별 배당금 막대 차트 (달을 누르면 아래에 상세 금액 표시) */
export default function MonthlyChart({ data, year, currentMonth, currency }: MonthlyChartProps) {
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const max = Math.max(...data.map((d) => sumAmounts(d.items)), 1);
  const selected = data[selectedMonth - 1];

  return (
    <section>
      <div className="flex items-baseline justify-between mb-2">
        <h2 className="text-section-heading">월별 배당금</h2>
        <span className="text-[13px] text-dark-text-secondary">{year}년 · 단위 {currency === 'KRW' ? '만원' : '달러'}</span>
      </div>

      <div className="grid grid-cols-12">
        {data.map((d) => {
          const total = sumAmounts(d.items);
          const isSelected = d.month === selectedMonth;
          return (
            <button
              key={d.month}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${MONTH_LABELS[d.month - 1]} ${formatCurrency(total, currency)}`}
              onClick={() => setSelectedMonth(d.month)}
              className={`flex flex-col justify-end gap-1 pt-1 rounded-lg ${isSelected ? 'bg-dark-surface' : ''}`}
              style={{ minHeight: MAX_BAR_HEIGHT + LABEL_HEIGHT }}
            >
              <span className={`text-[11px] text-center tracking-tighter whitespace-nowrap tabular-nums ${
                isSelected ? 'font-bold text-dark-text' : 'text-dark-text-secondary'
              }`}>
                {formatBarAmount(total, currency)}
              </span>
              <span className="flex flex-col-reverse gap-0.5 px-[3px]">
                {d.items.map((item) => (
                  <span
                    key={item.label}
                    className={`block rounded ${STATUS_STYLES[item.label]}`}
                    style={{ height: (item.amount / max) * MAX_BAR_HEIGHT }}
                  />
                ))}
              </span>
              <span className={`text-xs text-center leading-5 ${
                isSelected ? 'font-bold text-dark-text' : 'text-dark-text-muted'
              }`}>
                {d.month}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-[13px] tabular-nums">
        <span className="font-bold text-dark-text">{MONTH_LABELS[selectedMonth - 1]}</span>
        {selected.items.map((item) => (
          <span key={item.label} className="flex items-center gap-1.5 text-dark-text-secondary">
            <span className={`w-3 h-3 rounded-[3px] ${STATUS_STYLES[item.label]}`} />
            {item.label} {formatCurrency(item.amount, currency)}
          </span>
        ))}
        {selected.items.length === 0 && <span className="text-dark-text-muted">배당 없음</span>}
      </div>
    </section>
  );
}
