// Firestoreへの接続（サーバー側専用）。
//
// 判断: クライアントSDK＋セキュリティルールではなく、サーバー側の
// @google-cloud/firestore を使う。理由は docs/DESIGN.md 参照。要点:
//   - Cloud Run上ではサービスアカウントの権限（ADC: Application Default
//     Credentials）で自動接続でき、秘密鍵ファイルを置かなくてよい
//   - 読み書きのたびにサーバーで uid と許可メールを検証できる
//     （Firestoreのセキュリティルールは迂回されるので、ここが防御線）
//   - ブラウザにFirestoreへの直接アクセス経路を作らない
//
// ローカル開発で実データにつなぐ場合は、どちらか:
//   - gcloud auth application-default login（自分のGoogleアカウントで認証）
//   - GOOGLE_APPLICATION_CREDENTIALS にサービスアカウント鍵のパス
// 未接続の間はダミーデータ表示にフォールバックする（lib/portfolio.ts）。
//
// 環境変数:
//   FIRESTORE_PROJECT_ID（または GOOGLE_CLOUD_PROJECT /
//     NEXT_PUBLIC_FIREBASE_PROJECT_ID）… GCPプロジェクトID
//   FIRESTORE_DATABASE_ID … データベースID。既定は "(default)"

import { Firestore } from "@google-cloud/firestore";

export function firestoreProjectId(): string | null {
  // NEXT_PUBLIC_* はビルド時に空文字が埋め込まれることがあるため、
  // ?? ではなく || で空文字も既定値に倒す（lib/firebase-server.ts と同じ理由）。
  return (
    process.env.FIRESTORE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "mini-portfolio-2026"
  );
}

export function firestoreDatabaseId(): string {
  // 実際に作成したデータベースIDは mini-portfolio-db（2026-12-31確認）。
  // 環境変数があればそちらを優先する。
  return process.env.FIRESTORE_DATABASE_ID || "mini-portfolio-db";
}

let client: Firestore | null = null;

/** Firestoreクライアント（シングルトン）。プロジェクト未設定なら null */
export function firestore(): Firestore | null {
  const projectId = firestoreProjectId();
  if (!projectId) return null;
  if (!client) {
    client = new Firestore({
      projectId,
      databaseId: firestoreDatabaseId(),
    });
  }
  return client;
}
