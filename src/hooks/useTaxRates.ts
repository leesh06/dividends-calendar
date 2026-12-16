import { useMemo } from 'react';
import { useAccountStore } from '../stores/accountStore';
import { useDataStore } from '../stores/dataStore';
import { buildAfterTaxRateMap } from '../utils/tax';

/** 계좌별 세후 비율 (연금·ISA 계좌는 1, 일반 계좌는 0.846) */
export function useTaxRates(): Map<string, number> {
  const accounts = useAccountStore((s) => s.accounts);
  const settings = useDataStore((s) => s.settings);

  return useMemo(
    () => buildAfterTaxRateMap(accounts, settings),
    [accounts, settings],
  );
}
