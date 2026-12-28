# mini-portfolio 設計メモ

作成日: 2026-12-28
要件定義: docs/REQUIREMENTS.md

## 1. アプリ名

**mini-portfolio**（2026-12-28 本人決定）
かぶミニで少額から積み立てるポートフォリオ、という意味合い。

## 2. 画面構成

### ダッシュボード（/）※今回実装
- サマリーカード: 評価額合計、含み損益（金額・率）、取得金額、保有銘柄数
- 業界別配分: ドーナツグラフ（業界ごとに色を割り当て、評価額の大きい順）。国内株限定（2026-12-28 本人決定）。安定枠/成長枠/強気枠の分類は基準が分かりづらいため廃止
- 資産の推移: スナップショットの折れ線（評価額=実線 / 取得金額=破線）
- 保有銘柄: 業界別グラフと資産推移グラフの直下に置き、一覧の直上に銘柄追加フォームを常設する（2026-12-28 本人要望）。入力項目は銘柄名・銘柄コード・業界（既存業界の入力補完付き）・保有株数・平均取得単価・現在株価・メモ。追加ボタンで一覧・グラフ・合計に即時反映（現段階はローカル状態のみで保存なし）。基本すべて手入力のため「手入力」表示は置かない
- 保有銘柄一覧: 銘柄名・コード・業界タグ、削除ボタン、「配分 ○%（全体に占める割合）」ラベル付き配分バー、株数・取得単価・現在株価・評価額・含み損益、メモ
- 最近の売買メモ: 買/売ピル、銘柄・株数・価格、理由、日付

### 次フェーズで追加する画面
- 銘柄の編集フォーム（現在株価の手入力更新を含む）
- スナップショット記録ボタン
- 売買メモの追加フォーム
- ログイン画面（Firebase Googleログイン、許可メール制）

### デザイン方針
- note-x-manager の傾向を継承: ピンク〜紫グラデーション、丸みのあるカード（角丸24px）、柔らかい影、ホバーで浮く
- グラフは依存ライブラリなしの SVG 手描き（仕組みを理解しながら作る学習方針）
- レスポンシブ: 760px 以下で1カラム、銘柄メタは5列→3列

## 3. データモデル（TypeScript 型）

lib/types.ts に定義。画面はこの型だけを見る。

- `Holding`: id, code, name, industry（業界名の自由文字列。例: "建設・住宅"）, shares, averageCost, currentPrice, priceUpdatedAt, memo?
- `Snapshot`: id, date, totalValue, totalCost
- `TradeMemo`: id, date, code, name, side（buy/sell）, shares, price, reason?
- `HoldingView`: Holding + value / cost / profit / profitRate / weight / industryColor（計算済み、保存しない）
- `PortfolioSummary`: 合計・業界別集計（byIndustry、評価額の大きい順に色割り当て）・一覧をまとめた画面用オブジェクト

計算は lib/summarize.ts の `summarize()`（純粋関数）に集約。
評価額 = 現在株価 × 株数、含み損益 = 評価額 − 取得金額。

## 4. データ層の分離

```
app/page.tsx（サーバー: 初期データ取得）
  └─ lib/portfolio.ts（getHoldings / getSnapshots / getTrades）
       └─ lib/dummy-data.ts（今回）→ Firestore 実装（次フェーズ）
  └─ components/PortfolioDashboard.tsx（クライアント: 表示と追加・削除の状態管理）
       ├─ components/HoldingForm.tsx（銘柄追加フォーム）
       └─ lib/summarize.ts（評価額・配分の計算。サーバー/クライアント共用）
```

- 初期データはサーバー側で `lib/portfolio.ts` から取得してクライアントへ渡す
- 銘柄の追加・削除は現段階ではクライアントのローカル状態だけで保持し、`summarize()` で再計算して即時反映する（保存はされない）
- 次フェーズでは `getHoldings()` 等の中身を Firestore 読み取りに、追加・削除を Firestore 書き込み（Server Actions + 認証チェック、note-x-manager の方式を流用）に差し替える。画面の構造・計算ロジックは変更不要

## 5. Firestore コレクション設計（案）

