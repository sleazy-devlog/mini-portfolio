"use server";

// 保有銘柄の追加・削除（Server Actions）。
//
// ブラウザから直接Firestoreを触らせず、必ずここを通す。
// 冒頭で requireUser() によりセッションと許可メールを検証し、
// uid はセッションから取る（クライアント指定のuidは信用しない）。
// 入力値もサーバー側で再検証する（フォーム側の検証はUX用）。

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth-server";
import {
  addHolding,
  deleteHolding,
  type NewHoldingInput,
} from "@/lib/portfolio";
import type { Holding } from "@/lib/types";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function validate(input: NewHoldingInput): string | null {
  if (!input.name?.trim() || !input.code?.trim() || !input.industry?.trim()) {
    return "銘柄名・銘柄コード・業界を入力してください。";
  }
  if (input.name.length > 100 || input.code.length > 20 || input.industry.length > 50) {
    return "入力が長すぎます。";
  }
  if (!Number.isInteger(input.shares) || input.shares <= 0) {
    return "保有株数は1株以上の整数で入力してください。";
  }
  if (!(input.averageCost > 0) || !(input.currentPrice > 0)) {
    return "平均取得単価と現在株価は0より大きい金額で入力してください。";
  }
  if (input.memo && input.memo.length > 500) {
    return "メモが長すぎます。";
  }
  return null;
}

export async function addHoldingAction(
  input: NewHoldingInput,
): Promise<ActionResult<Holding>> {
  const user = await requireUser();
  const error = validate(input);
  if (error) return { ok: false, error };
  try {
    const holding = await addHolding(user.uid, {
      code: input.code.trim(),
      name: input.name.trim(),
      industry: input.industry.trim(),
      shares: input.shares,
      averageCost: input.averageCost,
      currentPrice: input.currentPrice,
      memo: input.memo?.trim() || undefined,
    });
    revalidatePath("/");
    return { ok: true, data: holding };
  } catch (err) {
    // 失敗の種類だけログに残す（原因切り分け用）
    const code =
      err && typeof err === "object" && "code" in err
        ? String((err as { code?: unknown }).code)
        : err instanceof Error
          ? err.name
          : "unknown";
    console.warn(`[firestore] addHolding failed (${code})`);
    return {
      ok: false,
      error: `保存に失敗しました（${code}）。時間をおいて再度お試しください。`,
    };
  }
}

export async function deleteHoldingAction(
  holdingId: string,
): Promise<ActionResult<null>> {
  const user = await requireUser();
  if (!holdingId || holdingId.includes("/")) {
    return { ok: false, error: "削除対象が不正です。" };
  }
  try {
    await deleteHolding(user.uid, holdingId);
    revalidatePath("/");
    return { ok: true, data: null };
  } catch {
    return { ok: false, error: "削除に失敗しました。時間をおいて再度お試しください。" };
  }
}
