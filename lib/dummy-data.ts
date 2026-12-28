import type { Holding, Snapshot, TradeMemo } from "./types";

/**
 * ダミーデータ（見た目確認用）
 *
 * 銘柄は本人の検討候補から拝借し、株数・取得単価は架空の値。
 * 次フェーズで Firestore 実装に差し替えると、このファイルは使われなくなる。
 */

export const dummyHoldings: Holding[] = [
  { id: "h1", code: "1928", name: "積水ハウス", industry: "建設・住宅", shares: 30, averageCost: 3150, currentPrice: 3268, priceUpdatedAt: "2026-12-25", memo: "配当利回り約4.4%" },
  { id: "h2", code: "7267", name: "本田技研工業", industry: "自動車", shares: 40, averageCost: 1720, currentPrice: 1870, priceUpdatedAt: "2026-12-25" },
  { id: "h3", code: "8306", name: "三菱UFJ", industry: "銀行", shares: 25, averageCost: 2880, currentPrice: 3040, priceUpdatedAt: "2026-12-25", memo: "金利上昇の追い風" },
  { id: "h4", code: "8766", name: "東京海上", industry: "保険", shares: 60, averageCost: 540, currentPrice: 583, priceUpdatedAt: "2026-12-25" },
  { id: "h5", code: "7012", name: "川崎重工", industry: "機械・重工", shares: 20, averageCost: 2100, currentPrice: 1934, priceUpdatedAt: "2026-12-25", memo: "分割後。高値から半値" },
  { id: "h6", code: "8035", name: "東京エレクトロン", industry: "半導体", shares: 3, averageCost: 7800, currentPrice: 8200, priceUpdatedAt: "2026-12-25" },
  { id: "h7", code: "6857", name: "アドバンテスト", industry: "半導体", shares: 1, averageCost: 25500, currentPrice: 27000, priceUpdatedAt: "2026-12-25", memo: "1株でも金額は大きい" },
  { id: "h8", code: "6324", name: "ハーモニック・ドライブ", industry: "精密機械", shares: 2, averageCost: 5200, currentPrice: 6490, priceUpdatedAt: "2026-12-25", memo: "フィジカルAI・減速機" },
  { id: "h9", code: "6232", name: "ACSL", industry: "ドローン", shares: 10, averageCost: 1150, currentPrice: 1009, priceUpdatedAt: "2026-12-25", memo: "ドローン専業・赤字" },
];

export const dummySnapshots: Snapshot[] = [
  { id: "s1", date: "2026-09-30", totalValue: 318000, totalCost: 310000 },
  { id: "s2", date: "2026-10-31", totalValue: 342000, totalCost: 328000 },
  { id: "s3", date: "2026-11-30", totalValue: 331000, totalCost: 336000 },
  { id: "s4", date: "2026-12-25", totalValue: 356000, totalCost: 344000 },
];

export const dummyTrades: TradeMemo[] = [
  { id: "t1", date: "2026-12-28", code: "4661", name: "オリエンタルランド", side: "sell", shares: 3, price: 3505, reason: "数株のみ保有のため全部売却。割高感" },
  { id: "t2", date: "2026-12-28", code: "1928", name: "積水ハウス", side: "buy", shares: 10, price: 3268, reason: "PER約9.5倍・配当利回り約4.4%" },
];
