import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloud Run 向けに standalone 出力を有効化する（次フェーズのデプロイ準備）
  output: "standalone",
  // @google-cloud/firestore はネイティブ依存を含むため、バンドルせず
  // サーバーの node_modules からそのまま読む
  serverExternalPackages: ["@google-cloud/firestore"],
};

export default nextConfig;
