import { useState } from "react";
import { Icon } from "../../shared/Icon";
import { BB, BP, I } from "../../shared/styles";
import { supabase } from "../../supabase";

function EditUserModal({ user, groups, allUsers, onClose, onSave }) {
  const [form, setForm] = useState({
    name: user.name || "",
    email: user.email || "",
    role: user.role || "member",
    group_id: user.group_id ? String(user.group_id) : "",
    manager_id: user.manager_id || "",
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const managers = allUsers.filter(
    (u) => u.role === "admin" && u.id !== user.id,
  );

  const handleSave = async () => {
    setLoading(true);
    setMessage(null);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          name: form.name,
          role: form.role,
          group_id: form.group_id ? parseInt(form.group_id) : null,
          manager_id: form.manager_id || null,
        })
        .eq("id", user.id);
      if (error) throw error;
      onSave({
        ...user,
        ...form,
        group_id: form.group_id ? parseInt(form.group_id) : null,
      });
      setMessage({ type: "success", text: "保存しました！" });
      setTimeout(() => onClose(), 1000);
    } catch (err) {
      setMessage({ type: "error", text: "保存に失敗しました: " + err.message });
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
        zIndex: 300,
        fontFamily: "inherit",
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          background: "var(--card-bg, #fff)",
          borderRadius: 12,
          padding: 28,
          width: 480,
          maxWidth: "95vw",
          maxHeight: "90vh",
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
            ユーザー編集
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

        {/* 名前 */}
        <div style={{ marginBottom: 14 }}>
          <label
            style={{
              fontSize: 13,
              color: "var(--text-secondary, #64748b)",
              display: "block",
              marginBottom: 5,
            }}
          >
            名前
          </label>
          <input
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            style={I}
          />
        </div>

        {/* メールアドレス（読み取り専用） */}
        <div style={{ marginBottom: 14 }}>
          <label
            style={{
              fontSize: 13,
              color: "var(--text-secondary, #64748b)",
              display: "block",
              marginBottom: 5,
            }}
          >
            メールアドレス
            <span
              style={{
                fontSize: 12,
                color: "var(--text-muted, #94a3b8)",
                fontWeight: 400,
                marginLeft: 6,
              }}
            >
              （変更不可）
            </span>
          </label>
          <div style={{ ...I, background: "var(--surface-3, #f1f5f9)", color: "var(--text-muted, #94a3b8)" }}>
            {user.email}
          </div>
        </div>

        {/* ロール */}
        <div style={{ marginBottom: 14 }}>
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
            value={form.role}
            onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
            style={I}
          >
            <option value="member">部下</option>
            <option value="admin">上司</option>
            <option value="superadmin">管理者</option>
          </select>
        </div>

        {/* 所属グループ */}
        <div style={{ marginBottom: 14 }}>
          <label
            style={{
              fontSize: 13,
              color: "var(--text-secondary, #64748b)",
              display: "block",
              marginBottom: 5,
            }}
          >
            所属グループ
          </label>
          <select
            value={form.group_id}
            onChange={(e) =>
              setForm((p) => ({ ...p, group_id: e.target.value }))
            }
            style={I}
          >
            <option value="">未所属</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        {/* 上司（memberのみ表示） */}
        {form.role === "member" && (
          <div style={{ marginBottom: 20 }}>
            <label
              style={{
                fontSize: 13,
                color: "var(--text-secondary, #64748b)",
                display: "block",
                marginBottom: 5,
              }}
            >
              上司
            </label>
            <select
              value={form.manager_id}
              onChange={(e) =>
                setForm((p) => ({ ...p, manager_id: e.target.value }))
              }
              style={I}
            >
              <option value="">未設定</option>
              {managers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        )}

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
            onClick={handleSave}
            disabled={loading || !form.name}
            style={{ ...BP, opacity: loading || !form.name ? 0.4 : 1 }}
          >
            <Icon name="save" size={14} />
            {loading ? "保存中..." : "保存"}
          </button>
        </div>
      </div>
    </div>
  );
}

export { EditUserModal };
