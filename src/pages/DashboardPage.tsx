import { useMemo } from 'react';
import { useAccountStore } from '../stores/accountStore';
import { useCurrency } from '../hooks/useCurrency';
import { useHoldings } from '../hooks/useHoldings';
import { useDividends } from '../hooks/useDividends';
import { useExchangeRate } from '../hooks/useExchangeRate';
import { useUpcomingDividends } from '../hooks/useUpcomingDividends';
import AccountSelector from '../components/dashboard/AccountSelector';
import SummaryCard from '../components/dashboard/SummaryCard';
import TotalAsset from '../components/dashboard/TotalAsset';
import MonthlyChart from '../components/dashboard/MonthlyChart';
import type { MonthlyDividendData } from '../components/dashboard/MonthlyChart';
import UpcomingDividends from '../components/dashboard/UpcomingDividends';
import HoldingsList from '../components/dashboard/HoldingsList';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import { formatDividendStatus, sumAmounts, sumByStatusLabel } from '../utils/formatters';
import { MONTH_LABELS } from '../utils/constants';
import { useTaxRates } from '../hooks/useTaxRates';
import { buildNetQuantityMap } from '../utils/tax';
import type { Currency, Dividend } from '../types';

const MONTHS_IN_YEAR = 12;
const PERCENT = 100;
/** ISO 문자열에서 날짜(yyyy-MM-dd) 부분 길이 */
const ISO_DATE_LENGTH = 10;
/** 홈에 보여줄 다음 배당 수 */
const UPCOMING_COUNT = 3;

/** 배당 목록의 세후 합계 (주당 배당금 × 세후 환산 수량, 표시 통화 기준) */
function sumNetDividends(
  list: Dividend[],
  netQuantity: Map<string, number>,
  convert: (amount: number, from: Currency) => number,
): number {
  return list.reduce(
    (sum, d) => sum + convert(d.amount * (netQuantity.get(d.ticker) ?? 0), d.currency),
    0,
  );
}

/** exDate가 해당 월인지 */
function isInMonth(d: Dividend, month: number): boolean {
  return new Date(d.exDate).getMonth() + 1 === month;
}

export default function DashboardPage() {
  const { selectedAccountIds } = useAccountStore();
  const { currentCurrency, convert } = useCurrency();
  useExchangeRate(); // 앱을 열 때 환율 갱신

  const now = new Date();
  const currentMonth = now.getMonth() + 1;

  const { holdings, allHoldings: allHoldingsData, isLoading, error, refetch } = useHoldings(selectedAccountIds);
  const { dividends, allDividends } = useDividends(selectedAccountIds, now, holdings);
  const rates = useTaxRates();

  /** 종목별 세후 환산 수량 (여러 계좌에 같은 종목이 있으면 합산, 계좌별 세율 반영) */
  const netQuantity = useMemo(
    () => buildNetQuantityMap(holdings, rates),
    [holdings, rates],
  );

  /** 총 자산 계산 */
  const totalAsset = useMemo(() => {
    return holdings.reduce((sum, h) => {
      const val = h.currentPrice * h.quantity;
      return sum + convert(val, h.currency);
    }, 0);
  }, [holdings, convert]);

  /** 월별 차트 데이터 (주당배당금 × 보유수량) */
  const monthlyData: MonthlyDividendData[] = useMemo(
    () => Array.from({ length: MONTHS_IN_YEAR }, (_, i) => ({
      month: i + 1,
      items: sumByStatusLabel(
        dividends
          .filter((d) => isInMonth(d, i + 1))
          .map((d) => ({
            label: formatDividendStatus(d.status, d.exDate.slice(0, ISO_DATE_LENGTH)),
            amount: sumNetDividends([d], netQuantity, convert),
          })),
      ),
    })),
    [dividends, netQuantity, convert],
  );

  /** 연간 배당금 합계 (월별 차트와 동일 데이터 사용) */
  const annualDividend = monthlyData.reduce((sum, m) => sum + sumAmounts(m.items), 0);

  const upcoming = useUpcomingDividends(holdings, netQuantity, UPCOMING_COUNT);

  /** 배당률 */
  const dividendYield = totalAsset > 0 ? (annualDividend / totalAsset) * PERCENT : 0;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  // 데이터를 한 번도 못 받았는데 실패한 경우: "종목 없음"으로 오해하지 않도록 따로 안내
  if (error && allHoldingsData.length === 0) {
    return (
      <div className="px-4 py-5">
        <EmptyState title="데이터를 불러오지 못했습니다" description={error} />
        <button
          onClick={refetch}
          className="w-full min-h-11 rounded-xl bg-accent text-on-accent text-sm font-semibold"
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (holdings.length === 0) {
    return (
      <div className="px-4 py-5 space-y-7">
        <AccountSelector allHoldings={allHoldingsData} />
        <EmptyState
          title="보유 종목이 없습니다"
          description="캡처 탭에서 증권사 스크린샷을 업로드하세요"
        />
        <HoldingsList holdings={holdings} dividends={allDividends} />
      </div>
    );
  }

  return (
    <div className="px-4 py-5 space-y-7">
      <AccountSelector allHoldings={allHoldingsData} />

      <div className="space-y-4">
        <TotalAsset amount={totalAsset} currency={currentCurrency} />
        <SummaryCard
          monthlyBreakdown={monthlyData[currentMonth - 1].items}
          annualDividend={annualDividend}
          dividendYield={dividendYield}
          currency={currentCurrency}
          monthLabel={MONTH_LABELS[currentMonth - 1]}
        />
      </div>

      {upcoming.length > 0 && (
        <UpcomingDividends items={upcoming} currency={currentCurrency} />
      )}

      <MonthlyChart
        data={monthlyData}
        year={now.getFullYear()}
        currentMonth={currentMonth}
        currency={currentCurrency}
      />

      <HoldingsList holdings={holdings} dividends={allDividends} />
    </div>
  );
}
