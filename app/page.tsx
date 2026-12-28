import PortfolioDashboard from "@/components/PortfolioDashboard";
import { getHoldings, getSnapshots, getTrades } from "@/lib/portfolio";

/**
 * ダッシュボード（サーバーコンポーネント）
 *
 * 初期データの取得だけを担当し、表示と追加・削除の状態管理は
 * PortfolioDashboard（クライアント）に任せる。
 * 次フェーズで lib/portfolio.ts の中身を Firestore 読み取りに
 * 差し替えても、このファイルは変更不要。
 */
export default async function DashboardPage() {
  const [holdings, snapshots, trades] = await Promise.all([
    getHoldings(),
    getSnapshots(),
    getTrades(),
  ]);

  return (
    <PortfolioDashboard
      initialHoldings={holdings}
      snapshots={snapshots}
      trades={trades}
    />
  );
}
