import { CATEGORIES } from "../shared/constants";
import { C } from "../shared/styles";

// 部署ごとの区分の割合（選んだ期間・1人あたりの平均時間）。表示だけで保存はしない
function DeptShare({ logs, users, groups, myGroupId, df, dt }) {
  const rows = groups
    .map((g) => {
      const members = users.filter(
        (u) => u.role !== "superadmin" && String(u.groupId) === String(g.id),
      );
      const ids = new Set(members.map((u) => u.id));
      const f = logs.filter(
        (l) => ids.has(l.userId) && l.date >= df && l.date <= dt && CATEGORIES[l.cat],
      );
      const cat = Object.keys(CATEGORIES).map((k) => [
        k,
        f.filter((l) => l.cat === k).reduce((s, l) => s + (l.minutes || 0), 0),
      ]);
      const total = cat.reduce((s, [, v]) => s + v, 0);
      return { g, people: members.length, cat, total };
    })
    .filter((r) => r.people > 0);
  if (rows.length === 0) return null;
  return (
    <div style={{ ...C, marginTop: 20 }}>
      <h3
        style={{
          margin: "0 0 4px",
          fontSize: 15,
          fontWeight: 600,
          color: "var(--text-primary, #1e293b)",
        }}
      >
        部署ごとの区分の割合
      </h3>
      <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)", marginBottom: 12 }}>
        集計期間の合計時間に占める割合と、1人あたりの平均時間
      </div>
      {rows.map(({ g, people, cat, total }) => {
        const mine = String(g.id) === String(myGroupId);
        return (
          <div
            key={g.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
              padding: "9px 0",
              borderTop: "1px solid var(--line-soft, #f1f5f9)",
            }}
          >
            <div
              style={{
                width: 180,
                fontSize: 14.5,
                fontWeight: mine ? 700 : 400,
                color: "var(--text-primary, #1e293b)",
              }}
            >
              {g.name}
              {mine && "（所属）"}
            </div>
            <div style={{ flex: 1, minWidth: 180, display: "flex", height: 18, gap: 2 }}>
              {total > 0 ? (
                cat
                  .filter(([, v]) => v > 0)
                  .map(([k, v]) => (
                    <div
                      key={k}
                      title={`${g.name} ${k}: ${CATEGORIES[k].label} ${Math.round((v / total) * 100)}%`}
                      style={{ flex: v, background: CATEGORIES[k].color, borderRadius: 3 }}
                    />
                  ))
              ) : (
                <span style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
                  この期間の記録はありません
                </span>
              )}
            </div>
            <div
              style={{
                width: 80,
                textAlign: "right",
                fontSize: 14,
                color: "var(--text-secondary, #64748b)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {Math.round((total / 60 / people) * 10) / 10}h/人
            </div>
          </div>
        );
      })}
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 10 }}>
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <span
            key={k}
            style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12.5, color: "var(--text-secondary, #64748b)" }}
          >
            <span style={{ width: 10, height: 10, borderRadius: 2, background: v.color }} />
            {k}: {v.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export { DeptShare };
