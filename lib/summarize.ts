import { INDUSTRY_PALETTE } from "./types";
import type {
  Holding,
  HoldingView,
  PortfolioSummary,
  Snapshot,
  TradeMemo,
} from "./types";

/**
 * 保有銘柄から評価額・含み損益・配分を計算する（純粋関数）
 *
 * サーバー（初期表示）とクライアント（銘柄の追加・削除後の再計算）の
 * 両方から使うため、データ取得層（lib/portfolio.ts）とは分けてある。
 * Firestore 接続後もこの計算はそのまま使える。
 */
export function summarize(
  holdings: Holding[],
  snapshots: Snapshot[],
  trades: TradeMemo[],
): PortfolioSummary {
  const totalValue = holdings.reduce(
    (sum, h) => sum + h.currentPrice * h.shares,
    0,
  );
  const totalCost = holdings.reduce(
    (sum, h) => sum + h.averageCost * h.shares,
    0,
  );

  const baseViews = holdings
    .map((h) => {
      const value = h.currentPrice * h.shares;
      const cost = h.averageCost * h.shares;
      const profit = value - cost;
      return {
        ...h,
        value,
        cost,
        profit,
        profitRate: cost > 0 ? (profit / cost) * 100 : 0,
        weight: totalValue > 0 ? (value / totalValue) * 100 : 0,
      };
    })
    .sort((a, b) => b.value - a.value);

  // 業界別に集計し、評価額の大きい順に色を割り当てる
  const industryTotals = new Map<string, number>();
  for (const h of baseViews) {
    industryTotals.set(h.industry, (industryTotals.get(h.industry) ?? 0) + h.value);
  }
  const byIndustry = [...industryTotals.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([industry, value], i) => ({
      industry,
      value,
      weight: totalValue > 0 ? (value / totalValue) * 100 : 0,
      color: INDUSTRY_PALETTE[i % INDUSTRY_PALETTE.length],
    }));
  const colorByIndustry = new Map(byIndustry.map((x) => [x.industry, x.color]));

  const views: HoldingView[] = baseViews.map((h) => ({
    ...h,
    industryColor: colorByIndustry.get(h.industry) ?? INDUSTRY_PALETTE[0],
  }));

  const totalProfit = totalValue - totalCost;
  return {
    holdings: views,
    totalValue,
    totalCost,
    totalProfit,
    totalProfitRate: totalCost > 0 ? (totalProfit / totalCost) * 100 : 0,
    byIndustry,
    snapshots,
    trades,
  };
}
