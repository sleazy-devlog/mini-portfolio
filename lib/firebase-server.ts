// サーバー側でFirebaseのIDトークンを検証する（note-x-manager方式の流用）。
//
// firebase-admin SDKは依存チェーン（jwks-rsa → jose）のESM/CJS競合で
// 関数が起動しない問題があったため使わない。IDトークン（JWT）を
// Googleの公開鍵（JWKS）で直接検証する。秘密鍵が不要で、
// 環境変数はプロジェクトIDだけで済む。
//
// 学習ポイント:
//   IDトークンは「Googleが署名した証明書」。サーバーはGoogleの公開鍵で
//   署名を確かめ、発行者（iss）と宛先（aud）が自分のプロジェクトかを見る。
//   ブラウザが送ってきたメールアドレスをそのまま信用しないのが核心。
//
// 必要な環境変数:
//   FIREBASE_PROJECT_ID（または NEXT_PUBLIC_FIREBASE_PROJECT_ID）
//   ALLOWED_EMAILS（カンマ区切りの許可メールリスト）

import { createRemoteJWKSet, jwtVerify } from "jose";

// FirebaseのIDトークン署名に使われるGoogleの公開鍵セット
const JWKS = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
);

export function firebaseProjectId(): string | null {
  return (
    process.env.FIREBASE_PROJECT_ID ??
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ??
    null
  );
}

/** 許可メールリストに含まれるか（当面は自分だけ） */
export function isAllowedEmail(email: string | undefined): boolean {
  if (!email) return false;
  const list = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.toLowerCase());
}

export type VerifiedUser = { uid: string; email: string };

/**
 * IDトークンを検証し、許可メールならユーザー情報を返す。
 * 検証失敗・許可外・未設定はすべて null（安全側）。
 */
export async function verifyFirebaseIdToken(
  idToken: string,
): Promise<VerifiedUser | null> {
  const pid = firebaseProjectId();
  if (!pid || !idToken) return null;
  try {
    const { payload } = await jwtVerify(idToken, JWKS, {
      issuer: `https://securetoken.google.com/${pid}`,
      audience: pid,
    });
    const email = typeof payload.email === "string" ? payload.email : undefined;
    const uid = typeof payload.sub === "string" ? payload.sub : undefined;
    if (!uid || !email || !isAllowedEmail(email)) return null;
    return { uid, email };
  } catch {
    return null;
  }
}
