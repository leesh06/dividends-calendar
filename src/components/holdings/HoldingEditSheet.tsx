import { useState } from 'react';
import { useAccountStore } from '../../stores/accountStore';
import { useDataStore } from '../../stores/dataStore';
import type { HoldingChanges } from '../../stores/dataStore';
import { useSubmit } from '../../hooks/useSubmit';
import { formatNumericInput, isCashTicker, parseNumericInput } from '../../utils/holdings';
import { formatCurrency } from '../../utils/formatters';
import type { Holding } from '../../types';
import BottomSheet from '../common/BottomSheet';
import CashForm from './CashForm';
import { NumberField, SaveButton } from './FormControls';

/** 평균 단가 입력칸에 보여줄 소수점 자릿수 */
const PRICE_DECIMALS = { KRW: 0, USD: 4 } as const;

interface HoldingEditSheetProps {
  holding: Holding;
  onClose: () => void;
}

/** 보유 종목·예수금 수정 창 */
export default function HoldingEditSheet({ holding, onClose }: HoldingEditSheetProps) {
  const accountName = useAccountStore(
    (s) => s.accounts.find((a) => a.accountId === holding.accountId)?.accountName,
  );
  const { isSaving, error, submit } = useSubmit(onClose);
  const isCash = isCashTicker(holding.ticker);

  return (
    <BottomSheet
      title={holding.name}
      subtitle={[
        accountName,
        ...(isCash ? [] : [holding.ticker, `현재가 ${formatCurrency(holding.currentPrice, holding.currency)}`]),
      ].filter(Boolean).join(' · ')}
      locked={isSaving}
      onClose={onClose}
    >
      {isCash ? (
        <CashForm
          accountId={holding.accountId}
          currency={holding.currency}
          isSaving={isSaving}
          submit={submit}
        />
      ) : (
        <StockEditForm holding={holding} isSaving={isSaving} submit={submit} />
      )}
      {error && <p role="alert" className="text-xs text-red-400 mt-3">{error}</p>}
    </BottomSheet>
  );
}

interface StockEditFormProps {
  holding: Holding;
  isSaving: boolean;
  submit: (task: () => Promise<void>, failMessage: string) => Promise<void>;
}

function StockEditForm({ holding, isSaving, submit }: StockEditFormProps) {
  const editHolding = useDataStore((s) => s.editHolding);
  const removeHolding = useDataStore((s) => s.removeHolding);

  const initialQuantity = formatNumericInput(String(holding.quantity));
  const initialPrice = holding.avgPrice > 0
    ? formatNumericInput(String(Number(holding.avgPrice.toFixed(PRICE_DECIMALS[holding.currency]))))
    : '';
  const [quantityText, setQuantityText] = useState(initialQuantity);
  const [priceText, setPriceText] = useState(initialPrice);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const quantity = parseNumericInput(quantityText);
  const isChanged = quantityText !== initialQuantity || priceText !== initialPrice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quantity) return;
    // 손대지 않은 칸은 보내지 않음 (화면에 반올림해 보여준 단가로 덮어쓰지 않도록)
    const changes: HoldingChanges = {};
    if (quantityText !== initialQuantity) changes.quantity = quantity;
    if (priceText !== initialPrice) changes.avgPrice = parseNumericInput(priceText) ?? 0;
    submit(() => editHolding(holding, changes), '저장하지 못했습니다. 다시 시도해주세요.');
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <NumberField label="보유 수량" value={quantityText} onChange={setQuantityText} unit="주" />
        <NumberField
          label="평균 단가"
          value={priceText}
          onChange={setPriceText}
          unit={holding.currency === 'KRW' ? '₩' : '$'}
        />
      </div>
      {quantity === 0 && (
        <p className="text-xs text-dark-text-secondary">모두 팔았다면 아래 "종목 삭제"를 눌러주세요.</p>
      )}
      <SaveButton isSaving={isSaving} disabled={!quantity || !isChanged} />

      {confirmDelete ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConfirmDelete(false)}
            disabled={isSaving}
            className="flex-1 min-h-11 rounded-xl bg-dark-border text-sm text-dark-text-secondary disabled:opacity-40"
          >
            취소
          </button>
          <button
            type="button"
            onClick={() => submit(() => removeHolding(holding), '삭제하지 못했습니다. 다시 시도해주세요.')}
            disabled={isSaving}
            className="flex-1 min-h-11 rounded-xl bg-red-500/20 text-sm font-semibold text-red-400 disabled:opacity-40"
          >
            이 계좌에서 삭제
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmDelete(true)}
          disabled={isSaving}
          className="w-full min-h-11 text-sm text-red-400 disabled:opacity-40"
        >
          종목 삭제 (전량 매도)
        </button>
      )}
    </form>
  );
}
