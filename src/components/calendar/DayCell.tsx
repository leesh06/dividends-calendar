import { formatShortAmount, STATUS_LABELS } from '../../utils/formatters';
import type { StatusAmount, StatusLabel } from '../../utils/formatters';
import { STATUS_STYLES } from '../../utils/statusStyles';
import type { Currency } from '../../types';

interface DayCellProps {
  day: number;
  isToday: boolean;
  isSelected: boolean;
  /** 그날 배당 세후 합계 (상태별) */
  amounts: StatusAmount[];
  currency: Currency;
  onClick: () => void;
}

/** 채운 배경 위에서만 어두운 글자 */
function amountTextColor(label: StatusLabel): string {
  return label === STATUS_LABELS.actual ? 'text-on-accent' : 'text-dividend';
}

/** 캘린더 날짜 칸 (금액 칸의 모양으로 확정·금액 확인 중·예상 구분) */
export default function DayCell({ day, isToday, isSelected, amounts, currency, onClick }: DayCellProps) {
  const hasDividend = amounts.length > 0;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!hasDividend}
      className={`flex flex-col items-center gap-1 min-h-14 rounded-lg ${
        isSelected ? 'bg-dark-surface' : ''
      }`}
    >
      <span
        className={`w-6 h-6 flex items-center justify-center rounded-full text-sm ${
          isToday
            ? 'bg-accent text-on-accent font-extrabold'
            : hasDividend
              ? 'text-dark-text font-semibold'
              : 'text-dark-text-secondary font-medium'
        }`}
      >
        {day}
      </span>
      {amounts.map((a) => (
        <span
          key={a.label}
          className={`w-full h-6 flex items-center justify-center rounded-md text-[13px] font-bold tracking-tight whitespace-nowrap tabular-nums ${
            STATUS_STYLES[a.label]} ${amountTextColor(a.label)}`}
        >
          {currency === 'USD' && a.amount >= 1 && '$'}
          {formatShortAmount(a.amount, currency)}
        </span>
      ))}
    </button>
  );
}
