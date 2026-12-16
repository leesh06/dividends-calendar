import { create } from 'zustand';
import { STORAGE_KEYS, loadJson, saveJson } from '../utils/storage';
import type { Account } from '../types';

interface AccountState {
  /** 전체 계좌 목록 */
  accounts: Account[];
  /** 선택된 계좌 ID 목록 (비어있으면 전체) */
  selectedAccountIds: string[];
  /** 계좌 목록 설정 */
  setAccounts: (accounts: Account[]) => void;
  /** 계좌 선택 토글 */
  toggleAccount: (accountId: string) => void;
  /** 전체 선택 */
  selectAll: () => void;
  /** 계좌 추가 */
  addAccount: (account: Account) => void;
  /** 계좌 삭제 */
  removeAccount: (accountId: string) => void;
}

/** 선택 계좌를 기기에 저장하고 그대로 반환 */
function rememberSelection(ids: string[]): string[] {
  saveJson(STORAGE_KEYS.SELECTED_ACCOUNTS, ids);
  return ids;
}

/** 앱 실행 직후 바로 보여줄 마지막 계좌 목록 (dataStore와 같은 캐시를 읽음) */
const cachedAccounts =
  loadJson<{ accounts?: Account[] }>(STORAGE_KEYS.DATA)?.accounts ?? [];

export const useAccountStore = create<AccountState>((set) => ({
  accounts: cachedAccounts,
  selectedAccountIds: loadJson<string[]>(STORAGE_KEYS.SELECTED_ACCOUNTS) ?? [],

  setAccounts: (accounts) =>
    set((state) => {
      // 삭제된 계좌가 선택 목록에 남아 있으면 아무것도 안 보이게 되므로 정리
      const validIds = new Set(accounts.map((a) => a.accountId));
      const kept = state.selectedAccountIds.filter((id) => validIds.has(id));
      const changed = kept.length !== state.selectedAccountIds.length;
      return {
        accounts,
        selectedAccountIds: changed ? rememberSelection(kept) : state.selectedAccountIds,
      };
    }),

  toggleAccount: (accountId) =>
    set((state) => {
      const allIds = state.accounts.map((a) => a.accountId);
      let ids = state.selectedAccountIds;

      // 전체 선택 상태에서 하나를 끄면 → 나머지만 선택
      if (ids.length === 0) {
        ids = allIds.filter((id) => id !== accountId);
      } else if (ids.includes(accountId)) {
        ids = ids.filter((id) => id !== accountId);
      } else {
        ids = [...ids, accountId];
      }

      // 모두 선택되면 전체 선택 상태(빈 배열)로
      if (ids.length === allIds.length) {
        ids = [];
      }

      return { selectedAccountIds: rememberSelection(ids) };
    }),

  selectAll: () => set({ selectedAccountIds: rememberSelection([]) }),

  addAccount: (account) =>
    set((state) => ({ accounts: [...state.accounts, account] })),

  removeAccount: (accountId) =>
    set((state) => ({
      accounts: state.accounts.filter((a) => a.accountId !== accountId),
      selectedAccountIds: rememberSelection(
        state.selectedAccountIds.filter((id) => id !== accountId),
      ),
    })),
}));
