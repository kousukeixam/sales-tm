import { useState } from "react";
import { Icon } from "../../shared/Icon";
import { useIsMobile } from "../../shared/useIsMobile";
import { KanbanCard } from "./KanbanCard";

function KanbanColumn({
  col,
  cards,
  isOwner,
  onAddCard,
  onOpenCard,
  onDrop,
  onDeleteCol,
  sortValue,
  onSortChange,
}) {
  const isMobile = useIsMobile();
  const [over, setOver] = useState(false);
  const cc = { todo: "#64748b", prog: "#3B82F6", done: "#10B981" };
  const color = cc[col.id] || "#8B5CF6";
  return (
    <div
      style={{
        width: isMobile ? "100%" : 280,
        flexShrink: 0,
        background: "var(--surface-2, #f8fafc)",
        borderRadius: 10,
        border: "1px solid var(--card-border, #e2e8f0)",
        display: "flex",
        flexDirection: "column",
        maxHeight: isMobile ? "none" : "calc(100vh - 280px)",
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragEnter={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const id = parseInt(e.dataTransfer.getData("cardId"));
        if (id) onDrop(id, col.id);
        setOver(false);
      }}
    >
      <div
        style={{
          padding: "14px 16px 12px",
          borderBottom: "1px solid var(--card-border, #e2e8f0)",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: "50%",
            background: color,
          }}
        />
        <span
          style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary, #1e293b)", flex: 1 }}
        >
          {col.name}
        </span>
        <select
          value={sortValue || ""}
          onChange={(e) => onSortChange(col.id, e.target.value)}
          onClick={(e) => e.stopPropagation()}
          style={{
            fontSize: 12,
            color: "var(--text-secondary, #64748b)",
            border: "1px solid var(--card-border, #e2e8f0)",
            borderRadius: 6,
            padding: "2px 4px",
            background: "var(--card-bg, #fff)",
            outline: "none",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          <option value="">並び替え</option>
          <option value="prio">優先度順</option>
          <option value="due">期日順</option>
        </select>
        <span
          style={{
            fontSize: 13,
            color: "var(--text-muted, #94a3b8)",
            background: "var(--card-bg, #fff)",
            border: "1px solid var(--card-border, #e2e8f0)",
            borderRadius: 20,
            padding: "1px 8px",
          }}
        >
          {cards.length}
        </span>
        {isOwner && !["todo", "prog", "done"].includes(col.id) && (
          <button
            onClick={() => onDeleteCol(col.id)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#EF4444",
              padding: "2px 4px",
              borderRadius: 4,
              display: "flex",
              transition: "color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "#991B1B")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#EF4444")}
          >
            <Icon name="x" size={14} />
          </button>
        )}
      </div>
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: 10,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          background: over ? "var(--accent-light, #EFF6FF)" : "transparent",
          transition: "background 0.15s",
          minHeight: 60,
        }}
      >
        {cards.map((c) => (
          <KanbanCard
            key={c.id}
            card={c}
            isOwner={isOwner}
            onOpen={onOpenCard}
          />
        ))}
        {over && (
          <div
            style={{
              height: 56,
              borderRadius: 8,
              border: "2px dashed #93C5FD",
              background: "#DBEAFE",
              flexShrink: 0,
            }}
          />
        )}
      </div>
      {isOwner && (
        <button
          onClick={() => onAddCard(col.id)}
          style={{
            margin: "8px 10px 10px",
            padding: "8px",
            border: "1px dashed var(--line-strong, #cbd5e1)",
            borderRadius: 8,
            background: "transparent",
            color: "var(--text-muted, #94a3b8)",
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontFamily: "inherit",
            transition: "all 0.15s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "var(--accent, #3B82F6)";
            e.currentTarget.style.color = "var(--accent, #3B82F6)";
            e.currentTarget.style.background = "var(--accent-light, #EFF6FF)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "var(--line-strong, #cbd5e1)";
            e.currentTarget.style.color = "var(--text-muted, #94a3b8)";
            e.currentTarget.style.background = "transparent";
          }}
        >
          <Icon name="plus" size={14} />
          タスクを追加
        </button>
      )}
    </div>
  );
}

export { KanbanColumn };
