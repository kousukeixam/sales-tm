import { useState } from "react";
import { CATEGORIES } from "../../shared/constants";
import { Icon } from "../../shared/Icon";
import { useIsMobile } from "../../shared/useIsMobile";
import { EditLogForm } from "./EditLogForm";

function LogCard({
  rec,
  canEdit,
  isAdmin,
  onDelete,
  onSaveManagerComment,
  onEditLog,
  onDuplicateRow,
  onTagClick,
}) {
  const isMobile = useIsMobile();
  const [editModal, setEditModal] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(rec.managerComment || "");
  const cat = CATEGORIES[rec.cat] || {
    color: "var(--text-muted, #94a3b8)",
    bg: "#f8fafc",
    label: "その他",
  };
  return (
    <div
      style={{
        borderBottom: "1px solid var(--line-soft, #f1f5f9)",
        transition: "background 0.15s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--surface-2, #fafafa)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "var(--card-bg, #fff)")}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: isMobile ? "wrap" : "nowrap",
          gap: isMobile ? "4px 10px" : 10,
          padding: "11px 16px",
          cursor: "pointer",
        }}
        onClick={() => setExpanded((x) => !x)}
      >
        <span
          style={{
            width: isMobile ? "auto" : 92,
            flexShrink: 0,
            fontSize: 14,
            color: "var(--text-secondary, #64748b)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {rec.start}〜{rec.end}
        </span>
        <div style={{ flex: isMobile ? "1 1 60%" : 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 15,
              color: "var(--text-primary, #1e293b)",
              fontWeight: 600,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {rec.task.split(/(#[^\s#]+)/g).map((part, i) =>
              part.startsWith("#") ? (
                <span
                  key={i}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTagClick?.(part.slice(1));
                  }}
                  style={{
                    color: "var(--accent-ink, #1D4ED8)",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </div>
          {rec.detail && !expanded && (
            <div
              style={{
                fontSize: 13,
                color: "var(--text-secondary, #64748b)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                marginTop: 1,
              }}
            >
              {rec.detail}
            </div>
          )}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexShrink: 0,
            marginLeft: isMobile ? "auto" : 0,
          }}
        >
          {rec.managerComment && (
            <span
              style={{
                fontSize: 11,
                background: "var(--note-bg, #FEF3C7)",
                color: "var(--note-ink, #D97706)",
                padding: "2px 6px",
                borderRadius: 4,
                border: "1px solid var(--note-line, #FDE68A)",
                fontWeight: 600,
              }}
            >
              上司コメントあり
            </span>
          )}
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              fontSize: 13,
              fontWeight: 700,
              color: "var(--text-secondary, #64748b)",
              whiteSpace: "nowrap",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 20,
                height: 20,
                borderRadius: 4,
                background: cat.color,
                color: "#fff",
                fontSize: 12,
              }}
            >
              {rec.cat === "other" ? "-" : rec.cat}
            </span>
            {cat.label}
          </span>
          <span
            style={{
              fontSize: 13,
              color: "var(--text-secondary, #64748b)",
              width: 36,
              textAlign: "right",
            }}
          >
            {rec.minutes}分
          </span>
          <span
            style={{
              fontSize: 11,
              color: "var(--text-muted, #94a3b8)",
              transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.2s",
              display: "inline-block",
            }}
          >
            ▼
          </span>
        </div>
      </div>
      {expanded && (
        <div
          style={{
            padding: "0 16px 14px 28px",
            borderTop: "1px solid #f8fafc",
          }}
        >
          {rec.detail && (
            <div style={{ marginBottom: 12 }}>
              <div
                style={{
                  fontSize: 12,
                  color: "var(--text-muted, #94a3b8)",
                  fontWeight: 600,
                  marginBottom: 4,
                }}
              >
                詳細
              </div>
              <div
                style={{
                  fontSize: 14,
                  color: "var(--text-body, #475569)",
                  lineHeight: 1.7,
                  background: "var(--surface-2, #f8fafc)",
                  padding: "10px 12px",
                  borderRadius: 8,
                  whiteSpace: "pre-wrap",
                }}
              >
                {rec.detail}
              </div>
            </div>
          )}
          <div
            style={{
              background: "var(--note-bg, #FFFBEB)",
              border: "1px solid var(--note-line, #FDE68A)",
              borderRadius: 8,
              padding: "10px 14px",
              marginBottom: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 6,
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--note-ink, #D97706)" }}>
                上司コメント（この業務について）
              </span>
              {isAdmin && !editing && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditing(true);
                  }}
                  style={{
                    fontSize: 12,
                    color: "var(--note-ink, #D97706)",
                    background: "var(--note-bg, #FEF3C7)",
                    border: "1px solid var(--note-line, #FDE68A)",
                    borderRadius: 5,
                    padding: "3px 8px",
                    cursor: "pointer",
                  }}
                >
                  {rec.managerComment ? "編集" : "コメントを追加"}
                </button>
              )}
            </div>
            {editing ? (
              <div onClick={(e) => e.stopPropagation()}>
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  autoFocus
                  rows={3}
                  placeholder="この業務へのフィードバックを入力..."
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 7,
                    border: "1px solid var(--note-line, #FDE68A)",
                    fontSize: 14,
                    outline: "none",
                    resize: "vertical",
                    fontFamily: "inherit",
                    background: "var(--card-bg, #fff)",
                    boxSizing: "border-box",
                    lineHeight: 1.6,
                  }}
                />
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button
                    onClick={() => {
                      onSaveManagerComment(rec.id, draft);
                      setEditing(false);
                    }}
                    style={{
                      padding: "6px 14px",
                      background: "#F59E0B",
                      color: "#fff",
                      border: "none",
                      borderRadius: 7,
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    保存
                  </button>
                  <button
                    onClick={() => {
                      setDraft(rec.managerComment || "");
                      setEditing(false);
                    }}
                    style={{
                      padding: "6px 14px",
                      background: "var(--surface-3, #f1f5f9)",
                      color: "var(--text-secondary, #64748b)",
                      border: "none",
                      borderRadius: 7,
                      fontSize: 13,
                      cursor: "pointer",
                    }}
                  >
                    キャンセル
                  </button>
                </div>
              </div>
            ) : rec.managerComment ? (
              <div style={{ fontSize: 14, color: "var(--note-ink, #92400E)", lineHeight: 1.7 }}>
                {rec.managerComment}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: "var(--note-ink, #D97706)", opacity: 0.5 }}>
                {isAdmin
                  ? "（コメントを追加できます）"
                  : "（上司からのコメントはまだありません）"}
              </div>
            )}
          </div>
          {canEdit && (
            <div
              style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}
            >
              {rec.task !== "（コメントのみ）" && onDuplicateRow && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDuplicateRow(rec);
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    fontSize: 13,
                    color: "var(--accent, #3B82F6)",
                    background: "var(--accent-light, #EFF6FF)",
                    border: "1px solid var(--accent-border, #BFDBFE)",
                    borderRadius: 7,
                    padding: "5px 10px",
                    cursor: "pointer",
                  }}
                >
                  この行を複製
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setEditModal(true);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 13,
                  color: "var(--accent, #3B82F6)",
                  background: "var(--accent-light, #EFF6FF)",
                  border: "1px solid var(--accent-border, #BFDBFE)",
                  borderRadius: 7,
                  padding: "5px 10px",
                  cursor: "pointer",
                }}
              >
                <Icon name="edit" size={13} />
                編集
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(rec.id);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: 13,
                  color: "var(--danger, #DC2626)",
                  background: "var(--card-bg, #fff)",
                  border: "1px solid var(--danger-border, #FECACA)",
                  borderRadius: 7,
                  padding: "5px 10px",
                  cursor: "pointer",
                }}
              >
                <Icon name="trash" size={13} />
                削除
              </button>
            </div>
          )}
          {editModal && (
            <div
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.45)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 200,
              }}
              onClick={(e) =>
                e.target === e.currentTarget && setEditModal(false)
              }
            >
              <div
                style={{
                  background: "var(--card-bg, #fff)",
                  borderRadius: 12,
                  padding: 28,
                  width: 520,
                  maxWidth: "95vw",
                  maxHeight: "88vh",
                  overflow: "auto",
                  boxShadow: "0 24px 64px rgba(0,0,0,0.22)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 20,
                  }}
                >
                  <h3
                    style={{
                      margin: 0,
                      fontSize: 16,
                      fontWeight: 700,
                      color: "var(--text-primary, #1e293b)",
                    }}
                  >
                    業務を編集
                  </h3>
                  <button
                    onClick={() => setEditModal(false)}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--text-muted, #94a3b8)",
                    }}
                  >
                    <Icon name="x" size={18} />
                  </button>
                </div>
                <EditLogForm
                  rec={rec}
                  onSave={(updated) => {
                    onEditLog(updated);
                    setEditModal(false);
                  }}
                  onCancel={() => setEditModal(false)}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export { LogCard };