```
users/{uid}                     … ユーザー（許可メール制。当面1人）
  ├─ holdings/{holdingId}       … 保有銘柄
  │    code: string             "1928"
  │    name: string             "積水ハウス"
  │    industry: string         "建設・住宅"（業界名）
  │    shares: number           30
  │    averageCost: number      3150
  │    currentPrice: number     3268
  │    priceUpdatedAt: string   "2026-12-25"
  │    memo: string             "配当利回り約4.4%"
  │    createdAt / updatedAt: timestamp
  ├─ snapshots/{snapshotId}     … 日付付き資産記録
  │    date: string             "2026-12-25"
  │    totalValue: number
  │    totalCost: number
  │    holdings: map（任意）     その時点の銘柄別内訳を残す場合
  └─ trades/{tradeId}           … 売買メモ
       date / code / name / side / shares / price / reason
```

### 設計判断
- ユーザー配下のサブコレクションにすることで、将来の複数ユーザー対応とセキュリティルール（自分のデータだけ読める）が自然に書ける
- 集計値（評価額・配分・含み損益）は保存せず、読み取り時に計算する。株価を更新したら自動で反映される
- スナップショットだけは「その時点の値」を保存する（後から再計算できないため）
- Firestore は NoSQL なので JOIN はない。銘柄名は holdings と trades の両方に持たせる（非正規化）のが普通のやり方

### セキュリティルール（案）
```
match /users/{uid}/{document=**} {
  allow read, write: if request.auth != null
                     && request.auth.uid == uid
                     && request.auth.token.email in ["許可メール"];
}
```
※ サーバー側（Cloud Run）から Admin SDK で読む場合はルールを迂回するため、Server Actions 側でも uid・許可メールを必ず検証する。

## 6. 認証（次フェーズ）

- Firebase Authentication の Google ログイン、許可メール制
- note-x-manager の実装を流用: ブラウザで Google ログイン → IDトークンをサーバーへ → jose + Google 公開鍵（JWKS）で検証 → 署名付きセッション Cookie 発行
- 秘密鍵は不要な方式（note-x-manager で実証済み）

## 7. デプロイ構成（次フェーズ）

- Next.js を Docker コンテナ化して **Cloud Run** へ（next.config.ts に `output: "standalone"` 設定済み）
- GitHub push → Cloud Build で自動デプロイ
- 環境変数（Firebase 公開設定、ALLOWED_EMAILS、AUTH_SECRET）は Cloud Run 側に登録
- Firestore は Firebase プロジェクト側で有効化（既存の note-x-manager プロジェクトを使うか、新規プロジェクトにするかは次フェーズで決める）

## 8. 今回の範囲と未実装

実装済み:
- Next.js 初期構成、ダッシュボード画面（ダミーデータ）、ドーナツ/折れ線グラフ、データ層の分離
- 保有銘柄一覧の直上に常設した銘柄追加フォームと削除ボタン（ローカル状態のみ、保存なし）

未実装（次フェーズ）:
- Firestore 接続（追加・削除の保存）、Firebase 認証
- 銘柄の編集フォーム、現在株価の更新
- スナップショット記録、売買メモ追加
- Cloud Run デプロイ、GitHub リポジトリ作成

## 9. 認証・Firestore永続化の実装（2026-12-28）

GCPプロジェクト `mini-portfolio-2026`（無料トライアル、予算アラート月1,000円）と
Firestore（スタンダード、制限的ルール、asia-northeast1）が用意できたので、
Firebase認証とFirestore永続化を実装した。Cloud Runデプロイは次フェーズ。

### 9.1 認証の仕組み（学習メモ）

流れは「Googleに身元確認を任せ、自分のアプリ用の通行証を発行する」形。

```
ブラウザ                    サーバー（Next.js）              Google
  │  Googleでログイン          │                              │
  │ ──────────────────────────────────────────────────────▶ │
  │  IDトークン（JWT）          │                              │
  │ ◀────────────────────────────────────────────────────── │
  │  POST /api/auth/firebase   │                              │
  │ ─────────────────────────▶ │  公開鍵（JWKS）で署名検証      │
  │                            │  iss/audが自プロジェクトか確認  │
  │                            │  メールが許可リストにあるか確認  │
  │  署名付きセッションCookie    │                              │
  │ ◀───────────────────────── │                              │
  │  以後はCookieを提示するだけ  │  署名と期限、許可メールを検証   │
```

