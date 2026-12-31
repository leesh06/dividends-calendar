/** 증권사 구분 */
export type Broker = '키움증권' | '삼성증권';

/** 통화 구분 */
export type Currency = 'USD' | 'KRW';

/** 시장 구분 */
export type Market = 'US' | 'KR';

/** 계좌 정보 */
export interface Account {
  accountId: string;
  accountName: string;
  broker: Broker;
  currency: Currency;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** 보유 종목 */
export interface Holding {
  holdingId: string;
  accountId: string;
  ticker: string;
  /**
   * 시트에 저장된 종목코드 원본 (숫자로 저장돼 앞자리 0이 빠진 경우 포함)
   * GAS가 타입까지 같아야 같은 종목으로 보므로, 수정·삭제할 때는 이 값을 그대로 보냄
   */
  sheetTicker?: string | number;
  name: string;
  quantity: number;
  avgPrice: number;
  currentPrice: number;
  currency: Currency;
  market: Market;
  updatedAt: string;
}
