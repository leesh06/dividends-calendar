import { useState, useCallback } from 'react';
import { useAccountStore } from '../stores/accountStore';
import { useCurrencyStore } from '../stores/currencyStore';
import { useDataStore } from '../stores/dataStore';
import { useExchangeRate } from '../hooks/useExchangeRate';
import { addAccount, fetchDividends, updateQuotes, deleteAccount as deleteAccountApi, resetAll } from '../services/sheetsApi';
import Card from '../components/common/Card';
import Toggle from '../components/common/Toggle';
import {
  isTaxDeferredAccount,
  TAX_DEFERRED_SETTING_PREFIX,
  TAX_DEFERRED_ON,
  TAX_DEFERRED_OFF,
} from '../utils/tax';
import type { Account, Broker, Currency } from '../types';

const BROKER_OPTIONS: Broker[] = ['키움증권', '삼성증권'];
const CURRENCY_OPTIONS: Currency[] = ['USD', 'KRW'];

/** 마지막 데이터 갱신 시각 표시 (예: 12. 16. 오후 09:30) */
function formatFetchedAt(iso: string): string {
  return new Date(iso).toLocaleString('ko-KR', {
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function SettingsPage() {
  const { accounts, addAccount: addToStore, removeAccount, setAccounts } = useAccountStore();
  const { currentCurrency, toggleCurrency } = useCurrencyStore();
  const { rate, lastUpdated, refresh } = useExchangeRate();
  const settings = useDataStore((s) => s.settings);
  const lastFetchedAt = useDataStore((s) => s.lastFetchedAt);
  const loadData = useDataStore((s) => s.load);
  const setSetting = useDataStore((s) => s.setSetting);
  const clearData = useDataStore((s) => s.clear);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newBroker, setNewBroker] = useState<Broker>('키움증권');
  const [newCurrency, setNewCurrency] = useState<Currency>('USD');
  const [accountError, setAccountError] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFetchingDividends, setIsFetchingDividends] = useState(false);
  const [dividendMsg, setDividendMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState('');

  const handleAddAccount = useCallback(async () => {
    if (!newName.trim()) return;
    setAccountError('');
    try {
      const account = await addAccount({
        accountName: newName.trim(),
        broker: newBroker,
        currency: newCurrency,
        isActive: true,
      });
      addToStore(account);
      setNewName('');
      setShowAddForm(false);
    } catch {
      // 시트에 저장 안 된 계좌를 화면에만 추가하면 캡처 저장 때 사라지므로 추가하지 않고 알림
      setAccountError('계좌 추가 실패. 다시 시도해주세요.');
    }
  }, [newName, newBroker, newCurrency, addToStore]);

  const handleDeleteAccount = useCallback(async (accountId: string) => {
    setDeletingId(accountId);
    setAccountError('');
    try {
      await deleteAccountApi(accountId);
      removeAccount(accountId);
      loadData();
    } catch {
      setAccountError('계좌 삭제 실패. 다시 시도해주세요.');
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }, [removeAccount, loadData]);

  /** 연금·ISA 계좌 여부 전환 (배당 세금 계산에 사용) */
  const handleToggleTaxDeferred = useCallback(async (account: Account) => {
    const next = isTaxDeferredAccount(account, settings) ? TAX_DEFERRED_OFF : TAX_DEFERRED_ON;
    setAccountError('');
    try {
      await setSetting(TAX_DEFERRED_SETTING_PREFIX + account.accountId, next);
    } catch {
      setAccountError('설정 저장 실패. 다시 시도해주세요.');
    }
  }, [settings, setSetting]);

  const handleResetAll = useCallback(async () => {
    setIsResetting(true);
    setResetMsg('');
    try {
      await resetAll();
      setAccounts([]);
      clearData();
      setResetMsg('초기화 완료! 캡처 탭에서 새로 업로드하세요.');
    } catch {
      setResetMsg('초기화 실패. 다시 시도해주세요.');
    } finally {
      setIsResetting(false);
      setConfirmReset(false);
    }
  }, [setAccounts, clearData]);

  const handleSync = useCallback(async () => {
    setIsSyncing(true);
    try {
      await Promise.all([refresh(), loadData()]);
    } finally {
      setIsSyncing(false);
    }
  }, [refresh, loadData]);

  const handleFetchDividends = useCallback(async () => {
    setIsFetchingDividends(true);
    setDividendMsg('');
    try {
      await updateQuotes();
      await fetchDividends();
      await loadData();
      setDividendMsg('배당 수집 완료! 홈 탭에서 확인하세요.');
    } catch {
      setDividendMsg('배당 수집 실패. 다시 시도해주세요.');
    } finally {
      setIsFetchingDividends(false);
    }
  }, [loadData]);

  return (
    <div className="px-4 py-5 space-y-4">
      <h1 className="text-page-title text-dark-text">설정</h1>

      {/* 계좌 관리 */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-dark-text-secondary">계좌 관리</h3>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="text-xs text-accent font-medium"
          >
            {showAddForm ? '취소' : '+ 추가'}
          </button>
        </div>

        {showAddForm && (
          <Card className="!p-3 space-y-3 mb-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="계좌 이름 (예: 키움 미국ETF)"
              className="w-full bg-dark-bg text-dark-text text-sm rounded-lg px-3 py-2 border border-dark-border focus:border-accent outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newBroker}
                onChange={(e) => setNewBroker(e.target.value as Broker)}
                className="bg-dark-bg text-dark-text text-sm rounded-lg px-3 py-2 border border-dark-border outline-none"
              >
                {BROKER_OPTIONS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
              <select
                value={newCurrency}
                onChange={(e) => setNewCurrency(e.target.value as Currency)}
                className="bg-dark-bg text-dark-text text-sm rounded-lg px-3 py-2 border border-dark-border outline-none"
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <button
              onClick={handleAddAccount}
              disabled={!newName.trim()}
              className="w-full py-2 rounded-xl bg-accent text-white text-sm font-medium disabled:opacity-50"
            >
              계좌 추가
            </button>
          </Card>
        )}

        {accountError && <p className="text-xs text-red-400 mb-2">{accountError}</p>}

        {accounts.length === 0 ? (
          <Card className="!p-4 text-center">
            <p className="text-sm text-dark-text-muted">등록된 계좌가 없습니다</p>
          </Card>
        ) : (
          <div className="space-y-2">
            {accounts.filter((acc) => acc.accountId && acc.accountName).map((acc) => (
              <Card key={acc.accountId} className="!p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-2 h-2 rounded-full ${acc.broker === '키움증권' ? 'bg-us-stock' : 'bg-kr-stock'}`} />
                    <div>
                      <p className="text-sm font-medium text-dark-text">{acc.accountName}</p>
                      <p className="text-xs text-dark-text-muted">{acc.broker} · {acc.currency}</p>
                    </div>
                  </div>
                  {confirmDeleteId === acc.accountId ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleDeleteAccount(acc.accountId)}
                        disabled={deletingId === acc.accountId}
                        className="text-[11px] px-2 py-0.5 rounded bg-red-500/20 text-red-400 font-medium disabled:opacity-50"
                      >
                        {deletingId === acc.accountId ? '삭제중...' : '확인'}
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[11px] px-2 py-0.5 rounded bg-dark-border/50 text-dark-text-muted font-medium"
                      >
                        취소
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDeleteId(acc.accountId)}
                      className="text-[11px] text-dark-text-muted hover:text-red-400 transition-colors"
                    >
                      삭제
                    </button>
                  )}
                </div>
                <div className="mt-2 pt-2 border-t border-dark-border/40 flex items-center justify-between">
                  <span className="text-xs text-dark-text-muted">연금·ISA 계좌 (배당 세금 미적용)</span>
                  <Toggle
                    active={isTaxDeferredAccount(acc, settings)}
                    onToggle={() => handleToggleTaxDeferred(acc)}
                    size="sm"
                  />
                </div>
              </Card>
            ))}
            <p className="text-[10px] text-dark-text-muted px-1">
              연금·ISA 계좌는 분배금 입금 시 세금을 떼지 않는 것으로 계산하고, 나머지 계좌는 15.4%를 적용합니다.
            </p>
          </div>
        )}
      </div>

      {/* 전체 초기화 */}
      <Card className="!p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-dark-text">전체 초기화</p>
            <p className="text-xs text-dark-text-muted">
              모든 계좌·보유종목 삭제 + 시트 빈 행 정리
            </p>
            {resetMsg && (
              <p className={`text-xs mt-1 ${resetMsg.includes('완료') ? 'text-green-400' : 'text-red-400'}`}>
                {resetMsg}
              </p>
            )}
          </div>
          {confirmReset ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleResetAll}
                disabled={isResetting}
                className="text-[11px] px-2.5 py-1 rounded bg-red-500/20 text-red-400 font-medium disabled:opacity-50"
              >
                {isResetting ? '처리중...' : '확인'}
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="text-[11px] px-2.5 py-1 rounded bg-dark-border/50 text-dark-text-muted font-medium"
              >
                취소
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="px-3 py-1.5 rounded-lg bg-red-500/10 text-xs text-red-400 font-medium hover:bg-red-500/20 transition-colors shrink-0"
            >
              초기화
            </button>
          )}
        </div>
      </Card>

      {/* 통화 설정 */}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-dark-text">표시 통화</p>
            <p className="text-xs text-dark-text-muted">
              현재: {currentCurrency === 'KRW' ? '원화 (KRW)' : '달러 (USD)'}
            </p>
          </div>
          <Toggle
            active={currentCurrency === 'USD'}
            onToggle={toggleCurrency}
            label="USD"
            size="sm"
          />
        </div>
      </Card>

      {/* 동기화 상태 */}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-dark-text">동기화</p>
            <p className="text-xs text-dark-text-muted">
              환율: {rate > 0 ? `1 USD = ${rate.toFixed(2)} KRW` : '미동기화'}
            </p>
            {lastUpdated && (
              <p className="text-[10px] text-dark-text-muted mt-0.5">
                환율 갱신: {lastUpdated}
              </p>
            )}
            {lastFetchedAt && (
              <p className="text-[10px] text-dark-text-muted mt-0.5">
                데이터 갱신: {formatFetchedAt(lastFetchedAt)}
              </p>
            )}
          </div>
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="px-3 py-1.5 rounded-lg bg-dark-border text-xs text-dark-text-secondary hover:text-dark-text transition-colors disabled:opacity-50"
          >
            {isSyncing ? '동기화 중...' : '새로고침'}
          </button>
        </div>
      </Card>

      {/* 배당 수집 */}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-dark-text">배당 수집</p>
            <p className="text-xs text-dark-text-muted">
              Yahoo Finance에서 배당 데이터를 가져옵니다
            </p>
            {dividendMsg && (
              <p className={`text-xs mt-1 ${dividendMsg.includes('완료') ? 'text-green-400' : 'text-red-400'}`}>
                {dividendMsg}
              </p>
            )}
          </div>
          <button
            onClick={handleFetchDividends}
            disabled={isFetchingDividends}
            className="px-3 py-1.5 rounded-lg bg-dark-border text-xs text-dark-text-secondary hover:text-dark-text transition-colors disabled:opacity-50"
          >
            {isFetchingDividends ? '수집 중...' : '수집하기'}
          </button>
        </div>
      </Card>

      {/* 앱 정보 */}
      <Card className="!p-3 text-center">
        <p className="text-xs text-dark-text-muted">배당 캘린더 v0.1.0</p>
      </Card>
    </div>
  );
}
