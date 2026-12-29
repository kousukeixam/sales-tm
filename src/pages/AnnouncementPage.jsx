import { useEffect, useState } from "react";
import { Icon } from "../shared/Icon";
import { BB, BP, C, I } from "../shared/styles";
import { withRetry, withTimeout } from "../shared/utils";
import { supabase } from "../supabase";

function AnnouncementPage({ currentUser, groups, isSA }) {
  const [announcements, setAnnouncements] = useState([]);
  const [reads, setReads] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadSeconds, setLoadSeconds] = useState(0);
  const [form, setForm] = useState({
    title: "",
    content: "",
    priority: "normal",
    target_group_id: "",
  });
  const [posting, setPosting] = useState(false);
  const [ok, setOk] = useState("");
  const [editId, setEditId] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    setLoadError(false);
    setLoadSeconds(0);
    const timer = setInterval(() => setLoadSeconds((s) => s + 1), 1000);
    try {
      const { data: ann } = await withRetry(
        () => withTimeout(
          supabase.from("announcements").select("*").order("created_at", { ascending: false }),
          10000,
        ),
        1,
        800,
      );
      const { data: rd } = await withRetry(
        () => withTimeout(
          supabase.from("announcement_reads").select("announcement_id").eq("user_id", currentUser.id),
          10000,
        ),
        1,
        800,
      );
      if (ann) setAnnouncements(ann);
      if (rd) setReads(new Set(rd.map((r) => r.announcement_id)));
    } catch (e) {
      console.error("お知らせの取得に失敗しました:", e);
      setLoadError(true);
    } finally {
      clearInterval(timer);
      setLoading(false);
      setLoadSeconds(0);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const markRead = async (id) => {
    if (reads.has(id)) return;
    await supabase
      .from("announcement_reads")
      .insert({ announcement_id: id, user_id: currentUser.id });
    setReads((p) => new Set([...p, id]));
  };

  const handlePost = async () => {
    if (!form.title || !form.content) return;
    setPosting(true);
    if (editId) {
      const { error } = await supabase
        .from("announcements")
        .update({
          title: form.title,
          content: form.content,
          priority: form.priority,
          target_group_id: form.target_group_id
            ? parseInt(form.target_group_id)
            : null,
        })
        .eq("id", editId);
      if (!error) {
        setAnnouncements((p) =>
          p.map((a) =>
            a.id === editId
              ? {
                  ...a,
                  ...form,
                  target_group_id: form.target_group_id
                    ? parseInt(form.target_group_id)
                    : null,
                }
              : a,
          ),
        );
        setOk("更新しました！");
      }
      setEditId(null);
    } else {
      const { data, error } = await supabase
        .from("announcements")
        .insert({
          title: form.title,
          content: form.content,
          priority: form.priority,
          target_group_id: form.target_group_id
            ? parseInt(form.target_group_id)
            : null,
          created_by: currentUser.id,
        })
        .select()
        .single();
      if (!error && data) {
        setAnnouncements((p) => [data, ...p]);
        setOk("投稿しました！");
      }
    }
    setForm({
      title: "",
      content: "",
      priority: "normal",
      target_group_id: "",
    });
    setPosting(false);
    setTimeout(() => setOk(""), 2000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("このお知らせを削除しますか？")) return;
    await supabase.from("announcements").delete().eq("id", id);
    setAnnouncements((p) => p.filter((a) => a.id !== id));
  };

  const priorityStyle = {
    normal: {
      bg: "#EFF6FF",
      color: "#1D4ED8",
      border: "#BFDBFE",
      label: "通常",
    },
    important: {
      bg: "#FEF3C7",
      color: "#D97706",
      border: "#FDE68A",
      label: "重要",
    },
    urgent: {
      bg: "#FEF2F2",
      color: "#991B1B",
      border: "#FECACA",
      label: "緊急",
    },
  };

  const visibleAnnouncements = announcements.filter((a) => {
    if (!a.target_group_id) return true;
    return String(a.target_group_id) === String(currentUser.groupId) || isSA;
  });

  const unreadCount = visibleAnnouncements.filter(
    (a) => !reads.has(a.id),
  ).length;

  return (
    <div>
      {isSA && (
        <div style={{ ...C, marginBottom: 20 }}>
          <h3
            style={{
              margin: "0 0 16px",
              fontSize: 15,
              fontWeight: 700,
              color: "var(--text-primary, #1e293b)",
            }}
          >
            {editId ? "お知らせを編集" : "お知らせを投稿"}
          </h3>
          {ok && (
            <div
              style={{
                background: "#DCFCE7",
                border: "1px solid #BBF7D0",
                borderRadius: 8,
                padding: "10px 14px",
                marginBottom: 14,
                color: "#15803D",
                fontSize: 14,
              }}
            >
              {ok}
            </div>
          )}
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                fontSize: 13,
                color: "var(--text-secondary, #64748b)",
                display: "block",
                marginBottom: 5,
              }}
            >
              タイトル
            </label>
            <input
              value={form.title}
              onChange={(e) =>
                setForm((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="お知らせのタイトル"
              style={I}
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                fontSize: 13,
                color: "var(--text-secondary, #64748b)",
                display: "block",
                marginBottom: 5,
              }}
            >
              本文
            </label>
            <textarea
              value={form.content}
              onChange={(e) =>
                setForm((p) => ({ ...p, content: e.target.value }))
              }
              rows={4}
              placeholder="お知らせの内容を入力..."
              style={{
                ...I,
                resize: "vertical",
                minHeight: 80,
                lineHeight: 1.6,
              }}
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
              marginBottom: 16,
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
                重要度
              </label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm((p) => ({ ...p, priority: e.target.value }))
                }
                style={I}
              >
                <option value="normal">通常</option>
                <option value="important">重要</option>
                <option value="urgent">緊急</option>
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
                対象グループ
              </label>
              <select
                value={form.target_group_id}
                onChange={(e) =>
                  setForm((p) => ({ ...p, target_group_id: e.target.value }))
                }
                style={I}
              >
                <option value="">全員</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={handlePost}
              disabled={posting || !form.title || !form.content}
              style={{
                ...BP,
                opacity: posting || !form.title || !form.content ? 0.4 : 1,
              }}
            >
              <Icon name="msg" size={14} />
              {editId ? "更新する" : "投稿する"}
            </button>
            {editId && (
              <button
                onClick={() => {
                  setEditId(null);
                  setForm({
                    title: "",
                    content: "",
                    priority: "normal",
                    target_group_id: "",
                  });
                }}
                style={BB}
              >
                キャンセル
              </button>
            )}
          </div>
        </div>
      )}

      <div
        style={{
          ...C,
          marginBottom: 16,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
          お知らせ一覧
        </div>
        {unreadCount > 0 && (
          <span
            style={{
              background: "#EF4444",
              color: "#fff",
              fontSize: 13,
              fontWeight: 700,
              padding: "2px 10px",
              borderRadius: 20,
            }}
          >
            未読 {unreadCount}件
          </span>
        )}
      </div>

      {loading ? (
        <div
          style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}
        >
          読み込み中...（{loadSeconds}秒経過）
        </div>
      ) : loadError ? (
        <div style={{ ...C, textAlign: "center", padding: 48 }}>
          <p style={{ color: "var(--text-muted, #94a3b8)", marginBottom: 14, fontSize: 14 }}>
            読み込みに時間がかかっています。通信状況をご確認の上、再試行してください。
          </p>
          <button onClick={fetchAll} style={BP}>
            再試行
          </button>
        </div>
      ) : visibleAnnouncements.length === 0 ? (
        <div
          style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}
        >
          お知らせはありません
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {visibleAnnouncements.map((a) => {
            const ps = priorityStyle[a.priority] || priorityStyle.normal;
            const isRead = reads.has(a.id);
            const targetGroup = groups.find((g) => g.id === a.target_group_id);
            return (
              <div
                key={a.id}
                onClick={() => markRead(a.id)}
                style={{
                  ...C,
                  borderLeft: `4px solid ${isRead ? "var(--card-border, #e2e8f0)" : ps.border}`,
                  cursor: "pointer",
                  opacity: isRead ? 0.85 : 1,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                        marginBottom: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          padding: "2px 9px",
                          borderRadius: 20,
                          background: ps.bg,
                          color: ps.color,
                          border: `1px solid ${ps.border}`,
                        }}
                      >
                        {ps.label}
                      </span>
                      {targetGroup && (
                        <span
                          style={{
                            fontSize: 12,
                            padding: "2px 9px",
                            borderRadius: 20,
                            background: "var(--surface-3, #f1f5f9)",
                            color: "var(--text-secondary, #64748b)",
                            border: "1px solid var(--card-border, #e2e8f0)",
                          }}
                        >
                          宛先：{targetGroup.name}
                        </span>
                      )}
                      {!targetGroup && (
                        <span
                          style={{
                            fontSize: 12,
                            padding: "2px 9px",
                            borderRadius: 20,
                            background: "var(--surface-3, #f1f5f9)",
                            color: "var(--text-secondary, #64748b)",
                            border: "1px solid var(--card-border, #e2e8f0)",
                          }}
                        >
                          宛先：全員
                        </span>
                      )}
                      {!isRead && (
                        <span
                          style={{
                            fontSize: 11,
                            background: "#EF4444",
                            color: "#fff",
                            padding: "1px 7px",
                            borderRadius: 8,
                            fontWeight: 700,
                          }}
                        >
                          NEW
                        </span>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: 15,
                        fontWeight: 700,
                        color: "var(--text-primary, #1e293b)",
                        marginBottom: 8,
                      }}
                    >
                      {a.title}
                    </div>
                    <div
                      style={{
                        fontSize: 14,
                        color: "var(--text-body, #475569)",
                        lineHeight: 1.7,
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {a.content}
                    </div>
                  </div>
                  {isSA && (
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditId(a.id);
                          setForm({
                            title: a.title,
                            content: a.content,
                            priority: a.priority,
                            target_group_id: a.target_group_id
                              ? String(a.target_group_id)
                              : "",
                          });
                        }}
                        style={{
                          ...BB,
                          padding: "4px 10px",
                          fontSize: 13,
                          gap: 4,
                        }}
                      >
                        <Icon name="edit" size={12} />
                        編集
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(a.id);
                        }}
                        style={{
                          ...BB,
                          padding: "4px 10px",
                          fontSize: 13,
                          gap: 4,
                          color: "var(--danger, #DC2626)",
                          borderColor: "var(--danger-border, #FECACA)",
                        }}
                        onMouseEnter={(e) =>
                          (e.currentTarget.style.background = "var(--danger-soft, #FEF2F2)")
                        }
                        onMouseLeave={(e) =>
                          (e.currentTarget.style.background = "var(--card-bg, #fff)")
                        }
                      >
                        <Icon name="trash" size={12} />
                        削除
                      </button>
                    </div>
                  )}
                </div>
                <div
                  style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)", textAlign: "right" }}
                >
                  {new Date(a.created_at).toLocaleString("ja-JP")}
                  {isRead && <span style={{ marginLeft: 8 }}>✓ 既読</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export { AnnouncementPage };
