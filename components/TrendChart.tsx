import type { Snapshot } from "@/lib/types";

/**
 * スナップショットの推移（折れ線・SVG）
 * 評価額と取得金額の2本線で、含み損益の推移も見えるようにする。
 */
export default function TrendChart({ snapshots }: { snapshots: Snapshot[] }) {
  if (snapshots.length === 0) {
    return <p className="empty-note">スナップショットはまだありません。</p>;
  }

  const width = 560;
  const height = 180;
  const padding = { top: 16, right: 16, bottom: 28, left: 16 };

  const values = snapshots.flatMap((s) => [s.totalValue, s.totalCost]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const yMin = min - range * 0.15;
  const yMax = max + range * 0.15;

  const x = (i: number) =>
    padding.left +
    (i / Math.max(snapshots.length - 1, 1)) *
      (width - padding.left - padding.right);
  const y = (v: number) =>
    padding.top +
    (1 - (v - yMin) / (yMax - yMin)) * (height - padding.top - padding.bottom);

  const line = (pick: (s: Snapshot) => number) =>
    snapshots.map((s, i) => `${x(i)},${y(pick(s))}`).join(" ");

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="trend"
        role="img"
        aria-label="資産推移グラフ"
      >
        <polyline
          points={line((s) => s.totalCost)}
          fill="none"
          stroke="#c4b5c9"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
        <polyline
          points={line((s) => s.totalValue)}
          fill="none"
          stroke="#ec4899"
          strokeWidth="2.5"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {snapshots.map((s, i) => (
          <g key={s.id}>
            <circle cx={x(i)} cy={y(s.totalValue)} r="4" fill="#ec4899" />
            <text x={x(i)} y={height - 8} textAnchor="middle" className="trend-date">
              {s.date.slice(5).replace("-", "/")}
            </text>
          </g>
        ))}
      </svg>
      <p className="trend-legend">
        <span className="legend-dot" style={{ background: "#ec4899" }} /> 評価額
        <span className="legend-dot trend-legend-gap" style={{ background: "#c4b5c9" }} />{" "}
        取得金額
      </p>
    </div>
  );
}
