import DayCell from './DayCell';
import { WEEKDAY_LABELS } from '../../utils/constants';
import { formatDate, formatDividendStatus, sumByStatusLabel } from '../../utils/formatters';
import { useCurrency } from '../../hooks/useCurrency';
import type { DividendEvent } from '../../types';

interface CalendarGridProps {
  year: number;
  month: number;
  events: Map<string, DividendEvent>;
  selectedDate: string | null;
  onDayClick: (date: string) => void;
}

/** 7열 캘린더 그리드 */
export default function CalendarGrid({
  year,
  month,
  events,
  selectedDate,
  onDayClick,
}: CalendarGridProps) {
  const today = formatDate(new Date());
  const { convert, currentCurrency } = useCurrency();

  const blankCount = new Date(year, month - 1, 1).getDay();
  const daysInMonth = new Date(year, month, 0).getDate();

  return (
    <div className="grid grid-cols-7 gap-x-1 gap-y-1.5">
      {WEEKDAY_LABELS.map((label) => (
        <div key={label} className="text-center text-xs font-medium text-dark-text-muted">
          {label}
        </div>
      ))}
      {Array.from({ length: blankCount }, (_, i) => <div key={`blank_${i}`} />)}
      {Array.from({ length: daysInMonth }, (_, i) => {
        const date = formatDate(new Date(year, month - 1, i + 1));
        // 상태별 세후 금액 (표시 통화 기준, 아래 목록과 같은 기준)
        const amounts = sumByStatusLabel((events.get(date)?.dividends ?? []).map((d) => ({
          label: formatDividendStatus(d.status, date),
          amount: convert(d.netAmount, d.currency),
        })));
        return (
          <DayCell
            key={date}
            day={i + 1}
            isToday={date === today}
            isSelected={selectedDate === date}
            amounts={amounts}
            currency={currentCurrency}
            onClick={() => onDayClick(date)}
          />
        );
      })}
    </div>
  );
}
