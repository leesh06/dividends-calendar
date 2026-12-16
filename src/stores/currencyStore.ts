import { create } from 'zustand';
import { STORAGE_KEYS, loadJson, saveJson } from '../utils/storage';
import type { Currency } from '../types';

interface CurrencyState {
  /** 현재 표시 통화 */
  currentCurrency: Currency;
  /** USD/KRW 환율 */
  rate: number;
  /** 마지막 환율 갱신 시간 */
  lastUpdated: string | null;
  /** 환율 로딩 중 */
  isLoading: boolean;
  /** 통화 토글 */
  toggleCurrency: () => void;
  /** 통화 설정 */
  setCurrency: (currency: Currency) => void;
  /** 환율 설정 */
  setRate: (rate: number, lastUpdated: string) => void;
  /** 로딩 상태 설정 */
  setLoading: (isLoading: boolean) => void;
}

/** 기기에 저장하는 통화 관련 값 */
interface SavedCurrency {
  currentCurrency: Currency;
  rate: number;
  lastUpdated: string | null;
}

const DEFAULT_CURRENCY: Currency = 'USD';
const saved = loadJson<SavedCurrency>(STORAGE_KEYS.CURRENCY);

/** 표시 통화와 마지막 환율을 기기에 저장 (다음 실행 때 바로 사용) */
function remember(state: CurrencyState): void {
  const data: SavedCurrency = {
    currentCurrency: state.currentCurrency,
    rate: state.rate,
    lastUpdated: state.lastUpdated,
  };
  saveJson(STORAGE_KEYS.CURRENCY, data);
}

export const useCurrencyStore = create<CurrencyState>((set, get) => ({
  currentCurrency: saved?.currentCurrency ?? DEFAULT_CURRENCY,
  rate: saved?.rate ?? 0,
  lastUpdated: saved?.lastUpdated ?? null,
  isLoading: false,

  toggleCurrency: () => {
    set((state) => ({
      currentCurrency: state.currentCurrency === 'KRW' ? 'USD' : 'KRW',
    }));
    remember(get());
  },

  setCurrency: (currency) => {
    set({ currentCurrency: currency });
    remember(get());
  },

  setRate: (rate, lastUpdated) => {
    set({ rate, lastUpdated });
    remember(get());
  },

  setLoading: (isLoading) => set({ isLoading }),
}));
