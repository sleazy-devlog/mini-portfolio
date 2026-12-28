import PortfolioDashboard from "@/components/PortfolioDashboard";
import { getSessionUser } from "@/lib/auth-server";
import { getHoldings, getSnapshots, getTrades } from "@/lib/portfolio";

export const dynamic = "force-dynamic";

/**
 * ダッシュボード（サーバーコンポーネント）
 *
 * ログイン中はFirestoreの実データを、未ログイン／未設定時は
 * ダミーデータを表示する（ローカル確認用フォールバック）。
 * 認証設定後は middleware が未ログインを /login へ送るため、
 * ここに来るのはログイン済みユーザーだけになる。
 */
export default async function DashboardPage() {
  const user = await getSessionUser();
  const [holdings, snapshots, trades] = await Promise.all([
    getHoldings(user?.uid),
    getSnapshots(user?.uid),
    getTrades(user?.uid),
  ]);

  return (
    <PortfolioDashboard
      initialHoldings={holdings}
      snapshots={snapshots}
      trades={trades}
      persistent={Boolean(user)}
    />
  );
}
