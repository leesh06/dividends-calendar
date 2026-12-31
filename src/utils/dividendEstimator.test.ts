import { describe, expect, it } from 'vitest';
import type { Dividend, Holding } from '../types';
import { calcAnnualYield, generateEstimatedDividends } from './dividendEstimator';

function dividend(exDate: string, amount = 1, ticker = 'SCHD'): Dividend {
  return {
    dividendId: `${ticker}_${exDate}`, ticker, name: ticker, exDate, payDate: exDate, amount,
    currency: 'USD', frequency: 'quarterly', status: 'actual', source: 'manual', updatedAt: '',
  };
}

function estimate(dividends: Dividend[], year: number, today: string) {
  return generateEstimatedDividends(dividends, year, new Date(today))
    .map((d) => [d.exDate, d.amount]);
}

describe('예상 배당', () => {
  it('올해 확정된 회차는 빼고 남은 회차만 작년 금액으로 추정한다', () => {
    const history = [
      dividend('2025-03-26', 0.2), dividend('2025-06-25', 0.3),
      dividend('2025-09-24', 0.4), dividend('2025-12-10', 0.5),
      dividend('2026-03-25', 0.25), dividend('2026-06-24', 0.35),
    ];
    expect(estimate(history, 2026, '2026-07-01')).toEqual([['2026-09-24', 0.4], ['2026-12-10', 0.5]]);
  });

  it('배당락일이 열흘 안에서 바뀌어도 같은 회차로 본다 (달이 바뀌어도 이중 집계하지 않음)', () => {
    const history = [dividend('2025-06-30'), dividend('2026-07-02')];
    expect(estimate(history, 2026, '2026-07-05')).toEqual([]);
  });

  it('한 달에 두 번 준 배당은 따로 추정한다', () => {
    const history = [dividend('2025-12-01', 0.2), dividend('2025-12-19', 0.3), dividend('2026-12-01', 0.21)];
    expect(estimate(history, 2026, '2026-12-05')).toEqual([['2026-12-19', 0.3]]);
  });

  it('배당락일이 지났어도 60일 안이면 남기고, 넘으면 건너뛴 배당으로 본다', () => {
    const history = [dividend('2025-06-10')];
    expect(estimate(history, 2026, '2026-08-01')).toEqual([['2026-06-10', 1]]);
    expect(estimate(history, 2026, '2026-08-20')).toEqual([]);
  });

  it('작년 12월 금액이 아직 안 올라왔어도 새해 12월 예상이 비지 않는다', () => {
    const history = [dividend('2025-06-10', 0.3), dividend('2025-12-10', 0.5), dividend('2026-06-10', 0.35)];
    expect(estimate(history, 2027, '2027-01-02')).toEqual([['2027-06-10', 0.35], ['2027-12-10', 0.5]]);
  });

  it('종목별로 따로 계산한다', () => {
    const history = [dividend('2025-09-10', 1, 'A'), dividend('2026-09-10', 1, 'A'), dividend('2025-09-10', 2, 'B')];
    expect(estimate(history, 2026, '2026-09-15')).toEqual([['2026-09-10', 2]]);
  });
});

describe('연간 배당수익률', () => {
  const holding = { ticker: 'SCHD', currentPrice: 100 } as Holding;
  const history = [dividend('2025-06-10', 2), dividend('2025-12-10', 2), dividend('2026-06-10', 3)];
  const today = new Date('2026-07-01');

  it('올해 확정 + 예상 배당에 계좌 세율을 적용한다', () => {
    expect(calcAnnualYield(holding, history, 0.846, today)).toBeCloseTo(4.23);
    expect(calcAnnualYield(holding, history, 1, today)).toBeCloseTo(5);
  });

  it('현재가가 없으면 0이다', () => {
    expect(calcAnnualYield({ ...holding, currentPrice: 0 }, history, 1, today)).toBe(0);
  });
});
