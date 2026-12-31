import { useState, useCallback, useMemo } from 'react';
import { useAccountStore } from '../stores/accountStore';
import { useHoldings } from '../hooks/useHoldings';
import { useDividends } from '../hooks/useDividends';
import { useExchangeRate } from '../hooks/useExchangeRate';
import { useCurrency } from '../hooks/useCurrency';
import CalendarHeader from '../components/calendar/CalendarHeader';
import CalendarGrid from '../components/calendar/CalendarGrid';
import MonthlyDividendList from '../components/calendar/MonthlyDividendList';
import DayDetailSheet from '../components/calendar/DayDetailSheet';
import CurrencyToggle from '../components/common/CurrencyToggle';
import StatusBreakdown from '../components/common/StatusBreakdown';
import Spinner from '../components/common/Spinner';
import { formatCurrency, formatDividendStatus, sumAmounts, sumByStatusLabel } from '../utils/formatters';

export default function CalendarPage() {
  const { selectedAccountIds } = useAccountStore();
  useExchangeRate(); // 앱을 열 때 환율 갱신
  const { currentCurrency, convert } = useCurrency();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth() + 1;

  const { holdings } = useHoldings(selectedAccountIds);
  const { calendarEvents, isLoading } = useDividends(
    selectedAccountIds, currentDate, holdings,
  );

  /** 이 달의 배당 (날짜순) */
  const monthEvents = useMemo(() => {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    return [...calendarEvents.values()]
      .filter((e) => e.date.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [calendarEvents, year, month]);

  const breakdown = sumByStatusLabel(monthEvents.flatMap((e) => e.dividends.map((d) => ({
    label: formatDividendStatus(d.status, e.date),
    amount: convert(d.netAmount, d.currency),
  }))));
  const monthlyTotal = sumAmounts(breakdown);

  const selectedEvent = selectedDate ? calendarEvents.get(selectedDate) : undefined;

  const handlePrevMonth = useCallback(() => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    setSelectedDate(null);
  }, []);

  const handleNextMonth = useCallback(() => {
    setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    setSelectedDate(null);
  }, []);

  const handleDayClick = useCallback((date: string) => {
    setSelectedDate((prev) => prev === date ? null : date);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="px-4 py-5 space-y-5">
      <div className="flex items-start justify-between">
        <CalendarHeader
          year={year}
          month={month}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
        />
        <CurrencyToggle />
      </div>

      <div className="flex items-baseline justify-between">
        <span className="text-[15px] text-dark-text-secondary whitespace-nowrap">{month}월 배당 (세후)</span>
        <span className="text-[1.75rem] leading-tight font-extrabold tracking-tight text-dividend tabular-nums">
          {formatCurrency(monthlyTotal, currentCurrency)}
        </span>
      </div>

      <CalendarGrid
        year={year}
        month={month}
        events={calendarEvents}
        selectedDate={selectedDate}
        onDayClick={handleDayClick}
      />

      {monthEvents.length > 0 ? (
        <>
          <StatusBreakdown items={breakdown} currency={currentCurrency} />
          <MonthlyDividendList events={monthEvents} />
        </>
      ) : (
        <p className="py-8 text-center text-sm text-dark-text-muted">이 달에는 배당 내역이 없습니다</p>
      )}

      {/* 배당이 있는 날짜를 누르면 상세 시트 */}
      {selectedDate && selectedEvent && (
        <DayDetailSheet
          date={selectedDate}
          event={selectedEvent}
          onClose={() => setSelectedDate(null)}
        />
      )}
    </div>
  );
}
