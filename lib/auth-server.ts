// サーバー側（Server Component / Server Actions）用の認証ヘルパー。
// cookieの読み取りは next/headers を使うため、middleware用の lib/auth.ts と分けている。

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken, type SessionUser } from "./auth";
import { isAllowedEmail } from "./firebase-server";

/**
 * ログイン中のユーザーを返す。未ログイン・許可外メールは null。
 * Cookieの署名だけでなく許可メールも毎回確認するので、
 * ALLOWED_EMAILS から外せば既存セッションも即座に無効になる。
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const user = await verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!user || !isAllowedEmail(user.email)) return null;
  return user;
}

/**
 * 未ログインならログイン画面へ飛ばす。
 * Server Actionsは middleware でも保護されるが、念のため各Actionの冒頭でも呼ぶ
 * （多層防御。middlewareの設定ミスがあってもデータ操作は守られる）。
 */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}
