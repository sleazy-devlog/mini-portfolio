import type { Metadata } from "next";
import { logout } from "./auth-actions";
import { getSessionUser } from "@/lib/auth-server";
import "./globals.css";

export const metadata: Metadata = {
  title: "mini-portfolio | 株ポートフォリオ記録",
  description: "国内株の保有銘柄と業界別配分を手入力で記録する個人用ポートフォリオアプリ",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();
  return (
    <html lang="ja">
      <body>
        <header className="app-header">
          <span className="app-logo" aria-hidden="true">
            📈
          </span>
          <div className="app-header-text">
            <div className="app-title">mini-portfolio</div>
            <div className="app-subtitle">国内株ポートフォリオ記録</div>
          </div>
          {user && (
            <form action={logout} className="logout-form">
              <span className="logout-email">{user.email}</span>
              <button type="submit" className="logout-button">
                ログアウト
              </button>
            </form>
          )}
        </header>
        <main className="app-main">{children}</main>
      </body>
    </html>
  );
}
