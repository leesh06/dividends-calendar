import type { Currency } from '../../types';

interface DayCellProps {
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  /** 확정 배당 세후 합계 */
  confirmedAmount: number;
  /** 금액 확인 중·예상 배당 세후 합계 */
  unconfirmedAmount: number;
  currency: Currency;
  onClick: () => void;
}

/** 캘린더 개별 날짜 셀 — 도트 + 금액 표시 (확정=노란색, 금액 확인 중·예상=파란색) */
export default function DayCell({
  day,
  isCurrentMonth,
  isToday,
  isSelected,
  confirmedAmount,
  unconfirmedAmount,
  currency,
  onClick,
}: DayCellProps) {
  // 같은 날 확정과 미확정이 섞이면 색을 나눠 각각 표시
  const amounts = [
    { key: 'confirmed', value: confirmedAmount, dot: 'bg-amber-400', text: 'text-amber-400' },
    { key: 'unconfirmed', value: unconfirmedAmount, dot: 'bg-blue-400', text: 'text-blue-400' },
  ].filter((a) => a.value > 0);

  return (
    <button
      onClick={onClick}
      disabled={!isCurrentMonth}
      className={`
        relative flex flex-col items-center pt-1.5 pb-1 min-h-[56px] rounded-xl transition-colors
        ${isCurrentMonth ? 'hover:bg-dark-surface' : 'opacity-20 pointer-events-none'}
        ${isSelected ? 'bg-amber-500/15 ring-1 ring-amber-500/30' : ''}
      `}
    >
      {/* 날짜 숫자 */}
      <span
        className={`text-sm font-semibold mb-1 w-7 h-7 flex items-center justify-center rounded-full ${
          isSelected
            ? 'bg-amber-500 text-white'
            : isToday
              ? 'text-emerald-400 font-bold border border-emerald-400'
              : isCurrentMonth
                ? 'text-dark-text'
                : 'text-dark-text-muted'
        }`}
      >
        {day}
      </span>

      {amounts.length > 0 && (
        <div className="flex gap-0.5 mb-0.5">
          {amounts.map((a) => (
            <div key={a.key} className={`w-1.5 h-1.5 rounded-full ${a.dot}`} />
          ))}
        </div>
      )}

      {/* 금액 (축약) */}
      {amounts.map((a) => (
        <span key={a.key} className={`text-[11px] font-medium leading-tight ${a.text}`}>
          {formatShort(a.value, currency)}
        </span>
      ))}
    </button>
  );
}

/** 금액 축약 표시 */
function formatShort(n: number, currency: Currency): string {
  if (currency === 'USD') {
    if (n >= 1000) return `$${(n / 1000).toFixed(1)}k`;
    if (n >= 1) return `$${Math.round(n)}`;
    return '';
  }
  const TEN_THOUSAND = 10000;
  const THOUSAND = 1000;
  if (n >= TEN_THOUSAND) return `${Math.round(n / TEN_THOUSAND)}만`;
  if (n >= THOUSAND) return `${(n / THOUSAND).toFixed(0)}천`;
  if (n >= 1) return Math.round(n).toString();
  return '';
}
