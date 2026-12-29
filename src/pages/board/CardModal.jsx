import { useState } from "react";
import { Icon } from "../../shared/Icon";
import { BB, BP, I } from "../../shared/styles";

function CardModal({ card, isOwner, currentUser, onClose, onSave, onDelete }) {
  const isNew = !card?.id;
  const [title, setTitle] = useState(card?.title || "");
  const [desc, setDesc] = useState(card?.desc || "");
  const [prio, setPrio] = useState(card?.prio || "mid");
  const [due, setDue] = useState(card?.due || "");
  const [comments, setComments] = useState(card?.comments || []);
  const [newCmt, setNewCmt] = useState("");
  const pm = {
    high: { bg: "#FEF2F2", c: "#991B1B", l: "優先度 高" },
    mid: { bg: "#FFFBEB", c: "#92400E", l: "優先度 中" },
    low: { bg: "#F0FDF4", c: "#166534", l: "優先度 低" },
  };
  const addCmt = () => {
    if (!newCmt.trim()) return;
    setComments((p) => [
      ...p,
      {
        id: Date.now(),
        author: currentUser.name,
        text: newCmt.trim(),
        at: new Date().toISOString().split("T")[0],
      },
    ]);
    setNewCmt("");
  };
  const [saving, setSaving] = useState(false);
  const save = async () => {
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      await onSave({ ...card, title: title.trim(), desc, prio, due, comments });
      onClose();
    } catch (e) {
      console.error("カード保存エラー:", e);
      alert("保存に失敗しました。もう一度お試しください。");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
        fontFamily: "inherit",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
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
            {isNew ? "タスクを追加" : isOwner ? "タスクを編集" : "タスクを閲覧"}
          </h3>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-muted, #94a3b8)",
              display: "flex",
              padding: 4,
            }}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        {isOwner ? (
          <>
            <div style={{ marginBottom: 14 }}>
              <label
                style={{
                  fontSize: 13,
                  color: "var(--text-secondary, #64748b)",
                  display: "block",
                  marginBottom: 5,
                }}
              >
                タイトル <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="タスクのタイトル"
                style={I}
                autoFocus
              />
            </div>
            <div style={{ marginBottom: 14 }}>
              <label
                style={{
                  fontSize: 13,
                  color: "var(--text-secondary, #64748b)",
                  display: "block",
                  marginBottom: 5,
                }}
              >
                説明
              </label>
              <textarea
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="詳細・メモ（任意）"
                rows={3}
                style={{
                  ...I,
                  resize: "vertical",
                  minHeight: 72,
                  lineHeight: 1.6,
                }}
              />
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                marginBottom: 14,
              }}
            >
              <div>
                <label
                  style={{
                    fontSize: 13,
                    color: "var(--text-secondary, #64748b)",
                    display: "block",
                    marginBottom: 5,
                  }}
                >
                  優先度
                </label>
                <select
                  value={prio}
                  onChange={(e) => setPrio(e.target.value)}
                  style={I}
                >
                  <option value="high">高</option>
                  <option value="mid">中</option>
                  <option value="low">低</option>
                </select>
              </div>
              <div>
                <label
                  style={{
                    fontSize: 13,
                    color: "var(--text-secondary, #64748b)",
                    display: "block",
                    marginBottom: 5,
                  }}
                >
                  期日
                </label>
                <input
                  type="date"
                  value={due}
                  onChange={(e) => setDue(e.target.value)}
                  style={I}
                />
              </div>
            </div>
          </>
        ) : (
          <div
            style={{
              background: "var(--surface-2, #f8fafc)",
              borderRadius: 10,
              padding: 16,
              marginBottom: 20,
            }}
          >
            <div
              style={{
                fontSize: 15,
                fontWeight: 700,
                color: "var(--text-primary, #1e293b)",
                marginBottom: 8,
              }}
            >
              {card?.title}
            </div>
            {card?.desc && (
              <p
                style={{
                  margin: "0 0 10px",
                  fontSize: 14,
                  color: "var(--text-secondary, #64748b)",
                  lineHeight: 1.6,
                }}
              >
                {card.desc}
              </p>
            )}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span
                style={{
                  fontSize: 13,
                  padding: "3px 10px",
                  borderRadius: 20,
                  background: pm[card?.prio || "mid"].bg,
                  color: pm[card?.prio || "mid"].c,
                  fontWeight: 600,
                }}
              >
                {pm[card?.prio || "mid"].l}
              </span>
              {card?.due && (
                <span
                  style={{
                    fontSize: 13,
                    padding: "3px 10px",
                    borderRadius: 20,
                    background: "var(--accent-light, #EFF6FF)",
                    color: "#1D4ED8",
                    fontWeight: 600,
                  }}
                >
                  期日 {card.due}
                </span>
              )}
            </div>
          </div>
        )}
        <div style={{ borderTop: "1px solid var(--line-soft, #f1f5f9)", paddingTop: 16 }}>
          <div
            style={{
              fontSize: 13,
              color: "var(--text-secondary, #64748b)",
              fontWeight: 600,
              marginBottom: 10,
            }}
          >
            コメント（{comments.length}件）
          </div>
          {comments.length > 0 && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                marginBottom: 12,
              }}
            >
              {comments.map((c) => (
                <div
                  key={c.id}
                  style={{
                    background:
                      c.author === currentUser.name ? "var(--accent-light, #EFF6FF)" : "#f8fafc",
                    borderRadius: 8,
                    padding: "10px 12px",
                    border: `1px solid ${c.author === currentUser.name ? "var(--accent-border, #BFDBFE)" : "var(--card-border, #e2e8f0)"}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginBottom: 4,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 600,
                        color: "var(--text-primary, #1e293b)",
                      }}
                    >
                      {c.author}
                    </span>
                    <span style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)" }}>
                      {c.at}
                    </span>
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 14,
                      color: "#374151",
                      lineHeight: 1.6,
                    }}
                  >
                    {c.text}
                  </p>
                </div>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={newCmt}
              onChange={(e) => setNewCmt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && addCmt()}
              placeholder="コメントを追加（Enter で送信）..."
              style={{ ...I, flex: 1 }}
            />
            <button
              onClick={addCmt}
              disabled={!newCmt.trim()}
              style={{
                ...BP,
                padding: "9px 14px",
                opacity: newCmt.trim() ? 1 : 0.4,
              }}
            >
              <Icon name="msg" size={14} />
            </button>
          </div>
        </div>
        {isOwner ? (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 20,
              paddingTop: 16,
              borderTop: "1px solid var(--line-soft, #f1f5f9)",
            }}
          >
            <div>
              {!isNew && (
                <button
                  onClick={() => {
                    onDelete(card.id);
                    onClose();
                  }}
                  style={{ ...BB, color: "var(--danger, #DC2626)", borderColor: "var(--danger-border, #FECACA)" }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.background = "var(--danger-soft, #FEF2F2)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.background = "var(--card-bg, #fff)")
                  }
                >
                  <Icon name="trash" size={14} />
                  削除
                </button>
              )}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={onClose} style={BB}>
                キャンセル
              </button>
              <button
                onClick={save}
                disabled={!title.trim() || saving}
                style={{ ...BP, opacity: title.trim() && !saving ? 1 : 0.4 }}
              >
                <Icon name="save" size={14} />
                {saving ? "保存中..." : "保存"}
              </button>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: 16,
            }}
          >
            <button onClick={onClose} style={BB}>
              閉じる
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export { CardModal };
