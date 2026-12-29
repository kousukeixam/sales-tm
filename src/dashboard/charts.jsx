import { CATEGORIES } from "../shared/constants";

function PieChart({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total)
    return (
      <div
        style={{
          textAlign: "center",
          color: "var(--text-muted, #94a3b8)",
          padding: "40px 0",
          fontSize: 14,
        }}
      >
        データなし
      </div>
    );
  let cum = 0;
  const r = 70,
    cx = 90,
    cy = 90;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 20,
        flexWrap: "wrap",
      }}
    >
      <svg viewBox="0 0 180 180" width={150} height={150}>
        {data.map((d, i) => {
          const s = cum,
            p = d.value / total;
          cum += p;
          const a1 = s * 2 * Math.PI - Math.PI / 2,
            a2 = (s + p) * 2 * Math.PI - Math.PI / 2;
          return (
            <path
              key={i}
              d={`M${cx},${cy} L${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} A${r},${r} 0 ${p > 0.5 ? 1 : 0},1 ${cx + r * Math.cos(a2)},${cy + r * Math.sin(a2)} Z`}
              fill={d.color}
              opacity="0.85"
            />
          );
        })}
      </svg>
      <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
        {data.map((d, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: 13,
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 2,
                background: d.color,
                flexShrink: 0,
              }}
            />
            <span style={{ color: "var(--text-secondary, #64748b)" }}>{d.label}</span>
            <span
              style={{
                fontWeight: 700,
                color: "var(--text-primary, #1e293b)",
                marginLeft: "auto",
                paddingLeft: 8,
              }}
            >
              {Math.round((d.value / total) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
function BarChart({ data }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      {data.map((d, i) => (
        <div
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 13,
          }}
        >
          <div
            style={{
              width: 32,
              textAlign: "right",
              color: "var(--text-secondary, #64748b)",
              flexShrink: 0,
              fontWeight: 600,
            }}
          >
            {d.label}
          </div>
          <div
            style={{
              flex: 1,
              background: "var(--surface-3, #f1f5f9)",
              borderRadius: 4,
              height: 22,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${(d.value / max) * 100}%`,
                height: "100%",
                borderRadius: 4,
                background: d.color,
                transition: "width 0.6s",
                display: "flex",
                alignItems: "center",
                paddingLeft: 8,
                minWidth: d.value > 0 ? 40 : 0,
              }}
            >
              {d.value > 0 && (
                <span
                  style={{
                    color: "#fff",
                    fontSize: 12,
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                  }}
                >
                  {d.value}分
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
function MonthBar({ monthlyData }) {
  const maxVal = Math.max(...monthlyData.map((m) => m.total), 1);
  return (
    <div style={{ overflowX: "auto" }}>
      <div
        style={{
          display: "flex",
          gap: 4,
          alignItems: "flex-end",
          minWidth: 560,
          height: 140,
          padding: "0 4px",
        }}
      >
        {monthlyData.map((m, mi) => (
          <div
            key={mi}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 4,
            }}
          >
            <div
              style={{
                width: "100%",
                display: "flex",
                flexDirection: "column-reverse",
                height: 120,
                borderRadius: 4,
                overflow: "hidden",
                minWidth: 28,
              }}
            >
              {["A", "B", "C", "D", "E"].map((cat) => {
                const h = ((m[cat] || 0) / maxVal) * 120;
                return h > 0 ? (
                  <div
                    key={cat}
                    style={{
                      width: "100%",
                      height: h,
                      background: CATEGORIES[cat].color,
                      opacity: 0.85,
                    }}
                  />
                ) : null;
              })}
            </div>
            <div style={{ fontSize: 11, color: "var(--text-muted, #94a3b8)" }}>{mi + 1}月</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export { BarChart, MonthBar, PieChart };
