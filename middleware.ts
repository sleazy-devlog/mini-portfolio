// 全ページ・全Server Actionsの手前でログイン状態をチェックする門番。
// 未ログイン（cookieなし／署名不正／期限切れ）ならログイン画面へリダイレクトする。
// ログイン画面自体、静的ファイル、そしてFirebase認証APIだけは通す。
// 認証APIは「未ログインの人がログインするために叩く」ものなので、
// ここで弾くと永遠にログインできない（note-x-managerで実際にハマった）。
// API側でIDトークンを検証する。
//
// Firebase設定が一切ない間（ローカル確認用）は素通ししてダミー表示にする。
// 本番では環境変数を設定すれば自動でログイン必須になる。

import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isAuthEnabled, verifySessionToken } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  if (!isAuthEnabled()) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token)) return NextResponse.next();

  const loginUrl = new URL("/login", request.url);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: [
    // /login、Firebase認証API、Next.jsの静的アセット、アイコン以外すべてを保護する
    "/((?!login|api/auth/firebase|_next/static|_next/image|favicon.ico|icon.svg).*)",
  ],
};
