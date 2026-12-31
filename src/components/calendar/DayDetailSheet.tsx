import { useCurrency } from '../../hooks/useCurrency';
import { WEEKDAY_LABELS } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';
import type { DividendEvent } from '../../types';
import BottomSheet from '../common/BottomSheet';
import DividendRow from './DividendRow';

interface DayDetailSheetProps {
  date: string;
  event: DividendEvent;
  onClose: () => void;
}

/** 날짜 터치 시 바텀시트: 해당일 배당 상세 (금액은 세후, 현재 표시 통화 기준) */
export default function DayDetailSheet({ date, event, onClose }: DayDetailSheetProps) {
  const { convert, currentCurrency } = useCurrency();

  const d = new Date(date);
  // 원화·달러 종목이 섞여 있을 수 있어 표시 통화로 환산해서 합산
  const dayTotal = event.dividends.reduce(
    (sum, item) => sum + convert(item.netAmount, item.currency), 0,
  );

  return (
    <BottomSheet
      title={`${d.getMonth() + 1}월 ${d.getDate()}일 ${WEEKDAY_LABELS[d.getDay()]}요일`}
      subtitle={`세후 합계 ${formatCurrency(dayTotal, currentCurrency)}`}
      onClose={onClose}
    >
      <div className="divide-y divide-dark-border">
        {event.dividends.map((item) => (
          <DividendRow key={`${item.ticker}_${item.accountId}_${item.status}`} item={item} date={date} />
        ))}
      </div>
    </BottomSheet>
  );
}
