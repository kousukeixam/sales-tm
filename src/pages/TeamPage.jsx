import { CATEGORIES } from "../shared/constants";
import { Icon } from "../shared/Icon";

function TeamPage({ logs, users, currentUser, groups, onSelectMember }) {
  const isSA = currentUser.role === "superadmin";
  const myGroupId = currentUser.groupId;
  const members = users.filter((u) => {
    if (u.role === "superadmin") return false;
    if (u.id === currentUser.id) return false;
    if (isSA) return true;
    return String(u.groupId) === String(myGroupId) && u.role === "member";
  });
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))",
        gap: 16,
      }}
    >
      {members.map((member) => {
        const ml = logs.filter((l) => l.user === member.name);
        const totalMin = ml.reduce((s, l) => s + l.minutes, 0);
        const since = new Date();
        since.setDate(since.getDate() - 30);
        const recentCount = ml.filter((l) => new Date(l.date) >= since).length;
        const catCount = {};
        Object.keys(CATEGORIES).forEach((k) => (catCount[k] = 0));
        ml.forEach((l) => {
          if (catCount[l.cat] !== undefined) catCount[l.cat]++;
        });
        const topCat = Object.entries(catCount).sort((a, b) => b[1] - a[1])[0];
        const g = groups.find((g) => g.id === member.groupId);
        return (
          <div
            key={member.id}
            onClick={() => onSelectMember(member)}
            style={{
              background: "var(--card-bg, #fff)",
              borderRadius: 12,
              padding: 24,
              border: "1px solid var(--card-border, #e2e8f0)",
              boxShadow: "0 1px 2px rgba(19,32,58,0.06)",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.boxShadow =
                "0 4px 20px rgba(59,130,246,0.15)";
              e.currentTarget.style.borderColor = "var(--accent-border, #BFDBFE)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.05)";
              e.currentTarget.style.borderColor = "var(--card-border, #e2e8f0)";
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 10,
                  flexShrink: 0,
                  background: "var(--accent, #3B82F6)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontSize: 18,
                  fontWeight: 700,
                }}
              >
                {member.name[0]}
              </div>
              <div style={{ flex: 1 }}>
                <div
                  style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}
                >
                  {member.name}
                </div>
                <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
                  {g ? g.name : ""}
                </div>
              </div>
              <Icon name="eye" size={16} />
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 8,
                marginBottom: 12,
              }}
            >
              {[
                ["総件数", `${ml.length}件`, "#3B82F6"],
                [
                  "総時間",
                  `${Math.round((totalMin / 60) * 10) / 10}h`,
                  "#8B5CF6",
                ],
                ["直近30日", `${recentCount}件`, "#10B981"],
              ].map((s, i) => (
                <div
                  key={i}
                  style={{
                    background: "var(--surface-2, #f8fafc)",
                    borderRadius: 8,
                    padding: "10px 8px",
                    textAlign: "center",
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 700, color: s[2] }}>
                    {s[1]}
                  </div>
                  <div style={{ fontSize: 11, color: "var(--text-muted, #94a3b8)", marginTop: 2 }}>
                    {s[0]}
                  </div>
                </div>
              ))}
            </div>
            <div
              style={{
                display: "flex",
                height: 6,
                borderRadius: 3,
                overflow: "hidden",
                gap: 1,
                marginBottom: 6,
              }}
            >
              {Object.entries(CATEGORIES).map(([k, v]) => {
                const w = ml.length > 0 ? (catCount[k] / ml.length) * 100 : 0;
                return w > 0 ? (
                  <div
                    key={k}
                    style={{
                      width: `${w}%`,
                      background: v.color,
                      opacity: 0.8,
                    }}
                  />
                ) : null;
              })}
            </div>
            {topCat && topCat[1] > 0 && (
              <div style={{ fontSize: 12, color: "var(--text-secondary, #64748b)" }}>
                最多:{" "}
                <span
                  style={{
                    color: CATEGORIES[topCat[0]].color,
                    fontWeight: 600,
                  }}
                >
                  {topCat[0]}: {CATEGORIES[topCat[0]].label}
                </span>
                <span style={{ color: "var(--text-muted, #94a3b8)", marginLeft: 8 }}>
                  詳細を見る →
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export { TeamPage };
