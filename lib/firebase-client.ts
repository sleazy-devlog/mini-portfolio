// ブラウザ側のFirebase初期化（Googleログイン用）。
//
// NEXT_PUBLIC_* の値は「どのFirebaseプロジェクトか」を示す識別子で、
// 秘密情報ではない（ブラウザに配られる前提）。本当の防御は、
// サーバー側のIDトークン検証と許可メールリストで行う（lib/firebase-server.ts）。
//
// 未設定のときはGoogleログインボタンを出さず、ダミーデータ表示に
// フォールバックする（ローカルで画面だけ確認できるようにするため）。

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";

// Cloud Runの自動生成ビルドではbuild-argが渡らないため、公開識別子は
// コードにも既定値として持つ（環境変数があればそちらを優先）。
const config = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyB89QQWy1FKklsGFgqC761ACTKGPlM9wAM",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "mini-portfolio-2026.firebaseapp.com",
  projectId:
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "mini-portfolio-2026",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:605527937670:web:1bd08eb14b06df3f5fb707",
};

/** FirebaseのWeb設定が入っているか（未設定ならGoogleログインは出さない） */
export function isFirebaseClientConfigured(): boolean {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
}

let app: FirebaseApp | null = null;

export function firebaseAuth(): Auth {
  if (!app) {
    app = getApps().length ? getApp() : initializeApp(config);
  }
  return getAuth(app);
}
