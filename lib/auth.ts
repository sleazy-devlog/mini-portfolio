// セッションCookieのコア（middlewareでも使えるようWeb Crypto APIのみ使用）。
//
// 仕組み:
//   1. ブラウザでGoogleログインし、IDトークンをサーバーが検証する
//      （lib/firebase-server.ts）
//   2. 検証できたら「セッショントークン」を発行し、httpOnly cookieに入れる
//   3. トークンには AUTH_SECRET で署名（HMAC-SHA256）してあるので、
//      ブラウザ側で勝手に書き換えたり偽造したりできない
//   4. 以後のアクセスでは cookie の署名・有効期限・許可メールを検証する
//
// 認証が「設定済み」かどうかは、FirebaseプロジェクトIDとAUTH_SECRETの
// 両方があるかで判定する。未設定の間はローカル確認用のダミー表示に
// フォールバックする（middlewareも素通し）。本番（Cloud Run）では
// 必ず両方を設定すること。片方だけ設定された場合は安全側に倒し、
// ログイン必須だがログインできない状態にして気づけるようにする。

export const SESSION_COOKIE = "mini_portfolio_session";
export const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30; // 30日

const PLACEHOLDERS = new Set([
  "change-me-please",
  "change-me-to-a-long-random-string",
]);

function authSecret(): string | null {
  const v = process.env.AUTH_SECRET;
  if (!v || PLACEHOLDERS.has(v)) return null;
  return v;
}

function firebaseProjectId(): string | null {
  // 空文字が埋め込まれていても既定値に倒す（|| を使う理由は
  // lib/firebase-server.ts のコメント参照）。
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "mini-portfolio-2026"
  );
}

/**
 * 認証を有効にすべき状態か。
 * FirebaseプロジェクトIDかAUTH_SECRETのどちらかでも入っていれば
 * 「本番として使うつもり」とみなしてログイン必須にする。
 * 両方未設定のときだけ、ローカル確認用のダミー表示を許可する。
 */
export function isAuthEnabled(): boolean {
  return firebaseProjectId() !== null || authSecret() !== null;
}

/** ログインが実際に成立する設定になっているか */
export function isAuthConfigured(): boolean {
  return firebaseProjectId() !== null && authSecret() !== null;
}

const encoder = new TextEncoder();

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlDecode(text: string): Uint8Array {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}

/** 長さの違いで判定時間が変わらないよう、ハッシュ化してから全バイト比較する */
function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sign(payloadB64: string): Promise<string | null> {
  const secret = authSecret();
  if (!secret) return null;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  return base64UrlEncode(new Uint8Array(sig));
}

export type SessionUser = { uid: string; email: string };

/** 署名付きセッショントークンを発行する（形式: payload.署名） */
export async function createSessionToken(
  subject: SessionUser,
): Promise<string | null> {
  const payload = JSON.stringify({
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC,
    uid: subject.uid,
    email: subject.email,
  });
  const payloadB64 = base64UrlEncode(encoder.encode(payload));
  const sig = await sign(payloadB64);
  return sig ? `${payloadB64}.${sig}` : null;
}

/**
 * トークンの署名と有効期限を検証し、中のユーザー情報を返す。
 * 不正・期限切れ・未設定はすべて null（安全側）。
 */
export async function verifySessionToken(
  token: string | undefined,
): Promise<SessionUser | null> {
  if (!token) return null;
  const [payloadB64, sig] = token.split(".");
  if (!payloadB64 || !sig) return null;

  const expectedSig = await sign(payloadB64);
  if (!expectedSig) return null;
  const [a, b] = await Promise.all([sha256(sig), sha256(expectedSig)]);
  if (!timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(
      new TextDecoder().decode(base64UrlDecode(payloadB64)),
    ) as { exp?: number; uid?: string; email?: string };
    if (typeof payload.exp !== "number" || payload.exp <= Date.now() / 1000) {
      return null;
    }
    if (!payload.uid || !payload.email) return null;
    return { uid: payload.uid, email: payload.email };
  } catch {
    return null;
  }
}
