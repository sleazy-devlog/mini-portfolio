interface Slice {
  label: string;
  value: number;
  color: string;
}

/**
 * 配分のドーナツグラフ（SVG・依存ライブラリなし）
 * ライブラリを増やさず、仕組みを理解しながら描く方針。
 */
export default function DonutChart({
  slices,
  centerLabel,
  centerValue,
}: {
  slices: Slice[];
  centerLabel: string;
  centerValue: string;
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 70;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const segments = slices
    .filter((s) => s.value > 0)
    .map((s) => {
      const fraction = total > 0 ? s.value / total : 0;
      const length = fraction * circumference;
      const segment = { ...s, length, offset };
      offset += length;
      return segment;
    });

  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 180 180" className="donut" role="img" aria-label="配分グラフ">
        <circle cx="90" cy="90" r={radius} fill="none" stroke="#f3e3ec" strokeWidth="26" />
        {segments.map((s) => (
          <circle
            key={s.label}
            cx="90"
            cy="90"
            r={radius}
            fill="none"
            stroke={s.color}
            strokeWidth="26"
            strokeDasharray={`${Math.max(s.length - 2, 0)} ${circumference}`}
            strokeDashoffset={-s.offset}
            transform="rotate(-90 90 90)"
          />
        ))}
        <text x="90" y="84" textAnchor="middle" className="donut-center-label">
          {centerLabel}
        </text>
        <text x="90" y="106" textAnchor="middle" className="donut-center-value">
          {centerValue}
        </text>
      </svg>
      <ul className="donut-legend">
        {slices.map((s) => (
          <li key={s.label}>
            <span className="legend-dot" style={{ background: s.color }} />
            <span className="legend-label">{s.label}</span>
            <span className="legend-weight">
              {total > 0 ? ((s.value / total) * 100).toFixed(1) : "0.0"}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
