import { useState } from "react";
import { Icon } from "../../shared/Icon";
import { BP, C, I } from "../../shared/styles";
import { supabase } from "../../supabase";

function FeedbackPage({ currentUser }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [ok, setOk] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!title || !content) return;
    setLoading(true);
    const { error } = await supabase.from("feedback").insert({
      user_id: currentUser.id,
      user_name: currentUser.name,
      title,
      content,
    });
    if (!error) {
      setTitle("");
      setContent("");
      setOk("送信しました！");
      setTimeout(() => setOk(""), 3000);
    }
    setLoading(false);
  };

  return (
    <div style={{ maxWidth: 600 }}>
      <div style={C}>
        <h3
          style={{
            margin: "0 0 20px",
            fontSize: 15,
            fontWeight: 700,
            color: "var(--text-primary, #1e293b)",
          }}
        >
          管理者への意見・要望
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
        <div style={{ marginBottom: 14 }}>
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
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例：業務システムについて"
            style={I}
          />
        </div>
        <div style={{ marginBottom: 20 }}>
          <label
            style={{
              fontSize: 13,
              color: "var(--text-secondary, #64748b)",
              display: "block",
              marginBottom: 5,
            }}
          >
            内容
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="意見・要望・改善提案などを自由に入力してください..."
            rows={6}
            style={{
              ...I,
              resize: "vertical",
              minHeight: 120,
              lineHeight: 1.6,
            }}
          />
        </div>
        <button
          onClick={handleSubmit}
          disabled={loading || !title || !content}
          style={{ ...BP, opacity: loading || !title || !content ? 0.4 : 1 }}
        >
          <Icon name="msg" size={14} />
          {loading ? "送信中..." : "送信する"}
        </button>
      </div>
    </div>
  );
}

export { FeedbackPage };
