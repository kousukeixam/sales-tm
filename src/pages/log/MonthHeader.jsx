import { CATEGORIES } from "../../shared/constants";

// 記録一覧の月の見出し（件数・合計時間・区分の割合の帯）。リスト表示とカード表示で共通
function MonthHeader({ y, m, recs, isExpanded, onClick, compact }) {
  const totalMins = recs.reduce((s, r) => s + (r.minutes || 0), 0);
  const catMins = Object.keys(CATEGORIES).map((k) => [
    k,
    recs.filter((r) => r.cat === k).reduce((s, r) => s + (r.minutes || 0), 0),
  ]);
  const hours = Math.round((totalMins / 60) * 10) / 10;
  return (
    <button
      onClick={onClick}
      aria-expanded={isExpanded}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 14,
        flexWrap: "wrap",
        padding: compact ? "8px 12px" : "11px 16px",
        background: "var(--card-bg, #fff)",
        border: "1px solid var(--card-border, #e2e8f0)",
        borderRadius: 8,
        cursor: "pointer",
        fontFamily: "inherit",
        textAlign: "left",
        marginBottom: isExpanded ? 10 : 0,
      }}
    >
      <span
        style={{
          fontSize: 12,
          color: "var(--text-muted, #94a3b8)",
          transform: isExpanded ? "rotate(90deg)" : "rotate(0deg)",
          transition: "transform 0.15s",
          width: 10,
        }}
      >
        ▶
      </span>
      <span style={{ fontSize: compact ? 13 : 15, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
        {y}年{Number(m)}月
      </span>
      <span style={{ fontSize: 14, color: "var(--text-secondary, #64748b)", whiteSpace: "nowrap" }}>
        <b style={{ color: "var(--text-primary, #1e293b)", fontSize: 15 }}>{recs.length}</b>件
      </span>
      {!compact && (
        <span style={{ fontSize: 14, color: "var(--text-secondary, #64748b)", whiteSpace: "nowrap" }}>
          <b style={{ color: "var(--text-primary, #1e293b)", fontSize: 15 }}>{hours}</b>時間
        </span>
      )}
      {!compact && totalMins > 0 && (
        <span style={{ flex: 1, minWidth: 160, display: "flex", height: 10, gap: 2 }}>
          {catMins
            .filter(([, v]) => v > 0)
            .map(([k, v]) => (
              <span
                key={k}
                title={`${k}: ${CATEGORIES[k].label} ${Math.round((v / 60) * 10) / 10}時間（${Math.round((v / totalMins) * 100)}%）`}
                style={{ flex: v, background: CATEGORIES[k].color, borderRadius: 2 }}
              />
            ))}
        </span>
      )}
    </button>
  );
}

export { MonthHeader };
