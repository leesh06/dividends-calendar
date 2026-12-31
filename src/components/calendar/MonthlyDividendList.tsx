import { WEEKDAY_LABELS } from '../../utils/constants';
import type { DividendEvent, DividendStatus } from '../../types';
import Card from '../common/Card';
import DividendRow from './DividendRow';

/** 같은 날 배당이 섞여 있을 때 표시 순서 */
const STATUS_ORDER: DividendStatus[] = ['actual', 'estimated'];

interface MonthlyDividendListProps {
  /** 해당 월 배당 (날짜순) */
  events: DividendEvent[];
}

/** 월간 배당 목록 (날짜는 그날 첫 줄에만 표시) */
export default function MonthlyDividendList({ events }: MonthlyDividendListProps) {
  return (
    <Card className="!py-1 divide-y divide-dark-border">
      {events.map((event) => {
        const d = new Date(event.date);
        const items = STATUS_ORDER.flatMap(
          (status) => event.dividends.filter((div) => div.status === status),
        );
        return (
          <div key={event.date}>
            {items.map((item, idx) => (
              <DividendRow
                key={`${item.ticker}_${item.accountId}_${item.status}`}
                item={item}
                date={event.date}
                leading={(
                  <div className="w-8 shrink-0 text-center">
                    {idx === 0 && (
                      <>
                        <p className="text-lg leading-tight font-extrabold text-dark-text tabular-nums">{d.getDate()}</p>
                        <p className="text-xs text-dark-text-muted">{WEEKDAY_LABELS[d.getDay()]}</p>
                      </>
                    )}
                  </div>
                )}
              />
            ))}
          </div>
        );
      })}
    </Card>
  );
}
