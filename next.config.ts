import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cloud Run 向けに standalone 出力を有効化する（次フェーズのデプロイ準備）
  output: "standalone",
};

export default nextConfig;
