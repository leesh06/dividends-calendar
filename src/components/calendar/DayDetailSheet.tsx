import { useCurrency } from '../../hooks/useCurrency';
import { formatCurrency, formatDividendStatus } from '../../utils/formatters';
import Badge from '../common/Badge';
import type { DividendEvent } from '../../types';

interface DayDetailSheetProps {
  date: string;
  event: DividendEvent;
  onClose: () => void;
}

/** 날짜 터치 시 바텀시트: 해당일 배당 상세 (금액은 세후, 현재 표시 통화 기준) */
export default function DayDetailSheet({ date, event, onClose }: DayDetailSheetProps) {
  const { format, convert, currentCurrency } = useCurrency();

  const d = new Date(date);
  const dateLabel = `${d.getMonth() + 1}월 ${d.getDate()}일`;
  // 원화·달러 종목이 섞여 있을 수 있어 표시 통화로 환산해서 합산
  const dayTotal = event.dividends.reduce(
    (sum, item) => sum + convert(item.netAmount, item.currency), 0,
  );

  return (
    <>
      {/* 배경 오버레이 */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />

      {/* 바텀시트 */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] max-h-[75vh] overflow-y-auto bg-dark-surface rounded-t-2xl z-50 pb-20 animate-slide-up">
        {/* 핸들 바 */}
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="w-full flex justify-center py-3"
        >
          <div className="w-10 h-1 rounded-full bg-dark-border" />
        </button>

        <div className="px-5 pb-4">
          {/* 날짜 + 총액 */}
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-dark-text">{dateLabel}</h3>
            <div className="text-right">
              <p className="text-base font-bold text-accent tabular-nums">
                {formatCurrency(dayTotal, currentCurrency)}
              </p>
              <p className="text-[10px] text-dark-text-muted">세후</p>
            </div>
          </div>

          {/* 배당 목록 */}
          <div className="space-y-3">
            {event.dividends.map((item, idx) => {
              const market = item.currency === 'USD' ? 'US' : 'KR';

              return (
                <div
                  key={idx}
                  className="flex items-center justify-between py-2 border-b border-dark-border last:border-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Badge market={market} status={item.status} label={market} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-dark-text truncate">{item.name}</p>
                      <p className="text-xs text-dark-text-muted tabular-nums">
                        {item.quantity}주 x {formatCurrency(item.amount, item.currency)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <p className="text-sm font-medium text-dark-text tabular-nums">
                      {format(item.netAmount, item.currency)}
                    </p>
                    <p className="text-[10px] text-dark-text-muted">
                      {formatDividendStatus(item.status, date)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
