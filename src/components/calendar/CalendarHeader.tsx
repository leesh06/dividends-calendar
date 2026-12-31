interface CalendarHeaderProps {
  year: number;
  month: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
}

/** 캘린더 헤더: ◀ 2026년 3월 ▶ */
export default function CalendarHeader({
  year,
  month,
  onPrevMonth,
  onNextMonth,
}: CalendarHeaderProps) {
  return (
    <div className="flex items-center -ml-3">
      <button
        type="button"
        aria-label="이전 달"
        onClick={onPrevMonth}
        className="w-11 h-11 flex items-center justify-center text-dark-text-secondary hover:text-dark-text transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      <h1 className="text-page-title text-dark-text whitespace-nowrap">
        {year}년 {month}월
      </h1>

      <button
        type="button"
        aria-label="다음 달"
        onClick={onNextMonth}
        className="w-11 h-11 flex items-center justify-center text-dark-text-secondary hover:text-dark-text transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}
