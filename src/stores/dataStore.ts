import { create } from 'zustand';
import { getAll, getHoldings, updateQuotes, updateSetting } from '../services/sheetsApi';
import type { AllData } from '../services/sheetsApi';
import { useAccountStore } from './accountStore';
import { GAS_WEB_APP_URL } from '../utils/constants';
import { STORAGE_KEYS, loadJson, saveJson, removeJson } from '../utils/storage';
import type { Account, Dividend, Holding } from '../types';

/** 기기에 저장해 두는 마지막 시트 데이터 */
export interface CachedData {
  accounts: Account[];
  holdings: Holding[];
  dividends: Dividend[];
  settings: Record<string, string>;
  fetchedAt: string;
}

interface DataState {
  /** 전체 보유 종목 (계좌 필터 전) */
  holdings: Holding[];
  /** 전체 배당 이력 (최근 2년) */
  dividends: Dividend[];
  /** settings 시트 값 */
  settings: Record<string, string>;
  /** 네트워크 요청 중 */
  isLoading: boolean;
  /** 마지막 로딩 실패 메시지 */
  error: string | null;
  /** 마지막으로 시트에서 받아온 시각 (ISO). 한 번도 없으면 null */
  lastFetchedAt: string | null;
  /** 시트 전체 데이터 다시 받기 (동시에 여러 번 불러도 요청은 1건) */
  load: () => Promise<void>;
  /** 현재가 갱신 후 보유 종목만 다시 받기 (실패해도 조용히 넘어감) */
  refreshQuotes: () => Promise<void>;
  /** 설정값 변경 (화면 먼저 반영 → 시트 저장, 실패 시 되돌리고 throw) */
  setSetting: (key: string, value: string) => Promise<void>;
  /** 전체 초기화 후 화면 데이터 비우기 */
  clear: () => void;
}

const cached = loadJson<CachedData>(STORAGE_KEYS.DATA);

/** 진행 중인 전체 로딩 (중복 호출 방지) */
let inFlight: Promise<void> | null = null;
/** 진행 중인 현재가 갱신 (중복 호출 방지) */
let quotesInFlight: Promise<void> | null = null;

/** 현재 화면 데이터를 기기에 저장 */
function persist(state: DataState): void {
  if (!state.lastFetchedAt) return;
  const data: CachedData = {
    accounts: useAccountStore.getState().accounts,
    holdings: state.holdings,
    dividends: state.dividends,
    settings: state.settings,
    fetchedAt: state.lastFetchedAt,
  };
  saveJson(STORAGE_KEYS.DATA, data);
}

/** 시트에서 받은 데이터를 스토어 형태로 변환 */
function toState(data: AllData) {
  return {
    holdings: data.holdings,
    dividends: data.dividends,
    settings: data.settings ?? {},
    lastFetchedAt: new Date().toISOString(),
    error: null,
  };
}

export const useDataStore = create<DataState>((set, get) => ({
  holdings: cached?.holdings ?? [],
  dividends: cached?.dividends ?? [],
  settings: cached?.settings ?? {},
  isLoading: false,
  error: null,
  lastFetchedAt: cached?.fetchedAt ?? null,

  load: () => {
    if (!GAS_WEB_APP_URL) return Promise.resolve();
    if (inFlight) return inFlight;

    set({ isLoading: true, error: null });
    inFlight = getAll()
      .then((data) => {
        useAccountStore.getState().setAccounts(data.accounts);
        set(toState(data));
        persist(get());
      })
      .catch((err: unknown) => {
        set({ error: err instanceof Error ? err.message : '데이터 로딩 실패' });
      })
      .finally(() => {
        inFlight = null;
        set({ isLoading: false });
      });
    return inFlight;
  },

  refreshQuotes: () => {
    if (!GAS_WEB_APP_URL || get().holdings.length === 0) return Promise.resolve();
    if (quotesInFlight) return quotesInFlight;

    quotesInFlight = updateQuotes()
      .then(() => getHoldings())
      .then((holdings) => {
        set({ holdings });
        persist(get());
      })
      // 현재가 갱신 실패는 치명적이지 않음 → 기존 가격 유지
      .catch(() => {})
      .finally(() => {
        quotesInFlight = null;
      });
    return quotesInFlight;
  },

  setSetting: async (key, value) => {
    const previous = get().settings;
    set({ settings: { ...previous, [key]: value } });
    persist(get());
    try {
      await updateSetting(key, value);
    } catch (err) {
      set({ settings: previous });
      persist(get());
      throw err;
    }
  },

  clear: () => {
    removeJson(STORAGE_KEYS.DATA);
    set({ holdings: [], dividends: [], settings: {}, lastFetchedAt: null, error: null });
  },
}));
