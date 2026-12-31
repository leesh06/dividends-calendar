import { useMemo } from 'react';
import { useAccountStore } from '../../stores/accountStore';
import type { Holding } from '../../types';

interface AccountSelectorProps {
  allHoldings: Holding[];
}

/** 계좌 선택 버튼 (여러 개를 함께 고를 수 있음) */
export default function AccountSelector({ allHoldings }: AccountSelectorProps) {
  const { accounts, selectedAccountIds, toggleAccount, selectAll } = useAccountStore();

  // 보유종목이 있는 계좌만 (전체 holdings 기준, 선택 상태와 무관하게)
  const accountsWithHoldings = useMemo(() => {
    const accountIdsWithData = new Set(allHoldings.map((h) => h.accountId));
    return accounts.filter((a) => accountIdsWithData.has(a.accountId));
  }, [accounts, allHoldings]);

  if (accountsWithHoldings.length <= 1) return null;

  const chips = [
    { key: 'all', label: '전체', active: selectedAccountIds.length === 0, onClick: selectAll },
    ...accountsWithHoldings.map((a) => ({
      key: a.accountId,
      label: a.accountName,
      active: selectedAccountIds.includes(a.accountId),
      onClick: () => toggleAccount(a.accountId),
    })),
  ];

  return (
    <div role="group" aria-label="계좌 선택" className="flex gap-2 overflow-x-auto -mx-4 px-4 scrollbar-none">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          aria-pressed={chip.active}
          onClick={chip.onClick}
          className={`shrink-0 min-h-11 px-4 rounded-full border text-sm font-semibold transition-colors ${
            chip.active
              ? 'bg-accent border-accent text-on-accent'
              : 'border-dark-border text-dark-text-secondary'
          }`}
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
}
