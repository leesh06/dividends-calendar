import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import Card from '../common/Card';
import { formatCurrency } from '../../utils/formatters';
import type { Currency } from '../../types';

interface PortfolioChartProps {
  data: PortfolioItem[];
  currency: Currency;
}

export interface PortfolioItem {
  name: string;
  ticker: string;
  value: number;
  color: string;
}

const CHART_SIZE = 160;
const INNER_RADIUS = 50;
const OUTER_RADIUS = 72;
/** 따로 표시할 상위 종목 수 (나머지는 '기타'로 묶음) */
const TOP_COUNT = 6;
const OTHERS_COLOR = '#475569';

const COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6',
  '#06B6D4', '#F97316', '#EC4899', '#14B8A6', '#6366F1',
];

/** 상위 종목만 남기고 나머지는 '기타' 한 조각으로 묶기 (data는 비중 높은 순) */
function groupOthers(data: PortfolioItem[]): PortfolioItem[] {
  const others = data.slice(TOP_COUNT);
  if (others.length <= 1) return data;
  return [...data.slice(0, TOP_COUNT), {
    name: `기타 ${others.length}개`,
    ticker: '기타',
    value: others.reduce((sum, d) => sum + d.value, 0),
    color: OTHERS_COLOR,
  }];
}

/** 도넛 차트 (종목별 비중) */
export default function PortfolioChart({ data, currency }: PortfolioChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const PERCENT = 100;
  const chartData = groupOthers(data).map((item, idx) => ({
    ...item,
    color: item.color || COLORS[idx % COLORS.length],
    percent: total > 0 ? ((item.value / total) * PERCENT).toFixed(1) : '0',
  }));

  return (
    <Card>
      <h3 className="text-section-heading mb-3">포트폴리오</h3>
      <div className="flex items-center gap-4">
        {/* 도넛 차트 */}
        <div className="flex-shrink-0">
          <ResponsiveContainer width={CHART_SIZE} height={CHART_SIZE}>
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                cx="50%"
                cy="50%"
                innerRadius={INNER_RADIUS}
                outerRadius={OUTER_RADIUS}
                paddingAngle={2}
                strokeWidth={0}
              >
                {chartData.map((entry, idx) => (
                  <Cell key={idx} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1e293b',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                  color: '#f1f5f9',
                  padding: '6px 10px',
                }}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                formatter={((value: any, _key: any, entry: any) => {
                  const ticker = entry?.payload?.ticker || '';
                  return [`${ticker}: ${formatCurrency(Number(value), currency)}`, ''];
                }) as never}
                separator=""
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* 범례 */}
        <div className="flex-1 space-y-1.5 overflow-hidden">
          {chartData.map((item) => (
            <div key={item.ticker} className="flex items-center gap-2">
              <div
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-xs text-dark-text truncate flex-1">{item.name}</span>
              <span className="text-xs text-dark-text-muted flex-shrink-0">{item.percent}%</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}
