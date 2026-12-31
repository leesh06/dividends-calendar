import { formatCurrency } from '../../utils/formatters';
import type { Currency } from '../../types';
import CurrencyToggle from '../common/CurrencyToggle';

interface TotalAssetProps {
  amount: number;
  currency: Currency;
}

/** 홈 맨 위 총 자산 (선택한 계좌 기준). 원화 억 단위도 크게 보이도록 금액이 한 줄을 다 씀 */
export default function TotalAsset({ amount, currency }: TotalAssetProps) {
  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-base font-semibold text-dark-text-secondary">총 자산</h1>
        <CurrencyToggle inline />
      </div>
      <p className="text-[clamp(2.25rem,11.5vw,3rem)] font-extrabold tracking-tighter leading-tight text-dark-text tabular-nums">
        {formatCurrency(amount, currency)}
      </p>
    </section>
  );
}
