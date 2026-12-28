# mini-portfolio

国内株の保有銘柄と配分を手入力で記録する、個人用の株ポートフォリオ記録アプリ。配分は業界別に表示する。
証券口座とは連携しない。Google Cloud（Cloud Run / Firestore / Firebase Authentication）で動かす学習プロジェクト。

## ドキュメント

- 要件定義: `docs/REQUIREMENTS.md`
- 設計メモ: `docs/DESIGN.md`

## ローカル実行

```bash
npm install
npm run dev
```

http://localhost:3000 でダッシュボードが見られます。
環境変数が未設定の間は、ログインなしのダミーデータ表示になります（画面確認用）。
Firebase設定を入れるとログイン必須になり、保有銘柄はFirestoreに保存されます。

## 構成

- Next.js（TypeScript）/ React、Cloud Run向けに `output: "standalone"`
- 認証: Firebase Authentication（Googleログイン、許可メール制）。
  IDトークンはサーバーでGoogle公開鍵（JWKS）により直接検証し、
  署名付きセッションCookieを発行する（`lib/firebase-server.ts`、`lib/auth.ts`）
- データ: Firestore（`users/{uid}/holdings|snapshots|trades`）。
  読み書きはサーバー側（`@google-cloud/firestore` + Server Actions）で行い、
  ブラウザから直接Firestoreは触らない。データ層は `lib/portfolio.ts` に分離
- グラフは依存ライブラリなしの SVG

## セットアップ手順（Firebase / Firestore）

前提: GCPプロジェクト `mini-portfolio-2026` 作成済み、Firestore作成済み
（スタンダード、制限的ルール、asia-northeast1）。

### 1. Firebaseにプロジェクトを追加する

1. [Firebaseコンソール](https://console.firebase.google.com/) を開く
   （GCPと同じGoogleアカウントでログイン）
2. 「プロジェクトを作成」→ 既存のGoogle Cloudプロジェクト
   `mini-portfolio-2026` を選択してFirebaseを追加する
   （新しいプロジェクトは作らない。Firestoreもそのまま使われる）
3. Google Analyticsは無効でよい。料金プランはSpark（無料）のままにする
   （BlazeへのアップグレードやSMS認証の有効化はしない）

### 2. Webアプリを登録して設定値を取得する

1. プロジェクトの概要画面で「ウェブ」（`</>` アイコン）を選ぶ
2. アプリ名は `mini-portfolio-web` など。Firebase Hostingは設定しない
3. 表示される `firebaseConfig` の値を控える
   （apiKey / authDomain / projectId / appId）

### 3. AuthenticationでGoogleログインを有効化する

1. 左メニュー「Authentication」→「始める」
2. 「Sign-in method」タブ →「Google」を有効化
3. サポートメールに自分のメールアドレスを設定して保存
4. 「Settings」タブ →「承認済みドメイン」に、アプリを公開するドメインを追加する
   （`localhost` は最初から入っている。Cloud RunのURLが決まったらそのドメインも追加）

### 4. 環境変数を設定する

`.env.example` を参照。ローカルは `.env.local`、本番はCloud Runの環境変数に登録する。

| 変数 | 内容 |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Webアプリ設定の apiKey |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | 同 authDomain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | 同 projectId（`mini-portfolio-2026` の想定） |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | 同 appId |
| `FIREBASE_PROJECT_ID` | 省略可（上記projectIdを使う） |
| `ALLOWED_EMAILS` | ログインを許可するメール（カンマ区切り） |
| `AUTH_SECRET` | セッションCookie署名鍵（`openssl rand -hex 32` 等で生成） |
| `FIRESTORE_PROJECT_ID` | 省略可（上記projectIdを使う） |
| `FIRESTORE_DATABASE_ID` | データベースID。既定は `(default)` |

注意: `NEXT_PUBLIC_*` はビルド時に埋め込まれる。値を変えたら再ビルド／再デプロイが必要。

### 5. ローカルから実Firestoreにつなぐ場合（任意）

サーバー側SDKはADC（Application Default Credentials）で認証する。

```bash
gcloud auth application-default login
```

を実行しておくか、`GOOGLE_APPLICATION_CREDENTIALS` に
サービスアカウント鍵JSONのパスを設定する。Cloud Run上では
サービスアカウント権限で自動接続されるため、この手順は不要。

### 6. Firestoreルール（任意）

アプリはサーバー側から読み書きするためルールは迂回されるが、
二重防御として `firestore.rules` を用意してある。反映する場合は
Firebaseコンソールの Firestore Database →「ルール」に貼り付ける。
