/** 円表示（例: ¥356,000） */
export function yen(value: number): string {
  return `¥${Math.round(value).toLocaleString("ja-JP")}`;
}

/** 符号付き円表示（例: +¥12,000 / -¥3,500） */
export function signedYen(value: number): string {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return `${sign}¥${Math.abs(Math.round(value)).toLocaleString("ja-JP")}`;
}

/** 符号付きパーセント表示（例: +3.5%） */
export function signedPercent(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}
