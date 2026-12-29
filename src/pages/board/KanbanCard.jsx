import { addDays } from "../../shared/utils";

function KanbanCard({ card, isOwner, onOpen, onDragStart }) {
  const today = new Date().toISOString().split("T")[0];
  const dc = !card.due
    ? "ok"
    : card.due < today
      ? "over"
      : card.due <= addDays(3)
        ? "near"
        : "ok";
  const pc = { high: "#EF4444", mid: "#F59E0B", low: "#10B981" };
  const pl = { high: "高", mid: "中", low: "低" };
  const isUrgent = dc === "over" || dc === "near";
  return (
    <div
      draggable={isOwner}
      onDragStart={(e) => {
        e.dataTransfer.setData("cardId", String(card.id));
        e.dataTransfer.effectAllowed = "move";
        if (onDragStart) onDragStart(card.id);
      }}
      onClick={() => onOpen(card)}
      style={{
        background:
          dc === "over"
            ? "var(--danger-soft, #FEF2F2)"
            : dc === "near"
              ? "var(--note-bg, #FFFBEB)"
              : "var(--card-bg, #fff)",
        borderRadius: 10,
        border: `1px solid ${dc === "over" ? "var(--danger-border, #FECACA)" : dc === "near" ? "var(--note-line, #FDE68A)" : "var(--card-border, #e2e8f0)"}`,
        padding: "12px 14px",
        cursor: isOwner ? "grab" : "pointer",
        transition: "all 0.15s",
        userSelect: "none",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)";
        if (!isUrgent) e.currentTarget.style.borderColor = "var(--line-strong, #cbd5e1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "none";
        if (!isUrgent) e.currentTarget.style.borderColor = "var(--card-border, #e2e8f0)";
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          gap: 8,
          marginBottom: 6,
        }}
      >
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: pc[card.prio],
            marginTop: 5,
            flexShrink: 0,
          }}
        />
        <span
          style={{
            fontSize: 14,
            fontWeight: 600,
            color: "var(--text-primary, #1e293b)",
            lineHeight: 1.4,
            flex: 1,
          }}
        >
          {card.title}
        </span>
      </div>
      {card.desc && (
        <p
          style={{
            margin: "0 0 8px 14px",
            fontSize: 13,
            color: "var(--text-secondary, #64748b)",
            lineHeight: 1.5,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {card.desc}
        </p>
      )}
      <div
        style={{
          display: "flex",
          gap: 6,
          alignItems: "center",
          flexWrap: "wrap",
          paddingLeft: 14,
        }}
      >
        <span
          style={{
            fontSize: 12,
            padding: "2px 7px",
            borderRadius: 8,
            background: pc[card.prio] + "18",
            color: pc[card.prio],
            fontWeight: 600,
          }}
        >
          {pl[card.prio]}
        </span>
        {card.due && (
          <span
            style={{
              fontSize: 12,
              padding: "2px 7px",
              borderRadius: 8,
              fontWeight: 500,
              background:
                dc === "over"
                  ? "#FEF2F2"
                  : dc === "near"
                    ? "#FFFBEB"
                    : "#f1f5f9",
              color:
                dc === "over"
                  ? "#991B1B"
                  : dc === "near"
                    ? "#92400E"
                    : "#64748b",
            }}
          >
            期日 {card.due}
          </span>
        )}
        {card.comments?.length > 0 && (
          <span style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)", marginLeft: "auto" }}>
            コメント {card.comments.length}
          </span>
        )}
      </div>
    </div>
  );
}

export { KanbanCard };
