import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "mini-portfolio | 株ポートフォリオ記録",
  description: "国内株の保有銘柄と業界別配分を手入力で記録する個人用ポートフォリオアプリ",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ja">
      <body>
        <header className="app-header">
          <span className="app-logo" aria-hidden="true">
            📈
          </span>
          <div>
            <div className="app-title">mini-portfolio</div>
            <div className="app-subtitle">国内株ポートフォリオ記録</div>
          </div>
        </header>
        <main className="app-main">{children}</main>
      </body>
    </html>
  );
}
