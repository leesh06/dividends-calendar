import { create } from 'zustand';
import {
  deleteHolding,
  fetchDividends,
  getAll,
  getHoldings,
  insertHolding,
  updateQuotes,
  updateSetting,
  upsertHoldings,
} from '../services/sheetsApi';
import type { AllData, HoldingInput } from '../services/sheetsApi';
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

/** 직접 수정할 수 있는 값 */
export type HoldingChanges = Partial<Pick<Holding, 'quantity' | 'avgPrice' | 'currentPrice'>>;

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
  /** 보유 종목·예수금의 수량과 단가 수정 (시트 저장 후 화면 반영, 실패 시 throw) */
  editHolding: (holding: Holding, changes: HoldingChanges) => Promise<void>;
  /** 새 보유 종목·예수금 추가 (저장 후 현재가·배당은 백그라운드로 수집, 실패 시 throw) */
  addHolding: (accountId: string, input: HoldingInput) => Promise<void>;
  /** 보유 종목 삭제 (실패 시 throw) */
  removeHolding: (holding: Holding) => Promise<void>;
  /** 전체 초기화 후 화면 데이터 비우기 */
  clear: () => void;
}

const cached = loadJson<CachedData>(STORAGE_KEYS.DATA);

/** 진행 중인 전체 로딩 (중복 호출 방지) */
let inFlight: Promise<void> | null = null;
/** 진행 중인 현재가 갱신 (중복 호출 방지) */
let quotesInFlight: Promise<void> | null = null;
/** 보유 종목을 직접 고친 횟수 (고치기 전에 출발한 조회 결과가 늦게 도착해 수정 내용을 덮는 것 방지) */
let holdingsRevision = 0;

function isSameHolding(a: Holding, b: Holding): boolean {
  return a.accountId === b.accountId && a.ticker === b.ticker;
}

/** 시트에 적힌 종목코드 원본 (이전 버전이 기기에 저장한 데이터에는 없어서 시트에서 다시 확인) */
async function sheetTickerOf(holding: Holding): Promise<string | number> {
  if (holding.sheetTicker !== undefined) return holding.sheetTicker;
  const found = (await getHoldings(holding.accountId)).find((h) => isSameHolding(h, holding));
  if (found?.sheetTicker === undefined) throw new Error('시트에서 종목을 찾을 수 없습니다.');
  return found.sheetTicker;
}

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
    const revision = holdingsRevision;
    inFlight = getAll()
      .then((data) => {
        useAccountStore.getState().setAccounts(data.accounts);
        const next = toState(data);
        set(revision === holdingsRevision ? next : { ...next, holdings: get().holdings });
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
      .then(async () => {
        const revision = holdingsRevision;
        const holdings = await getHoldings();
        if (revision !== holdingsRevision) return;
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

  editHolding: async (holding, changes) => {
    const sheetTicker = await sheetTickerOf(holding);
    const { name, quantity, avgPrice, currentPrice, currency, market } = { ...holding, ...changes };
    await upsertHoldings(holding.accountId, [
      { ticker: sheetTicker, name, quantity, avgPrice, currentPrice, currency, market },
    ]);
    holdingsRevision++;
    set({
      holdings: get().holdings.map((h) => (
        isSameHolding(h, holding) ? { ...h, ...changes, sheetTicker } : h
      )),
    });
    persist(get());
  },

  addHolding: async (accountId, input) => {
    await insertHolding(accountId, input);
    holdingsRevision++;
    const revision = holdingsRevision;
    try {
      // 새 행의 id와 시트에 저장된 종목코드 형태를 알아야 하므로 시트에서 다시 읽음
      const holdings = await getHoldings();
      if (revision === holdingsRevision) {
        set({ holdings });
        persist(get());
      }
    } catch {
      // 저장은 끝났으므로 실패로 알리지 않고 전체 로딩에 맡김
      get().load();
    }
    if (String(input.ticker).startsWith('CASH')) return;
    Promise.allSettled([updateQuotes(), fetchDividends()]).then(() => get().load());
  },

  removeHolding: async (holding) => {
    const { deleted } = await deleteHolding(holding.accountId, await sheetTickerOf(holding));
    if (deleted === 0) {
      // 첫 요청이 처리된 뒤 재시도된 경우에도 0건 → 시트에 정말 남아 있을 때만 실패로 처리
      const remaining = await getHoldings(holding.accountId);
      if (remaining.some((h) => isSameHolding(h, holding))) throw new Error('종목 삭제 실패');
    }
    holdingsRevision++;
    set({ holdings: get().holdings.filter((h) => !isSameHolding(h, holding)) });
    persist(get());
  },

  clear: () => {
    removeJson(STORAGE_KEYS.DATA);
    set({ holdings: [], dividends: [], settings: {}, lastFetchedAt: null, error: null });
  },
}));
