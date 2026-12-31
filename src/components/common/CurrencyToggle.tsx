import { useCurrencyStore } from '../../stores/currencyStore';
import { Segmented } from '../holdings/FormControls';

const CURRENCIES = [
  { key: 'USD', label: '$' },
  { key: 'KRW', label: '₩' },
] as const;

/** 표시 통화 선택 + 현재 환율 */
export default function CurrencyToggle() {
  const { currentCurrency, rate, setCurrency } = useCurrencyStore();

  return (
    <div className="shrink-0">
      <div className="w-24 ml-auto">
        <Segmented options={CURRENCIES} value={currentCurrency} onChange={setCurrency} />
      </div>
      {rate > 0 && (
        <p className="text-xs text-dark-text-muted text-right tabular-nums mt-1">
          $1 = ₩{rate.toLocaleString()}
        </p>
      )}
    </div>
  );
}
