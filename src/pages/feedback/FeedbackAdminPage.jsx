import { useEffect, useState } from "react";
import { BB, C } from "../../shared/styles";
import { supabase } from "../../supabase";

function FeedbackAdminPage() {
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from("feedback")
        .select("*")
        .order("created_at", { ascending: false });
      if (data) setFeedbacks(data);
      setLoading(false);
    };
    fetch();
  }, []);

  const markAsRead = async (id) => {
    await supabase.from("feedback").update({ is_read: true }).eq("id", id);
    setFeedbacks((p) =>
      p.map((f) => (f.id === id ? { ...f, is_read: true } : f)),
    );
  };

  const unreadCount = feedbacks.filter((f) => !f.is_read).length;

  return (
    <div>
      <div
        style={{
          ...C,
          marginBottom: 16,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
            意見・要望一覧
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
            全{feedbacks.length}件
          </div>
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
          読み込み中...
        </div>
      ) : feedbacks.length === 0 ? (
        <div
          style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}
        >
          意見・要望はまだありません
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {feedbacks.map((f) => (
            <div
              key={f.id}
              style={{
                ...C,
                borderLeft: `4px solid ${f.is_read ? "var(--card-border, #e2e8f0)" : "var(--accent, #3B82F6)"}`,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "var(--accent, #3B82F6)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#fff",
                    fontSize: 14,
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {f.user_name?.[0]}
                </div>
                <div style={{ flex: 1 }}>
                  <div
                    style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary, #1e293b)" }}
                  >
                    {f.user_name}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)" }}>
                    {new Date(f.created_at).toLocaleString("ja-JP")}
                  </div>
                </div>
                {!f.is_read && (
                  <button
                    onClick={() => markAsRead(f.id)}
                    style={{ ...BB, fontSize: 13, padding: "4px 12px" }}
                  >
                    既読にする
                  </button>
                )}
                {f.is_read && (
                  <span style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)" }}>既読</span>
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
                {f.title}
              </div>
              <div
                style={{
                  fontSize: 14,
                  color: "var(--text-body, #475569)",
                  lineHeight: 1.7,
                  whiteSpace: "pre-wrap",
                  background: "var(--surface-2, #f8fafc)",
                  padding: "10px 12px",
                  borderRadius: 8,
                }}
              >
                {f.content}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export { FeedbackAdminPage };
