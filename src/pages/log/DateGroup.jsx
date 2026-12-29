import { useState } from "react";
import { Icon } from "../../shared/Icon";
import { BB } from "../../shared/styles";
import { LogCard } from "./LogCard";

function DateGroup({
  date,
  recs,
  currentUser,
  onDelete,
  onSaveManagerComment,
  onSaveDayComment,
  onUpdateMemberComment,
  onEditLog,
  onDuplicate,
  onTagClick,
}) {
  const [editDay, setEditDay] = useState(false);
  const [dayDraft, setDayDraft] = useState(recs[0]?.managerDayComment || "");
  const isAdmin =
    currentUser.role === "admin" || currentUser.role === "superadmin";
  const totMins = recs.reduce((s, r) => s + r.minutes, 0);
  const memberDayComment = recs[0]?.dayComment || "";
  const managerDayComment = recs[0]?.managerDayComment || "";
  const userName = recs[0]?.user;
  const userIdForComment = recs[0]?.userId;
  const [editMemberComment, setEditMemberComment] = useState(false);
  const [memberCommentDraft, setMemberCommentDraft] = useState(memberDayComment);
  // 振り返り・総括は、書かれているとき（または編集中）だけ表示する
  const showMember = !!memberDayComment || editMemberComment;
  const showManager = !!managerDayComment || editDay;
  return (
    <div
      style={{
        marginBottom: 16,
        background: "var(--card-bg, #fff)",
        borderRadius: 10,
        border: "1px solid var(--card-border, #e2e8f0)",
        boxShadow: "0 1px 2px rgba(19,32,58,0.06)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "4px 10px",
          padding: "14px 16px 10px",
          borderBottom: "1px solid var(--line-soft, #f1f5f9)",
        }}
      >
        <span style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
          {(() => {
            // 表示用：2026-11-02 → 11月2日（月）
            const d = new Date(`${date}T00:00:00`);
            return isNaN(d)
              ? date
              : `${d.getMonth() + 1}月${d.getDate()}日（${"日月火水木金土"[d.getDay()]}）`;
          })()}
        </span>
        <span style={{ fontSize: 13.5, color: "var(--text-secondary, #64748b)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
          {recs.length}件{"  "}{Math.floor(totMins / 60) > 0 ? `${Math.floor(totMins / 60)}時間` : ""}
          {totMins % 60 > 0 || totMins === 0 ? `${totMins % 60}分` : ""}
        </span>
        {onDuplicate && recs.some((r) => r.user === currentUser.name) && (
          <button
            onClick={() => onDuplicate(recs)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              fontSize: 12,
              color: "var(--accent, #3B82F6)",
              background: "var(--accent-light, #EFF6FF)",
              border: "1px solid var(--accent-border, #BFDBFE)",
              borderRadius: 6,
              padding: "3px 10px",
              cursor: "pointer",
              fontFamily: "inherit",
              whiteSpace: "nowrap",
            }}
          >
            この日を複製
          </button>
        )}
      </div>
      <div>
        {recs.map((rec) => (
          <LogCard
            key={rec.id}
            rec={rec}
            isAdmin={isAdmin}
            canEdit={isAdmin || rec.user === currentUser.name}
            onDelete={onDelete}
            onSaveManagerComment={onSaveManagerComment}
            onEditLog={onEditLog}
            onDuplicateRow={onDuplicate ? (r) => onDuplicate(recs, r) : null}
            onTagClick={onTagClick}
          />
        ))}
      </div>
      {(showMember || showManager) && (
      <div
        style={{
          borderTop: "1px solid var(--line-soft, #f1f5f9)",
          padding: "12px 16px 14px",
        }}
      >
        <div
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: "var(--text-secondary, #64748b)",
            display: "flex",
            alignItems: "center",
            gap: 5,
            marginBottom: 10,
          }}
        >
          <Icon name="msg" size={13} />
          本日の振り返り・総括
        </div>
        {showMember && (
        <div style={{ marginBottom: showManager ? 10 : 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginBottom: 4,
            }}
          >
            <div
              style={{
                fontSize: 12,
                color: "var(--text-muted, #94a3b8)",
                fontWeight: 600,
              }}
            >
              メンバーの振り返り
            </div>
            {onUpdateMemberComment && memberDayComment && !editMemberComment && (
              <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
                <button
                  onClick={() => {
                    setMemberCommentDraft(memberDayComment);
                    setEditMemberComment(true);
                  }}
                  style={{
                    fontSize: 12, color: "var(--accent, #3B82F6)", background: "none",
                    border: "none", cursor: "pointer", fontFamily: "inherit",
                    padding: "2px 4px",
                  }}
                >
                  編集
                </button>
                <button
                  onClick={() => {
                    if (window.confirm("振り返りコメントを削除しますか？")) {
                      onUpdateMemberComment(date, userName, "", userIdForComment);
                    }
                  }}
                  style={{
                    fontSize: 12, color: "var(--danger, #DC2626)", background: "none",
                    border: "none", cursor: "pointer", fontFamily: "inherit",
                    padding: "2px 4px",
                  }}
                >
                  削除
                </button>
              </div>
            )}
          </div>
          {editMemberComment ? (
            <div>
              <textarea
                value={memberCommentDraft}
                onChange={(e) => setMemberCommentDraft(e.target.value)}
                style={{
                  width: "100%", minHeight: 80, fontSize: 14, padding: "10px 12px",
                  borderRadius: 8, border: "1px solid var(--card-border, #e2e8f0)", fontFamily: "inherit",
                  resize: "vertical", boxSizing: "border-box",
                }}
              />
              <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                <button
                  onClick={() => {
                    onUpdateMemberComment(date, userName, memberCommentDraft, userIdForComment);
                    setEditMemberComment(false);
                  }}
                  style={{
                    fontSize: 13, padding: "5px 14px", borderRadius: 6,
                    border: "none", background: "var(--accent, #3B82F6)", color: "#fff",
                    cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  保存
                </button>
                <button
                  onClick={() => setEditMemberComment(false)}
                  style={{
                    fontSize: 13, padding: "5px 14px", borderRadius: 6,
                    border: "1px solid var(--card-border, #e2e8f0)", background: "var(--card-bg, #fff)", color: "var(--text-secondary, #64748b)",
                    cursor: "pointer", fontFamily: "inherit",
                  }}
                >
                  キャンセル
                </button>
              </div>
            </div>
          ) : (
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
              {memberDayComment}
            </div>
          )}
        </div>
        )}
        {showManager && (
        <div
          style={{
            background: "var(--note-bg, #FFFBEB)",
            border: "1px solid var(--note-line, #FDE68A)",
            borderRadius: 8,
            padding: "10px 14px",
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
              上司からの総括コメント
            </span>
            {isAdmin && !editDay && (
              <button
                onClick={() => setEditDay(true)}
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
                {managerDayComment ? "編集" : "総括コメントを追加"}
              </button>
            )}
          </div>
          {editDay ? (
            <div>
              <textarea
                value={dayDraft}
                onChange={(e) => setDayDraft(e.target.value)}
                autoFocus
                rows={3}
                placeholder="この日の業務全体への総括コメントを入力..."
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
                    onSaveDayComment(date, recs[0]?.user, dayDraft);
                    setEditDay(false);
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
                    setDayDraft(managerDayComment);
                    setEditDay(false);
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
          ) : (
            <div style={{ fontSize: 14, color: "var(--note-ink, #92400E)", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>
              {managerDayComment}
            </div>
          )}
        </div>
        )}
      </div>
      )}
      {isAdmin && !showManager && (
        <div style={{ display: "flex", justifyContent: "flex-end", padding: "0 16px 12px" }}>
          <button
            onClick={() => setEditDay(true)}
            style={{ ...BB, padding: "6px 12px", fontSize: 13 }}
          >
            総括コメントを追加
          </button>
        </div>
      )}
    </div>
  );
}

export { DateGroup };
