import { useMemo } from 'react';
import { useAccountStore } from '../stores/accountStore';
import { useDataStore } from '../stores/dataStore';
import type { Holding } from '../types';

interface UseHoldingsReturn {
  holdings: Holding[];
  allHoldings: Holding[];
  /** 보여줄 데이터가 아직 하나도 없는 첫 로딩 중 (저장된 데이터가 있으면 false) */
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

/** 선택된 계좌의 보유 종목 (데이터는 dataStore에서 앱 전체가 공유 → 탭 이동 시 재요청 없음) */
export function useHoldings(accountIds: string[]): UseHoldingsReturn {
  const rawHoldings = useDataStore((s) => s.holdings);
  const isFetching = useDataStore((s) => s.isLoading);
  const lastFetchedAt = useDataStore((s) => s.lastFetchedAt);
  const error = useDataStore((s) => s.error);
  const load = useDataStore((s) => s.load);
  const accounts = useAccountStore((s) => s.accounts);

  // store에 존재하는 계좌의 홀딩스만 유지 (삭제된 계좌 데이터 자동 제거)
  const allHoldings = useMemo(() => {
    const validAccountIds = new Set(accounts.map((a) => a.accountId));
    return rawHoldings.filter((h) => validAccountIds.has(h.accountId));
  }, [rawHoldings, accounts]);

  // 계좌 필터링은 로컬에서 처리 (GAS 재호출 안 함)
  const holdings = useMemo(
    () => (accountIds.length > 0
      ? allHoldings.filter((h) => accountIds.includes(h.accountId))
      : allHoldings),
    [allHoldings, accountIds],
  );

  return {
    holdings,
    allHoldings,
    isLoading: isFetching && lastFetchedAt === null,
    error,
    refetch: load,
  };
}