- **IDトークン**は「Googleが署名した証明書」。中身（メールやuid）を
  ブラウザが書き換えても、署名が合わなくなるのでサーバーで弾ける。
  ブラウザが送ってきたメールアドレスをそのまま信用しないのが核心
- 検証には firebase-admin SDK を使わず、jose ライブラリで
  Googleの公開鍵（JWKS）を直接使う。note-x-managerで
  firebase-admin の依存チェーン（jwks-rsa → jose）のESM/CJS競合により
  関数が起動しない問題を踏んだため。秘密鍵が不要になる副次効果もある
- セッションCookieは httpOnly（JavaScriptから読めない）+ SameSite=Lax +
  本番HTTPSのみ。AUTH_SECRET でHMAC署名するので偽造できない。
  有効期限30日。許可メールは毎回確認するので、ALLOWED_EMAILSから
  外せば既存セッションも即座に無効になる
- **middleware** が全ページの門番。ただし認証API（/api/auth/firebase）だけは
  除外する。未ログインの人がログインするために叩くAPIを門番が弾くと、
  永遠にログインできない（note-x-managerで実際にハマった教訓）
- Server Actions の冒頭でも requireUser() を呼ぶ多層防御。
  middlewareの設定ミスがあってもデータ操作は守られる
- 環境変数が一切ない間はログインなしのダミー表示（ローカル確認用）。
  どれか1つでも設定されるとログイン必須になる。本番で設定漏れがあっても
  「誰でも見える」状態にはならず、「ログインできない」側に倒れる（安全側）

### 9.2 Firestoreの読み書き方式の判断

**判断: サーバー側（@google-cloud/firestore + Server Actions）で読み書きする。**
クライアントSDK＋セキュリティルール方式は採用しなかった。

理由:
- Cloud Run上ではサービスアカウントの権限（ADC: Application Default
  Credentials）で自動接続でき、秘密鍵ファイルを置かなくてよい。
  鍵ファイルは漏れたら終わりなので、持たないのが一番安全
- uidはセッションから取り、許可メールもサーバーで検証できる。
  クライアントから「私はuid=xxxです」と言われても信用しない
- ブラウザにFirestoreへの直接アクセス経路を作らないので、
  ルール設定ミスで全データ公開、という事故の入口が減る
- 入力値の検証（株数は正の整数、など）もサーバーで一元化できる

代償・注意:
- サーバーSDKはセキュリティルールを**迂回**する。つまり防御線は
  アプリ側の認証チェックだけになる。だから requireUser() の徹底が必須
- `firestore.rules` は二重防御として用意（users/{uid} 配下は本人のみ）。
  将来クライアントSDKで読む場合の保険。デプロイは未実施
- ローカル開発で実データにつなぐには `gcloud auth application-default login`
  かサービスアカウント鍵が要る（README参照）

### 9.3 実装した範囲

- Firebaseクライアント初期化（`lib/firebase-client.ts`）。
  未設定時はGoogleログインボタンを隠す
- ログイン画面（`app/login/`）、認証API（`app/api/auth/firebase/route.ts`）、
  ログアウト（ヘッダー）、middleware
- holdings の追加・削除をFirestoreに保存（`app/actions.ts` → `lib/portfolio.ts`）。
  保存成功後に画面へ反映し、失敗時はエラーを表示して入力を残す
- snapshots / trades はFirestoreから読み取り表示する（追加UIは未実装。
  スナップショット記録ボタンと売買メモ追加フォームは次フェーズ）
- データベースIDは環境変数 `FIRESTORE_DATABASE_ID` で切替可能（既定 `(default)`）
- `.env.example`、READMEにFirebaseコンソールのセットアップ手順を追記

### 9.4 残り（次フェーズ）

- Firebaseコンソールでプロジェクト追加・Webアプリ登録・Google有効化
  （本人の操作。手順はREADME）
- 環境変数を入れて実ログイン・実保存の確認
- 銘柄の編集（現在株価の更新）、スナップショット記録、売買メモ追加
- Cloud Runデプロイ（Docker化、最大インスタンス数の上限設定、
  承認済みドメインへのCloud Runドメイン追加）、Cloud Build連携
