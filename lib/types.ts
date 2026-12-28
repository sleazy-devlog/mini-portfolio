/**
 * データモデル定義
 *
 * Firestore のコレクション設計（docs/DESIGN.md）と対応させる。
 * 次フェーズで Firestore 実装に差し替えても、画面側はこの型だけを見る。
 */

/**
 * 業界（国内株限定）
 *
 * 安定枠/成長枠/強気枠のような主観的な分類は基準が分かりづらいため廃止し、
 * 2026-12-28 本人決定で「業界別」表示にした。業界名は自由文字列
 * （例: "建設・住宅"、"自動車"、"銀行"、"半導体"）。
 * 色は業界の並び順（評価額の大きい順）にパレットから割り当てる。
 */
export const INDUSTRY_PALETTE = [
  "#ec4899", // ピンク
  "#38bdf8", // 水色
  "#f59e0b", // 橙
  "#8b5cf6", // 紫
  "#10b981", // 緑
  "#f43f5e", // ローズ
  "#06b6d4", // シアン
  "#eab308", // 黄
  "#6366f1", // インディゴ
  "#84cc16", // ライム
] as const;

/** 保有銘柄 1 件（Firestore: users/{uid}/holdings/{holdingId}） */
export interface Holding {
  id: string;
  /** 銘柄コード（例: "1928"） */
  code: string;
  /** 銘柄名（例: "積水ハウス"） */
  name: string;
  /** 業界（例: "建設・住宅"） */
  industry: string;
  /** 保有株数（かぶミニ前提で 1 株単位） */
  shares: number;
  /** 平均取得単価（円） */
  averageCost: number;
  /** 現在株価（円）。手入力で更新する */
  currentPrice: number;
  /** 現在株価を更新した日付（ISO 文字列） */
  priceUpdatedAt: string;
  memo?: string;
}

/** スナップショット 1 件（Firestore: users/{uid}/snapshots/{snapshotId}） */
export interface Snapshot {
  id: string;
  /** 記録日（YYYY-MM-DD） */
  date: string;
  /** 評価額合計（円） */
  totalValue: number;
  /** 取得金額合計（円） */
  totalCost: number;
}

/** 売買メモ 1 件（Firestore: users/{uid}/trades/{tradeId}） */
export interface TradeMemo {
  id: string;
  date: string;
  code: string;
  name: string;
  side: "buy" | "sell";
  shares: number;
  price: number;
  reason?: string;
}

/** 計算済みの保有銘柄（画面表示用） */
export interface HoldingView extends Holding {
  /** 評価額 = 現在株価 × 株数 */
  value: number;
  /** 取得金額 = 平均取得単価 × 株数 */
  cost: number;
  /** 含み損益 = 評価額 - 取得金額 */
  profit: number;
  /** 含み損益率（%） */
  profitRate: number;
  /** ポートフォリオ全体に占める割合（%） */
  weight: number;
  /** 業界の表示色（業界別集計と揃える） */
  industryColor: string;
}

export interface PortfolioSummary {
  holdings: HoldingView[];
  totalValue: number;
  totalCost: number;
  totalProfit: number;
  totalProfitRate: number;
  /** 業界別の評価額と割合（評価額の大きい順） */
  byIndustry: { industry: string; value: number; weight: number; color: string }[];
  snapshots: Snapshot[];
  trades: TradeMemo[];
}
