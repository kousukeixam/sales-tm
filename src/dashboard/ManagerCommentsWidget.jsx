import { C, darkSafeNote } from "../shared/styles";

// 上司からのコメント（自分の記録についたものを新しい順に3件）。表示だけで保存はしない
function ManagerCommentsWidget({ logs, currentUser, onOpen }) {
  const items = [];
  const seenDay = new Set();
  logs
    .filter((l) => l.userId === currentUser.id)
    .slice()
    .sort((a, b) => b.date.localeCompare(a.date))
    .forEach((l) => {
      if (l.managerComment) items.push({ key: `t_${l.id}`, date: l.date, title: l.task, text: l.managerComment });
      if (l.managerDayComment && !seenDay.has(l.date)) {
        seenDay.add(l.date);
        items.push({ key: `d_${l.date}`, date: l.date, title: "この日へのコメント", text: l.managerDayComment });
      }
    });
  const latest = items.slice(0, 3);
  return (
    <div style={{ ...C, flex: 1, minWidth: 260 }}>
      <div style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary, #1e293b)", marginBottom: 10 }}>
        上司からのコメント
      </div>
      {latest.length === 0 ? (
        <div style={{ fontSize: 14, color: "var(--text-muted, #94a3b8)" }}>まだコメントはありません</div>
      ) : (
        latest.map((it) => (
          <div key={it.key} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
              {Number(it.date.slice(5, 7))}月{Number(it.date.slice(8, 10))}日
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>{it.title}</div>
            <div
              style={{
                marginTop: 4,
                padding: "8px 12px",
                background: darkSafeNote.bg,
                borderLeft: `3px solid ${darkSafeNote.line}`,
                borderRadius: "0 6px 6px 0",
                fontSize: 14,
                color: "var(--text-primary, #1e293b)",
                whiteSpace: "pre-wrap",
              }}
            >
              <div style={{ fontSize: 12.5, fontWeight: 700, color: darkSafeNote.ink, marginBottom: 2 }}>上司より</div>
              {it.text}
            </div>
          </div>
        ))
      )}
      {latest.length > 0 && (
        <button
          onClick={onOpen}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            cursor: "pointer",
            fontFamily: "inherit",
            fontSize: 14,
            color: "var(--accent-ink, #1D4ED8)",
            textDecoration: "underline",
          }}
        >
          自分の記録をすべて見る
        </button>
      )}
    </div>
  );
}

export { ManagerCommentsWidget };
