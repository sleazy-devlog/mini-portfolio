// ログイン画面。Googleログイン（許可メール制）のみ。
// Firebase設定が未投入の間はボタンを出さず、設定手順への案内を表示する。

import { redirect } from "next/navigation";
import { isAuthConfigured, isAuthEnabled } from "@/lib/auth";
import { getSessionUser } from "@/lib/auth-server";
import { isFirebaseClientConfigured } from "@/lib/firebase-client";
import GoogleLoginButton from "./google-login-button";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/");

  const clientConfigured = isFirebaseClientConfigured();
  const serverConfigured = isAuthConfigured();

  return (
    <div className="login-wrap">
      <section className="login-card">
        <p className="hero-label">🔐 ログイン</p>
        <h2 className="login-title">mini-portfolio</h2>
        <p className="login-hint">
          自分専用のポートフォリオ記録です。許可されたGoogleアカウントでログインしてください。
        </p>

        {clientConfigured && serverConfigured ? (
          <GoogleLoginButton />
        ) : (
          <p className="login-error" role="alert">
            ⚠️ Firebase認証がまだ設定されていません。環境変数
            NEXT_PUBLIC_FIREBASE_* と AUTH_SECRET、ALLOWED_EMAILS
            を設定してください（READMEのセットアップ手順参照）。
            {!isAuthEnabled() &&
              "設定が空の間は、トップページでダミーデータ表示を確認できます。"}
          </p>
        )}
      </section>
    </div>
  );
}
