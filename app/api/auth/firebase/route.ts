// FirebaseのIDトークンを受け取り、検証できたら自前のセッションCookieを発行する。
//
// 流れ:
//   ブラウザ: Googleログイン → IDトークン取得 → ここへPOST
//   サーバー: Google公開鍵（JWKS）で検証 → 許可メール確認 → セッションCookie発行
// 以後はCookie認証で動く。middlewareの保護対象からは除外してある
// （未ログインの人が叩くAPIなので、弾くとログインできない）。

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE_SEC, createSessionToken } from "@/lib/auth";
import { verifyFirebaseIdToken } from "@/lib/firebase-server";

export async function POST(request: Request) {
  let idToken = "";
  try {
    const body = (await request.json()) as { idToken?: unknown };
    if (typeof body.idToken === "string") idToken = body.idToken;
  } catch {
    // JSONでなければ下で拒否される
  }

  const result = await verifyFirebaseIdToken(idToken);
  if (!result.ok) {
    // 理由の種類だけ画面に出す（メールアドレス自体は出さない）。
    // Cloud Runのログを見に行かなくても原因が分かるようにするため。
    return NextResponse.json(
      { error: `ログインできませんでした：${result.reason}` },
      { status: 401 },
    );
  }
  const user = result.user;

  const token = await createSessionToken(user);
  if (!token) {
    return NextResponse.json(
      { error: "認証の設定に問題があります。" },
      { status: 500 },
    );
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true, // JavaScriptから読めない（XSSで盗まれにくい）
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production", // 本番はHTTPSのみ
    path: "/",
    maxAge: SESSION_MAX_AGE_SEC,
  });
  return NextResponse.json({ ok: true });
}
