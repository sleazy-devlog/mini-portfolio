import { FieldValue, type DocumentData } from "@google-cloud/firestore";
import { dummyHoldings, dummySnapshots, dummyTrades } from "./dummy-data";
import { firestore } from "./firestore";
import { summarize } from "./summarize";
import type { Holding, PortfolioSummary, Snapshot, TradeMemo } from "./types";

export { summarize } from "./summarize";

/**
 * データ取得層（リポジトリ）
 *
 * 画面はこのファイルの関数だけを呼ぶ。
 * - ログイン中（uidあり）: Firestore の users/{uid}/... を読み書きする
 * - 未ログイン／未設定（ローカル確認用）: ダミーデータを返し、保存はしない
 *
 * Firestoreはサーバー側（@google-cloud/firestore）から読むため
 * セキュリティルールを迂回する。だから uid は必ずセッションから取り、
 * クライアントから受け取った uid を信用しない（呼び出し側の責務）。
 */

function userCollection(uid: string, name: string) {
  const db = firestore();
  if (!db) return null;
  return db.collection("users").doc(uid).collection(name);
}

function toHolding(id: string, data: DocumentData): Holding {
  return {
    id,
    code: String(data.code ?? ""),
    name: String(data.name ?? ""),
    industry: String(data.industry ?? ""),
    shares: Number(data.shares ?? 0),
    averageCost: Number(data.averageCost ?? 0),
    currentPrice: Number(data.currentPrice ?? 0),
    priceUpdatedAt: String(data.priceUpdatedAt ?? ""),
    memo: typeof data.memo === "string" && data.memo ? data.memo : undefined,
  };
}

/** Firestore読み取り失敗時は画面を落とさず、理由コードをログに残して空を返す */
async function safeGet<T>(
  label: string,
  fallback: T,
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await run();
  } catch (err) {
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : err instanceof Error
          ? err.name
          : "unknown";
    console.warn(`[firestore] ${label} failed (${code})`);
    return fallback;
  }
}

export async function getHoldings(uid?: string): Promise<Holding[]> {
  if (!uid) return dummyHoldings;
  const col = userCollection(uid, "holdings");
  if (!col) return dummyHoldings;
  return safeGet("getHoldings", [], async () => {
    const snap = await col.orderBy("createdAt", "asc").get();
    return snap.docs.map((doc) => toHolding(doc.id, doc.data()));
  });
}

export async function getSnapshots(uid?: string): Promise<Snapshot[]> {
  if (!uid) return dummySnapshots;
  const col = userCollection(uid, "snapshots");
  if (!col) return dummySnapshots;
  return safeGet("getSnapshots", [], async () => {
    const snap = await col.orderBy("date", "asc").get();
    return snap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        date: String(data.date ?? ""),
        totalValue: Number(data.totalValue ?? 0),
        totalCost: Number(data.totalCost ?? 0),
      };
    });
  });
}

export async function getTrades(uid?: string): Promise<TradeMemo[]> {
  if (!uid) return dummyTrades;
  const col = userCollection(uid, "trades");
  if (!col) return dummyTrades;
  return safeGet("getTrades", [], async () => {
    const snap = await col.orderBy("date", "desc").limit(20).get();
    return snap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        date: String(data.date ?? ""),
        code: String(data.code ?? ""),
        name: String(data.name ?? ""),
        side: data.side === "sell" ? "sell" : "buy",
        shares: Number(data.shares ?? 0),
        price: Number(data.price ?? 0),
        reason:
          typeof data.reason === "string" && data.reason
            ? data.reason
            : undefined,
      };
    });
  });
}

export interface NewHoldingInput {
  code: string;
  name: string;
  industry: string;
  shares: number;
  averageCost: number;
  currentPrice: number;
  memo?: string;
}

/** 保有銘柄をFirestoreに追加し、保存されたHoldingを返す */
export async function addHolding(
  uid: string,
  input: NewHoldingInput,
): Promise<Holding> {
  const col = userCollection(uid, "holdings");
  if (!col) throw new Error("Firestoreが設定されていません。");
  const priceUpdatedAt = new Date().toISOString().slice(0, 10);
  const ref = await col.add({
    code: input.code,
    name: input.name,
    industry: input.industry,
    shares: input.shares,
    averageCost: input.averageCost,
    currentPrice: input.currentPrice,
    priceUpdatedAt,
    ...(input.memo ? { memo: input.memo } : {}),
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  return { id: ref.id, ...input, priceUpdatedAt };
}

/** 保有銘柄をFirestoreから削除する（自分の配下だけを対象にする） */
export async function deleteHolding(uid: string, holdingId: string): Promise<void> {
  const col = userCollection(uid, "holdings");
  if (!col) throw new Error("Firestoreが設定されていません。");
  await col.doc(holdingId).delete();
}

/** ダッシュボード用のまとめを取得する */
export async function getPortfolioSummary(
  uid?: string,
): Promise<PortfolioSummary> {
  const [holdings, snapshots, trades] = await Promise.all([
    getHoldings(uid),
    getSnapshots(uid),
    getTrades(uid),
  ]);
  return summarize(holdings, snapshots, trades);
}
