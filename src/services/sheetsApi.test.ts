import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDividends, getHoldings, insertHolding, saveCapturedHoldings } from './sheetsApi';
import type { HoldingInput } from './sheetsApi';

/** 시트가 rows를 돌려주는 것처럼 응답하고, 앱이 저장하려고 보낸 내용을 모음 */
function mockSheet(rows: unknown[]) {
  const sent: { holdings: { ticker: unknown; quantity: number }[] }[] = [];
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    if (init?.body) sent.push(JSON.parse(String(init.body)));
    return new Response(JSON.stringify({ success: true, data: rows, error: null }));
  });
  return sent;
}

const input = (ticker: string, quantity = 1): HoldingInput => ({
  ticker, quantity, name: ticker, avgPrice: 1, currentPrice: 1, currency: 'KRW', market: 'KR',
});

afterEach(() => vi.unstubAllGlobals());

describe('배당 데이터 정리', () => {
  it('월 묶음 날짜 대신 실제 배당락일을 쓰고, 날마다 다시 쌓인 같은 배당은 하나만 남긴다', async () => {
    mockSheet([
      { ticker: 'USHY', exDate: '2026-12-20', payDate: '2026-12-19', amount: 0.2 },
      { ticker: 'USHY', exDate: '2026-12-21', payDate: '2026-12-19', amount: 0.2 },
      { ticker: 'USHY', exDate: '2026-12-01', payDate: '2026-12-01', amount: 0.21 },
    ]);
    expect((await getDividends()).map((d) => d.exDate)).toEqual(['2026-12-19', '2026-12-01']);
  });

  it('새해 1월로 찍힌 작년 12월 말 배당은 12월 배당으로 본다', async () => {
    mockSheet([{ ticker: 458730, exDate: '2027-01-01', payDate: '2026-12-30', amount: 45 }]);
    const [d] = await getDividends();
    expect([d.ticker, d.exDate]).toEqual(['458730', '2026-12-30']);
  });
});

describe('보유 종목 정리', () => {
  it('숫자로 저장돼 빠진 앞자리 0을 채우고, 시트 원본 값도 보관한다', async () => {
    mockSheet([{ ticker: 5930, quantity: 3, avgPrice: 176500, currentPrice: 176100 }]);
    const [h] = await getHoldings();
    expect([h.ticker, h.sheetTicker]).toEqual(['005930', 5930]);
  });

  it('빈 행은 버리고, 예수금 금액은 단가 칸을 기준으로 한다', async () => {
    mockSheet([
      { ticker: '', quantity: '', currentPrice: 56.92 },
      { ticker: 'CASH_USD', quantity: 1, avgPrice: 1617.59, currentPrice: 65.7 },
    ]);
    expect((await getHoldings()).map((h) => h.currentPrice)).toEqual([1617.59]);
  });
});

describe('보유 종목 저장', () => {
  it('다시 캡처한 종목은 시트에 적힌 종목코드 그대로 보내 줄이 늘지 않게 한다', async () => {
    const sent = mockSheet([{ ticker: 5930 }, { ticker: '069500' }, { ticker: 'SCHD' }]);
    await saveCapturedHoldings('a', ['005930', '069500', 'SCHD', '371160', '0043Y0'].map((t) => input(t)));
    expect(sent[0].holdings.map((h) => h.ticker)).toEqual([5930, '069500', 'SCHD', 371160, '0043Y0']);
  });

  it('새 국내 종목은 시트가 저장하는 형태(숫자)로 보낸다', async () => {
    const sent = mockSheet([]);
    await insertHolding('a', input('005930'));
    expect(sent[0].holdings[0].ticker).toBe(5930);
  });
});
