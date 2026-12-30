import { useMemo } from 'react';
import { useAccountStore } from '../stores/accountStore';
import { useCurrency } from '../hooks/useCurrency';
import { useHoldings } from '../hooks/useHoldings';
import { useDividends } from '../hooks/useDividends';
import { useExchangeRate } from '../hooks/useExchangeRate';
import AccountSelector from '../components/dashboard/AccountSelector';
import SummaryCard from '../components/dashboard/SummaryCard';
import MonthlyChart from '../components/dashboard/MonthlyChart';
import type { MonthlyDividendData } from '../components/dashboard/MonthlyChart';
import PortfolioChart from '../components/dashboard/PortfolioChart';
import type { PortfolioItem } from '../components/dashboard/PortfolioChart';
import HoldingsList from '../components/dashboard/HoldingsList';
import Spinner from '../components/common/Spinner';
import EmptyState from '../components/common/EmptyState';
import { formatCurrency } from '../utils/formatters';
import { MONTH_LABELS } from '../utils/constants';
import { useTaxRates } from '../hooks/useTaxRates';
import { buildNetQuantityMap } from '../utils/tax';
import type { Currency, Dividend, DividendStatus } from '../types';

const MONTHS_IN_YEAR = 12;
const PERCENT = 100;

const PORTFOLIO_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
  '#06B6D4', '#F97316', '#EC4899', '#14B8A6', '#6366F1',
];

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
  const { currentCurrency, toggle, convert } = useCurrency();
  const { rate } = useExchangeRate();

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

  const lastYear = now.getFullYear() - 1;

  /** 월별 차트 데이터 (주당배당금 × 보유수량) + 작년 동월 비교 */
  const monthlyData: MonthlyDividendData[] = useMemo(() => {
    const lastYearActual = allDividends.filter(
      (d) => new Date(d.exDate).getFullYear() === lastYear && d.status === 'actual',
    );
    const result: MonthlyDividendData[] = [];
    for (let m = 1; m <= MONTHS_IN_YEAR; m++) {
      const inMonth = dividends.filter((d) => isInMonth(d, m));
      const sumByStatus = (status: DividendStatus) => sumNetDividends(
        inMonth.filter((d) => d.status === status), netQuantity, convert,
      );
      result.push({
        month: m,
        actual: sumByStatus('actual'),
        estimated: sumByStatus('estimated'),
        // 작년 동월 배당 (현재 보유수량 기준)
        lastYear: sumNetDividends(
          lastYearActual.filter((d) => isInMonth(d, m)), netQuantity, convert,
        ),
      });
    }
    return result;
  }, [dividends, allDividends, netQuantity, convert, lastYear]);

  /** 연간 배당금 합계 (월별 차트와 동일 데이터 사용) */
  const annualDividend = useMemo(() => {
    return monthlyData.reduce((sum, m) => sum + m.actual + m.estimated, 0);
  }, [monthlyData]);

  /** 배당률 */
  const dividendYield = totalAsset > 0 ? (annualDividend / totalAsset) * PERCENT : 0;

  /** 포트폴리오 차트 데이터 (비중 높은 순 정렬) */
  const portfolioData: PortfolioItem[] = useMemo(() => {
    return holdings
      .map((h) => ({
        name: h.name,
        ticker: h.ticker,
        value: convert(h.currentPrice * h.quantity, h.currency),
        color: '',
      }))
      .filter((p) => p.value > 0)
      .sort((a, b) => b.value - a.value)
      .map((p, idx) => ({
        ...p,
        color: PORTFOLIO_COLORS[idx % PORTFOLIO_COLORS.length],
      }));
  }, [holdings, convert]);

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
          className="w-full py-2.5 rounded-xl bg-accent text-white text-sm font-medium"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 py-5 space-y-5">
      {/* 헤더: 총 자산 + 환율 토글 */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-warm/10 via-dark-surface to-dark-surface border border-warm/10 p-4 shadow-lg shadow-black/20">
        <div className="absolute top-0 right-0 w-32 h-32 bg-warm/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-accent/5 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-section-heading mb-1">총 자산</p>
            <p className="text-money-lg text-warm">
              {formatCurrency(totalAsset, currentCurrency)}
            </p>
            {rate > 0 && (
              <p className="text-xs text-dark-text-muted mt-1.5">
                $1 = ₩{rate.toLocaleString()}
              </p>
            )}
          </div>
          <button
            onClick={toggle}
            className="px-4 py-2 rounded-xl bg-dark-bg/60 border border-dark-border/60 text-xs font-bold text-dark-text-secondary hover:text-dark-text hover:border-blue-500/30 transition-all duration-200 backdrop-blur-sm"
          >
            {currentCurrency}
          </button>
        </div>
      </div>

      {/* 계좌 선택 */}
      <AccountSelector allHoldings={allHoldingsData} onAccountDeleted={refetch} />

      {/* 배당 요약 */}
      <SummaryCard
        monthlyDividend={monthlyData[currentMonth - 1]
          ? monthlyData[currentMonth - 1].actual + monthlyData[currentMonth - 1].estimated
          : 0}
        annualDividend={annualDividend}
        dividendYield={dividendYield}
        currency={currentCurrency}
        monthLabel={MONTH_LABELS[currentMonth - 1]}
      />

      {/* 월별 배당 차트 */}
      <MonthlyChart
        data={monthlyData}
        currentMonth={currentMonth}
        currency={currentCurrency}
      />

      {/* 포트폴리오 도넛 차트 */}
      {portfolioData.length > 0 ? (
        <PortfolioChart data={portfolioData} currency={currentCurrency} />
      ) : (
        <EmptyState
          title="보유 종목이 없습니다"
          description="캡처 탭에서 증권사 스크린샷을 업로드하세요"
        />
      )}

      {/* 보유 종목 리스트 */}
      <HoldingsList
        holdings={holdings}
        dividends={allDividends}
      />
    </div>
  );
}
