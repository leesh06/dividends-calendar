import { formatCurrency, formatDate } from '../../utils/formatters';
import { WEEKDAY_LABELS } from '../../utils/constants';
import type { UpcomingDividend } from '../../hooks/useUpcomingDividends';
import type { Currency } from '../../types';
import Card from '../common/Card';

const DAY_MS = 24 * 60 * 60 * 1000;

/** 오늘부터 며칠 뒤인지 */
function formatDaysLeft(date: string, today: string): string {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / DAY_MS);
  if (days === 0) return '오늘';
  return days === 1 ? '내일' : `${days}일 뒤`;
}

interface UpcomingDividendsProps {
  items: UpcomingDividend[];
  currency: Currency;
}

/** 다음 배당 일정 */
export default function UpcomingDividends({ items, currency }: UpcomingDividendsProps) {
  const today = formatDate(new Date());

  return (
    <section>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-section-heading">다음 배당</h2>
        <span className="text-[13px] text-dark-text-secondary">배당락일 기준</span>
      </div>
      <Card className="!py-1 divide-y divide-dark-border">
        {items.map((item) => {
          const d = new Date(item.date);
          return (
            <div key={item.id} className="flex items-center gap-3.5 min-h-15">
              <div className="w-11 shrink-0 text-center">
                <p className="text-lg leading-tight font-extrabold text-dark-text tabular-nums">{d.getDate()}</p>
                <p className="text-xs text-dark-text-muted">
                  {d.getMonth() + 1}월 {WEEKDAY_LABELS[d.getDay()]}
                </p>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] font-semibold text-dark-text truncate">{item.name}</p>
                <p className="text-xs text-dark-text-muted">
                  {formatDaysLeft(item.date, today)} · {item.status}
                </p>
              </div>
              <p className="text-base font-bold text-dark-text tabular-nums">
                {formatCurrency(item.amount, currency)}
              </p>
            </div>
          );
        })}
      </Card>
    </section>
  );
}
