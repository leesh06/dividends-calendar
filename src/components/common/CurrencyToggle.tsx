import { useCurrencyStore } from '../../stores/currencyStore';
import { Segmented } from '../holdings/FormControls';

const CURRENCIES = [
  { key: 'USD', label: '$' },
  { key: 'KRW', label: '₩' },
] as const;

interface CurrencyToggleProps {
  /** 환율을 버튼 아래 대신 왼쪽에 표시 */
  inline?: boolean;
}

/** 표시 통화 선택 + 현재 환율 */
export default function CurrencyToggle({ inline = false }: CurrencyToggleProps) {
  const { currentCurrency, rate, setCurrency } = useCurrencyStore();

  return (
    <div className={`shrink-0 flex ${inline ? 'flex-row-reverse items-center gap-2.5' : 'flex-col items-end gap-1'}`}>
      <div className="w-24">
        <Segmented options={CURRENCIES} value={currentCurrency} onChange={setCurrency} />
      </div>
      {rate > 0 && (
        <p className="text-xs text-dark-text-muted tabular-nums">
          $1 = ₩{rate.toLocaleString()}
        </p>
      )}
    </div>
  );
}
