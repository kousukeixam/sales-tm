import { CATEGORIES } from "../../shared/constants";

function DayCard({ date, recs, selected, compact, onClick }) {
  const totMins = recs.reduce((s, r) => s + r.minutes, 0);
  const catMins = {};
  Object.keys(CATEGORIES).forEach((k) => (catMins[k] = 0));
  recs.forEach((r) => {
    if (catMins[r.cat] !== undefined) catMins[r.cat] += r.minutes;
  });
  const dateObj = new Date(date);
  const weekday = ["日", "月", "火", "水", "木", "金", "土"][dateObj.getDay()];
  const displayDate = `${dateObj.getMonth() + 1}月${dateObj.getDate()}日（${weekday}）`;
  // 上司のコメント（業務ごと・一日全体）がある日には印を付ける
  const hasComment = recs.some((r) => r.managerComment || r.managerDayComment);

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onClick()}
      style={{
        background: "var(--card-bg, #fff)",
        border: `1px solid ${selected ? "var(--accent, #3B82F6)" : "var(--card-border, #e2e8f0)"}`,
        borderRadius: 8,
        padding: compact ? "10px 12px" : "12px 14px",
        cursor: "pointer",
        transition: "border-color 0.15s",
        boxShadow: selected
          ? "0 0 0 2px color-mix(in srgb, var(--accent, #3B82F6) 30%, transparent)"
          : "none",
      }}
      onMouseEnter={(e) => {
        if (!selected) e.currentTarget.style.borderColor = "var(--line-strong, #cbd5e1)";
      }}
      onMouseLeave={(e) => {
        if (!selected) e.currentTarget.style.borderColor = "var(--card-border, #e2e8f0)";
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
        }}
      >
        <span
          style={{
            fontSize: compact ? 14 : 15,
            fontWeight: 700,
            color: "var(--text-primary, #1e293b)",
            whiteSpace: "nowrap",
          }}
        >
          {displayDate}
        </span>
        {hasComment && (
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 700,
              whiteSpace: "nowrap",
              color: "var(--note-ink, #92400E)",
              background: "var(--note-bg, #FFFBEB)",
              border: "1px solid var(--note-line, #FDE68A)",
              borderRadius: 8,
              padding: "0 6px",
            }}
          >
            コメント
          </span>
        )}
      </div>
      <div
        style={{
          fontSize: 13,
          color: "var(--text-secondary, #64748b)",
          margin: compact ? "2px 0 0" : "2px 0 8px",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        <span style={{ marginRight: 10 }}>{recs.length}件</span>
        {Math.round((totMins / 60) * 10) / 10}時間
      </div>
      {!compact && totMins > 0 && (
        <div style={{ display: "flex", height: 8, gap: 2 }}>
          {Object.entries(CATEGORIES).map(([k, v]) =>
            catMins[k] > 0 ? (
              <div
                key={k}
                title={`${k}: ${v.label} ${Math.round((catMins[k] / 60) * 10) / 10}時間`}
                style={{ flex: catMins[k], background: v.color, borderRadius: 2 }}
              />
            ) : null,
          )}
        </div>
      )}
    </div>
  );
}

export { DayCard };
