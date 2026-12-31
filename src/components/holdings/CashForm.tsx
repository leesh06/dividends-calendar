import { useState } from 'react';
import { useDataStore } from '../../stores/dataStore';
import { formatCurrency } from '../../utils/formatters';
import { cashValues, findCash, newCash, parseNumericInput, roundMoney } from '../../utils/holdings';
import type { Currency } from '../../types';
import { NumberField, SaveButton, Segmented } from './FormControls';

type CashMode = 'deposit' | 'withdraw' | 'set';

const CASH_MODES = [
  { key: 'deposit', label: '입금' },
  { key: 'withdraw', label: '출금' },
  { key: 'set', label: '잔액 입력' },
] as const;

const AMOUNT_LABELS: Record<CashMode, string> = {
  deposit: '입금한 금액',
  withdraw: '출금한 금액',
  set: '현재 잔액',
};

interface CashFormProps {
  accountId: string;
  currency: Currency;
  isSaving: boolean;
  submit: (task: () => Promise<void>, failMessage: string) => Promise<void>;
}

/** 입력한 금액을 반영한 새 잔액 (입력이 없거나 0원 입출금이면 null) */
function nextBalance(mode: CashMode, balance: number, amount: number | null, currency: Currency): number | null {
  if (amount === null) return null;
  if (mode === 'set') return roundMoney(amount, currency);
  if (amount === 0) return null;
  return roundMoney(mode === 'deposit' ? balance + amount : balance - amount, currency);
}

/** 예수금 입금·출금·잔액 입력 */
export default function CashForm({ accountId, currency, isSaving, submit }: CashFormProps) {
  const cash = useDataStore((s) => findCash(s.holdings, accountId, currency));
  const editHolding = useDataStore((s) => s.editHolding);
  const addHolding = useDataStore((s) => s.addHolding);
  const [mode, setMode] = useState<CashMode>('deposit');
  const [amountText, setAmountText] = useState('');

  const balance = cash ? cash.avgPrice * cash.quantity : 0;
  const next = nextBalance(mode, balance, parseNumericInput(amountText), currency);
  const isShort = next !== null && next < 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (next === null || isShort) return;
    submit(
      () => (cash
        ? editHolding(cash, cashValues(next))
        : addHolding(accountId, newCash(currency, next))),
      '저장하지 못했습니다. 다시 시도해주세요.',
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Segmented options={CASH_MODES} value={mode} onChange={setMode} />
      <NumberField
        label={AMOUNT_LABELS[mode]}
        value={amountText}
        onChange={setAmountText}
        unit={currency === 'KRW' ? '₩' : '$'}
      />
      <div className="flex items-center justify-between text-sm tabular-nums">
        <span className="text-dark-text-secondary">잔액</span>
        <span className="text-dark-text">
          {formatCurrency(balance, currency)}
          {next !== null && !isShort && (
            <span className="font-bold text-warm"> → {formatCurrency(next, currency)}</span>
          )}
        </span>
      </div>
      {isShort && <p className="text-xs text-red-400">출금액이 현재 잔액보다 큽니다.</p>}
      <SaveButton isSaving={isSaving} disabled={next === null || isShort} />
    </form>
  );
}
