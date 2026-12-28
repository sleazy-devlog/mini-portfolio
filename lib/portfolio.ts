import { dummyHoldings, dummySnapshots, dummyTrades } from "./dummy-data";
import { summarize } from "./summarize";
import type { Holding, PortfolioSummary, Snapshot, TradeMemo } from "./types";

export { summarize } from "./summarize";

/**
 * データ取得層（リポジトリ）
 *
 * 画面はこのファイルの関数だけを呼ぶ。次フェーズで Firestore 実装に
 * 差し替えるときは、ここの中身を置き換えるだけで画面は変更不要。
 *
 * 差し替えイメージ:
 *   - getHoldings(): Firestore の users/{uid}/holdings を読む
 *   - addHolding() / deleteHolding(): Firestore へ書き込む
 *     （現在は画面側のローカル状態だけで保持し、保存はされない）
 *   - 認証（Firebase Auth）で uid を特定し、許可メール制で絞る
 */

export async function getHoldings(): Promise<Holding[]> {
  return dummyHoldings;
}

export async function getSnapshots(): Promise<Snapshot[]> {
  return dummySnapshots;
}

export async function getTrades(): Promise<TradeMemo[]> {
  return dummyTrades;
}

/** ダッシュボード用のまとめを取得する */
export async function getPortfolioSummary(): Promise<PortfolioSummary> {
  const [holdings, snapshots, trades] = await Promise.all([
    getHoldings(),
    getSnapshots(),
    getTrades(),
  ]);
  return summarize(holdings, snapshots, trades);
}
