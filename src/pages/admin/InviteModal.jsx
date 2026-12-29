import { useState } from "react";
import { Icon } from "../../shared/Icon";
import { BB, BP, I } from "../../shared/styles";
import { supabase } from "../../supabase";

function InviteModal({ onClose, currentUserRole }) {
  const INVITABLE_ROLES = {
    admin: [
      { value: "admin", label: "上司" },
      { value: "member", label: "部下" },
    ],
    manager: [{ value: "member", label: "部下" }],
    superadmin: [
      { value: "admin", label: "上司" },
      { value: "member", label: "部下" },
    ],
  };
  const selectableRoles = INVITABLE_ROLES[currentUserRole] ?? [];
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState(selectableRoles[0]?.value ?? "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  if (selectableRoles.length === 0) return null;

  const handleInvite = async () => {
    if (!email) return;
    setLoading(true);
    setMessage(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/invite-user`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({ email, name, role }),
        },
      );
      const result = await res.json();
      if (!res.ok) throw new Error(result.error);
      setMessage({
        type: "success",
        text: `${email} に招待メールを送信しました`,
      });
      setEmail("");
      setName("");
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    } finally {
      setLoading(false);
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
          width: 440,
          maxWidth: "95vw",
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
            ユーザーを招待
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

        <div style={{ marginBottom: 14 }}>
          <label
            style={{
              fontSize: 13,
              color: "var(--text-secondary, #64748b)",
              display: "block",
              marginBottom: 5,
            }}
          >
            名前（任意）
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="山田 太郎"
            style={I}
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
            メールアドレス <span style={{ color: "#EF4444" }}>*</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@email.com"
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
            ロール
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={I}
          >
            {selectableRoles.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>

        {message && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 8,
              marginBottom: 16,
              fontSize: 14,
              background: message.type === "success" ? "#DCFCE7" : "#FEF2F2",
              color: message.type === "success" ? "#15803D" : "#991B1B",
              border: `1px solid ${message.type === "success" ? "#BBF7D0" : "#FECACA"}`,
            }}
          >
            {message.text}
          </div>
        )}

        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
          <button onClick={onClose} style={BB}>
            キャンセル
          </button>
          <button
            onClick={handleInvite}
            disabled={loading || !email}
            style={{ ...BP, opacity: loading || !email ? 0.4 : 1 }}
          >
            {loading ? "送信中..." : "招待メールを送る"}
          </button>
        </div>
      </div>
    </div>
  );
}

export { InviteModal };
