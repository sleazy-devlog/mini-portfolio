# mini-portfolio

国内株の保有銘柄と配分を手入力で記録する、個人用の株ポートフォリオ記録アプリ。配分は業界別に表示する。
証券口座とは連携しない。Google Cloud（Cloud Run / Firestore / Firebase Authentication）で動かす予定の学習プロジェクト。

## ドキュメント

- 要件定義: `docs/REQUIREMENTS.md`
- 設計メモ: `docs/DESIGN.md`

## ローカル実行

```bash
npm install
npm run dev
```

http://localhost:3000 でダッシュボードが見られます（現在はダミーデータ表示）。

## 構成

- Next.js（TypeScript）/ React
- データ層は `lib/portfolio.ts` に分離。次フェーズで Firestore 実装に差し替える
- グラフは依存ライブラリなしの SVG
