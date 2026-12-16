import type { Account, Holding } from '../types';
import { AFTER_TAX_RATE } from './constants';

/** settings 시트에 계좌별 과세이연 여부를 저장하는 키 접두사 (뒤에 accountId) */
export const TAX_DEFERRED_SETTING_PREFIX = 'taxDeferred_';
/** 과세이연 설정값 (Sheets가 'true'/'false'를 불리언으로 바꿔버려서 Y/N 사용) */
export const TAX_DEFERRED_ON = 'Y';
export const TAX_DEFERRED_OFF = 'N';

/** 설정이 없을 때 계좌 이름으로 과세이연 계좌를 추정하는 패턴 */
const TAX_DEFERRED_NAME_PATTERN = /연금|퇴직|IRP|ISA/i;

/** 과세이연 계좌의 세후 비율 (분배금 입금 시 원천징수 없음) */
const TAX_DEFERRED_RATE = 1;

/**
 * 과세이연 계좌(연금저축·IRP·퇴직연금·ISA) 여부
 * - 이런 계좌는 분배금이 입금될 때 세금을 떼지 않음 (인출 시 저율 과세)
 * - 국내 상장 해외주식 ETF의 외국 세금은 공시 분배금에 이미 빠져 있어 따로 뗄 필요 없음
 * - settings에 값이 있으면 그 값, 없으면 계좌 이름으로 추정
 */
export function isTaxDeferredAccount(
  account: Account,
  settings: Record<string, unknown>,
): boolean {
  const saved = settings[TAX_DEFERRED_SETTING_PREFIX + account.accountId];
  if (saved !== undefined && saved !== null && saved !== '') {
    return String(saved).toUpperCase() === TAX_DEFERRED_ON;
  }
  return TAX_DEFERRED_NAME_PATTERN.test(String(account.accountName));
}

/** 계좌별 세후 비율 (accountId → 0.846 또는 1) */
export function buildAfterTaxRateMap(
  accounts: Account[],
  settings: Record<string, unknown>,
): Map<string, number> {
  const map = new Map<string, number>();
  accounts.forEach((a) => {
    map.set(
      a.accountId,
      isTaxDeferredAccount(a, settings) ? TAX_DEFERRED_RATE : AFTER_TAX_RATE,
    );
  });
  return map;
}

/** 계좌의 세후 비율 조회 (모르는 계좌는 일반 과세로 간주) */
export function afterTaxRateOf(rates: Map<string, number>, accountId: string): number {
  return rates.get(accountId) ?? AFTER_TAX_RATE;
}

/**
 * 종목별 "세후 환산 수량" (같은 종목을 여러 계좌에서 보유하면 모두 합산)
 * 주당 배당금 × 이 값 = 세후 배당 합계
 */
export function buildNetQuantityMap(
  holdings: Holding[],
  rates: Map<string, number>,
): Map<string, number> {
  const map = new Map<string, number>();
  holdings.forEach((h) => {
    const net = h.quantity * afterTaxRateOf(rates, h.accountId);
    map.set(h.ticker, (map.get(h.ticker) ?? 0) + net);
  });
  return map;
}
