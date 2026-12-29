import { useMemo, useState } from "react";
import { C } from "../shared/styles";

function RankingPage({ logs, users, currentUser }) {
  const [period, setPeriod] = useState("month");

  const getRange = () => {
    const today = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const todayStr = today.toISOString().split("T")[0];
    if (period === "day") return { from: todayStr, to: todayStr };
    if (period === "week") {
      const dow = today.getDay();
      const mon = new Date(today);
      mon.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      return {
        from: mon.toISOString().split("T")[0],
        to: sun.toISOString().split("T")[0],
      };
    }
    const first = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-01`;
    const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return {
      from: first,
      to: `${last.getFullYear()}-${pad(last.getMonth() + 1)}-${pad(last.getDate())}`,
    };
  };

  const ranking = useMemo(() => {
    const { from, to } = getRange();
    const filtered = logs.filter(
      (l) => l.date >= from && l.date <= to && l.task !== "（コメントのみ）",
    );
    const countMap = {};
    filtered.forEach((l) => {
      if (!countMap[l.userId]) countMap[l.userId] = 0;
      countMap[l.userId]++;
    });
    return users
      .filter((u) => u.role !== "superadmin")
      .map((u) => ({ ...u, count: countMap[u.id] || 0 }))
      .sort((a, b) => b.count - a.count);
  }, [logs, users, period]);

  // 1〜3位は金・銀・銅の丸で表示する
  const medals = [
    { bg: "#E9B949", c: "#4A3300" },
    { bg: "#C9CED6", c: "#2E3540" },
    { bg: "#D69A6A", c: "#3D2210" },
  ];
  const periodLabel = { day: "今日", week: "今週", month: "今月" };

  return (
    <div style={{ maxWidth: 640 }}>
      <div
        style={{
          display: "flex",
          gap: 4,
          marginBottom: 20,
          background: "var(--card-bg, #fff)",
          borderRadius: 10,
          padding: 6,
          border: "1px solid var(--card-border, #e2e8f0)",
          width: "fit-content",
        }}
      >
        {[
          ["day", "今日"],
          ["week", "今週"],
          ["month", "今月"],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setPeriod(id)}
            style={{
              padding: "7px 20px",
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: period === id ? 600 : 400,
              fontFamily: "inherit",
              background: period === id ? "var(--accent, #3B82F6)" : "transparent",
              color: period === id ? "#fff" : "var(--text-secondary, #64748b)",
              transition: "all 0.15s",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {ranking.map((u, i) => {
          const isMe = u.id === currentUser.id;
          const rank = i + 1;
          const medal = medals[i] || null;
          const avatarBg =
            u.role === "admin"
              ? "#D97706"
              : "var(--accent, #3B82F6)";
          const maxCount = ranking[0]?.count || 1;

          return (
            <div
              key={u.id}
              style={{
                background: isMe ? "var(--accent-light, #EFF6FF)" : "var(--card-bg, #fff)",
                borderRadius: 10,
                border: `1px solid ${isMe ? "var(--accent-border, #BFDBFE)" : "var(--card-border, #e2e8f0)"}`,
                padding: "14px 18px",
                display: "flex",
                alignItems: "center",
                gap: 14,
                boxShadow:
                  rank <= 3 && u.count > 0
                    ? "0 2px 8px rgba(0,0,0,0.07)"
                    : "none",
              }}
            >
              <div style={{ width: 32, textAlign: "center", flexShrink: 0 }}>
                {medal && u.count > 0 ? (
                  <span
                    style={{
                      display: "inline-flex",
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 15,
                      fontWeight: 700,
                      background: medal.bg,
                      color: medal.c,
                    }}
                  >
                    {rank}
                  </span>
                ) : (
                  <span
                    style={{ fontSize: 15, fontWeight: 700, color: "var(--text-muted, #94a3b8)" }}
                  >
                    {rank}
                  </span>
                )}
              </div>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  flexShrink: 0,
                  background: avatarBg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                {u.name[0]}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <span
                    style={{
                      fontSize: 15,
                      fontWeight: isMe ? 700 : 600,
                      color: "var(--text-primary, #1e293b)",
                    }}
                  >
                    {u.name}
                  </span>
                  {isMe && (
                    <span
                      style={{
                        fontSize: 11,
                        background: "var(--accent, #3B82F6)",
                        color: "#fff",
                        padding: "1px 7px",
                        borderRadius: 8,
                        fontWeight: 600,
                      }}
                    >
                      あなた
                    </span>
                  )}
                </div>
                <div
                  style={{
                    height: 6,
                    background: "var(--surface-3, #f1f5f9)",
                    borderRadius: 3,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      borderRadius: 3,
                      background:
                        rank === 1
                          ? "#F59E0B"
                          : rank === 2
                            ? "#94a3b8"
                            : rank === 3
                              ? "#CD7F32"
                              : isMe
                                ? "var(--accent, #3B82F6)"
                                : "#cbd5e1",
                      width: `${maxCount > 0 ? (u.count / maxCount) * 100 : 0}%`,
                      transition: "width 0.6s",
                    }}
                  />
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: rank === 1 && u.count > 0 ? "#F59E0B" : "var(--text-primary, #1e293b)",
                  }}
                >
                  {u.count}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)" }}>件</div>
              </div>
            </div>
          );
        })}
        {ranking.length === 0 && (
          <div
            style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}
          >
            データがありません
          </div>
        )}
      </div>
    </div>
  );
}

export { RankingPage };
