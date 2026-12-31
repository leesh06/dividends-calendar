import { describe, expect, it } from 'vitest';
import { detectMarket, formatNumericInput, parseNumericInput, roundMoney } from './holdings';

describe('직접 수정 입력값', () => {
  it.each([
    ['005930', 'KR'], ['0043Y0', 'KR'], ['SCHD', 'US'], ['BRK-B', 'US'],
    ['5930', null], ['CASH_KRW', null], ['', null],
  ])('종목코드 "%s"의 시장은 %s', (ticker, market) => {
    expect(detectMarket(ticker)).toBe(market);
  });

  it.each([['1234567', '1,234,567'], ['1234.5678', '1,234.5678'], ['007', '7'], ['.5', '0.5'], ['1.2.3', '1.23'], ['', '']])(
    '"%s"를 입력하면 "%s"로 보인다', (raw, shown) => {
      expect(formatNumericInput(raw)).toBe(shown);
    },
  );

  it('콤마를 빼고 숫자로 읽고, 빈 칸은 0과 구분한다', () => {
    expect(parseNumericInput('1,234.5')).toBe(1234.5);
    expect(parseNumericInput('0')).toBe(0);
    expect(parseNumericInput('')).toBeNull();
  });

  it('예수금은 원은 1원, 달러는 1센트 단위로 맞춘다', () => {
    expect(roundMoney(0.1 + 0.2, 'USD')).toBe(0.3);
    expect(roundMoney(1000.4, 'KRW')).toBe(1000);
  });
});
