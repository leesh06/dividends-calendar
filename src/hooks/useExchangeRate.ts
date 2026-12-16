import { useEffect, useCallback } from 'react';
import { fetchExchangeRate } from '../services/exchangeApi';
import { useCurrencyStore } from '../stores/currencyStore';

const FALLBACK_RATE = 1350;

/** 이번 앱 실행에서 환율을 이미 요청했는지 (저장된 환율을 먼저 보여주고 실행당 1회만 갱신) */
let requestedThisSession = false;

interface UseExchangeRateReturn {
  rate: number;
  isLoading: boolean;
  lastUpdated: string | null;
  refresh: () => Promise<void>;
}

export function useExchangeRate(): UseExchangeRateReturn {
  const { rate, isLoading, lastUpdated, setRate, setLoading } =
    useCurrencyStore();

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchExchangeRate();
      setRate(data.rate, data.lastUpdated);
    } catch {
      // 실패 시 기존 환율 유지, 없으면 폴백값 사용
      if (useCurrencyStore.getState().rate === 0) {
        setRate(FALLBACK_RATE, '폴백 환율');
      }
    } finally {
      setLoading(false);
    }
  }, [setRate, setLoading]);

  useEffect(() => {
    if (requestedThisSession) return;
    requestedThisSession = true;
    refresh();
  }, [refresh]);

  return { rate, isLoading, lastUpdated, refresh };
}
