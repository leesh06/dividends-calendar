import { useState } from 'react';
import { useAccountStore } from '../../stores/accountStore';
import { useDataStore } from '../../stores/dataStore';
import { useSubmit } from '../../hooks/useSubmit';
import { detectMarket, parseNumericInput } from '../../utils/holdings';
import type { Currency } from '../../types';
import BottomSheet from '../common/BottomSheet';
import CashForm from './CashForm';
import { FIELD_CLASS, NumberField, SaveButton, Segmented } from './FormControls';

type AddKind = 'stock' | 'cash';

const ADD_KINDS = [
  { key: 'stock', label: '종목' },
  { key: 'cash', label: '예수금' },
] as const;

const CURRENCIES = [
  { key: 'KRW', label: '원화' },
  { key: 'USD', label: '달러' },
] as const;

interface HoldingAddSheetProps {
  onClose: () => void;
}

/** 새 종목·예수금 추가 창 */
export default function HoldingAddSheet({ onClose }: HoldingAddSheetProps) {
  const { accounts, selectedAccountIds } = useAccountStore();
  const { isSaving, error, submit } = useSubmit(onClose);
  const [kind, setKind] = useState<AddKind>('stock');
  const [accountId, setAccountId] = useState(selectedAccountIds[0] ?? accounts[0]?.accountId ?? '');
  const [currency, setCurrency] = useState<Currency>('KRW');

  return (
    <BottomSheet title="직접 추가" locked={isSaving} onClose={onClose}>
      <div className="space-y-4">
        <Segmented options={ADD_KINDS} value={kind} onChange={setKind} />
        <label className="block">
          <span className="block text-xs text-dark-text-secondary mb-1.5">계좌</span>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className={FIELD_CLASS}
          >
            {accounts.map((a) => (
              <option key={a.accountId} value={a.accountId}>{a.accountName}</option>
            ))}
          </select>
        </label>
        {kind === 'stock' ? (
          <StockAddForm accountId={accountId} isSaving={isSaving} submit={submit} />
        ) : (
          <>
            <Segmented options={CURRENCIES} value={currency} onChange={setCurrency} />
            <CashForm
              key={`${accountId}_${currency}`}
              accountId={accountId}
              currency={currency}
              isSaving={isSaving}
              submit={submit}
            />
          </>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-red-400 mt-3">{error}</p>}
    </BottomSheet>
  );
}

interface StockAddFormProps {
  accountId: string;
  isSaving: boolean;
  submit: (task: () => Promise<void>, failMessage: string) => Promise<void>;
}

function StockAddForm({ accountId, isSaving, submit }: StockAddFormProps) {
  const holdings = useDataStore((s) => s.holdings);
  const addHolding = useDataStore((s) => s.addHolding);
  const [ticker, setTicker] = useState('');
  const [nameText, setNameText] = useState('');
  const [quantityText, setQuantityText] = useState('');
  const [priceText, setPriceText] = useState('');

  const market = detectMarket(ticker);
  const sameTicker = holdings.filter((h) => h.ticker === ticker);
  const isDuplicate = sameTicker.some((h) => h.accountId === accountId);
  // 다른 계좌에 이미 있는 종목이면 이름을 다시 쓰지 않아도 되도록 채움
  const name = nameText.trim() || sameTicker[0]?.name || '';
  const quantity = parseNumericInput(quantityText);
  const price = parseNumericInput(priceText);
  const canSave = Boolean(accountId && market && name && quantity && price) && !isDuplicate;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave || !market || !quantity || !price) return;
    submit(() => addHolding(accountId, {
      ticker,
      name,
      quantity,
      avgPrice: price,
      // 현재가를 받아오기 전까지 매수 단가로 표시
      currentPrice: price,
      currency: market === 'KR' ? 'KRW' : 'USD',
      market,
    }), '추가하지 못했습니다. 다시 시도해주세요.');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block">
        <span className="block text-xs text-dark-text-secondary mb-1.5">종목코드</span>
        <input
          type="text"
          value={ticker}
          onChange={(e) => setTicker(e.target.value.trim().toUpperCase())}
          placeholder="예: 458730 또는 SCHD"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          className={FIELD_CLASS}
        />
        {isDuplicate && (
          <span className="block text-xs text-red-400 mt-1.5">
            이 계좌에 이미 있는 종목입니다. 보유 종목 목록에서 눌러 수량을 고쳐주세요.
          </span>
        )}
      </label>
      <label className="block">
        <span className="block text-xs text-dark-text-secondary mb-1.5">종목 이름</span>
        <input
          type="text"
          value={nameText}
          onChange={(e) => setNameText(e.target.value)}
          placeholder={sameTicker[0]?.name ?? '예: TIGER 미국배당다우존스'}
          className={FIELD_CLASS}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="수량" value={quantityText} onChange={setQuantityText} unit="주" />
        <NumberField
          label="매수 단가"
          value={priceText}
          onChange={setPriceText}
          unit={market === 'US' ? '$' : '₩'}
        />
      </div>
      <SaveButton isSaving={isSaving} disabled={!canSave} label="추가" />
    </form>
  );
}
