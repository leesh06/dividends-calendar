import { describe, expect, it } from 'vitest';
import type { Account, Holding } from '../types';
import { buildAfterTaxRateMap, buildNetQuantityMap, isTaxDeferredAccount } from './tax';

const account = (accountId: string, accountName: string) => ({ accountId, accountName }) as Account;
const holding = (accountId: string, ticker: string, quantity: number) =>
  ({ accountId, ticker, quantity }) as Holding;

describe('계좌별 세금', () => {
  it.each([['삼성 연금저축', true], ['퇴직연금', true], ['중개형 ISA', true], ['키움 미국ETF', false]])(
    '계좌 이름 "%s"의 세금 미적용 여부는 %s', (name, expected) => {
      expect(isTaxDeferredAccount(account('a', name), {})).toBe(expected);
    },
  );

  it('설정 탭에서 고른 값이 계좌 이름보다 우선한다', () => {
    expect(isTaxDeferredAccount(account('a', '연금저축'), { taxDeferred_a: 'N' })).toBe(false);
    expect(isTaxDeferredAccount(account('a', '일반'), { taxDeferred_a: 'Y' })).toBe(true);
  });

  it('같은 종목을 여러 계좌에서 보유하면 계좌별 세율로 합산한다', () => {
    const rates = buildAfterTaxRateMap([account('a', '일반'), account('b', 'ISA')], {});
    const net = buildNetQuantityMap([holding('a', 'SCHD', 100), holding('b', 'SCHD', 10)], rates);
    expect(net.get('SCHD')).toBeCloseTo(94.6);
  });
});
