import { useEffect, useState } from "react";
import { INIT_USERS } from "../../shared/demoData";
import { Icon } from "../../shared/Icon";
import { BB, BP, C, I } from "../../shared/styles";
import { supabase } from "../../supabase";
import { EditUserModal } from "./EditUserModal";
import { GroupForm } from "./GroupForm";

function SuperAdminPage({
  users,
  setUsers,
  groups,
  setGroups,
  logs,
  onRefreshUsers,
}) {
  const [tab, setTab] = useState("users");
  const [aiRefEnabled, setAiRefEnabled] = useState(false);
  const [aiRefSaving, setAiRefSaving] = useState(false);

  useEffect(() => {
    const fetchSetting = async () => {
      const { data } = await supabase
        .from("ai_reference_settings")
        .select("is_enabled")
        .eq("id", 1)
        .single();
      if (data) setAiRefEnabled(data.is_enabled);
    };
    fetchSetting();
  }, []);

  const toggleAiRefEnabled = async () => {
    setAiRefSaving(true);
    const next = !aiRefEnabled;
    const { error } = await supabase
      .from("ai_reference_settings")
      .update({ is_enabled: next })
      .eq("id", 1);
    if (!error) setAiRefEnabled(next);
    else alert("変更に失敗しました: " + error.message);
    setAiRefSaving(false);
  };

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "member",
    groupId: "",
  });
  const [editId, setEditId] = useState(null);
  const [editUser, setEditUser] = useState(null); // 編集対象ユーザー
  const [editForm, setEditForm] = useState(null); // 編集フォームの値
  const [ok, setOk] = useState("");
  const saveUser = async () => {
    console.log("saveUser called", form); // 👈 追加
    if (!form.name || !form.email || !form.password) return;
    setOk("");

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-user`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            email: form.email,
            password: form.password,
            name: form.name,
            role: form.role,
            group_id: form.groupId || null,
          }),
        },
      );

      const result = await res.json();
      if (!res.ok) throw new Error(result.error);

      await onRefreshUsers();
      setForm({
        name: "",
        email: "",
        password: "",
        role: "member",
        groupId: "",
      });
      setEditId(null);
      setOk("追加しました");
      setTimeout(() => setOk(""), 2000);
    } catch (err) {
      setOk("エラー: " + err.message);
    }
  };
  const deleteUser = async (id) => {
    if (window.confirm("このユーザーを削除しますか？")) {
      const { error } = await supabase.from("profiles").delete().eq("id", id);
      console.log("delete error:", error);
      if (!error) {
        console.log("calling onRefreshUsers");
        await onRefreshUsers();
        console.log("onRefreshUsers done");
      }
    }
  };
  const rm = {
    superadmin: { l: "管理者", bg: "#FEF2F2", c: "#991B1B", b: "#FECACA" },
    admin: { l: "上司", bg: "#FEF3C7", c: "#D97706", b: "#FDE68A" },
    member: { l: "部下", bg: "#EFF6FF", c: "#1D4ED8", b: "#BFDBFE" },
  };
  const exportCSV = () => {
    const header = [
      "日付",
      "氏名",
      "業務タイトル",
      "詳細",
      "開始",
      "終了",
      "時間(分)",
      "業務区分",
      "上司コメント",
    ];
    const rows = logs.map((l) => [
      l.date,
      l.user,
      `"${l.task}"`,
      `"${(l.detail || "").replace(/"/g, '""')}"`,
      l.start,
      l.end,
      l.minutes,
      l.cat,
      `"${(l.managerComment || "").replace(/"/g, '""')}"`,
    ]);
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sales_tm_export_${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: 4,
          marginBottom: 20,
          background: "var(--card-bg, #fff)",
          borderRadius: 10,
          padding: 6,
          border: "1px solid var(--card-border, #e2e8f0)",
          width: "fit-content",
          flexWrap: "wrap",
        }}
      >
        {[
          ["users", "ユーザー管理"],
          ["groups", "グループ管理"],
          ["export", "CSVエクスポート"],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: "8px 16px",
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: tab === id ? 600 : 400,
              background: tab === id ? "var(--accent, #3B82F6)" : "transparent",
              color: tab === id ? "#fff" : "var(--text-secondary, #64748b)",
              transition: "all 0.2s",
              fontFamily: "inherit",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ ...C, marginBottom: 20, display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
            AIレポート参考資料 機能
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)", marginTop: 2 }}>
            実行計画書・チャレンジシート等を週報・月報生成の参考情報として使う機能の全体スイッチです
          </div>
        </div>
        <button
          onClick={toggleAiRefEnabled}
          disabled={aiRefSaving}
          style={{
            width: 48, height: 26, borderRadius: 10, border: "none", cursor: "pointer", flexShrink: 0,
            background: aiRefEnabled ? "var(--accent, #3B82F6)" : "#cbd5e1", position: "relative", opacity: aiRefSaving ? 0.6 : 1,
          }}
        >
          <div style={{
            width: 20, height: 20, borderRadius: "50%", background: "var(--card-bg, #fff)",
            position: "absolute", top: 3, left: aiRefEnabled ? 25 : 3, transition: "left 0.2s",
          }} />
        </button>
        <span style={{ fontSize: 13, fontWeight: 600, color: aiRefEnabled ? "#1D4ED8" : "var(--text-muted, #94a3b8)", width: 36 }}>
          {aiRefEnabled ? "ON" : "OFF"}
        </span>
      </div>

      {tab === "users" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "360px 1fr",
            gap: 16,
            alignItems: "flex-start",
          }}
        >
          <div style={C}>
            <h3
              style={{
                margin: "0 0 18px",
                fontSize: 15,
                fontWeight: 700,
                color: "var(--text-primary, #1e293b)",
              }}
            >
              {editId ? "ユーザーを編集" : "ユーザーを追加"}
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
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Icon name="check" size={14} />
                {ok}
              </div>
            )}
            {[
              ["name", "氏名"],
              ["email", "メールアドレス"],
              ["password", "パスワード"],
            ].map(([f, l]) => (
              <div key={f} style={{ marginBottom: 12 }}>
                <label
                  style={{
                    fontSize: 13,
                    color: "var(--text-secondary, #64748b)",
                    display: "block",
                    marginBottom: 5,
                  }}
                >
                  {l}
                </label>
                <input
                  value={form[f]}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, [f]: e.target.value }))
                  }
                  type={f === "password" ? "password" : "text"}
                  style={I}
                  onFocus={(e) => (e.target.style.borderColor = "var(--accent, #3B82F6)")}
                  onBlur={(e) => (e.target.style.borderColor = "var(--card-border, #e2e8f0)")}
                />
              </div>
            ))}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 10,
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
                  ロール
                </label>
                <select
                  value={form.role}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, role: e.target.value }))
                  }
                  style={I}
                >
                  <option value="member">部下</option>
                  <option value="admin">上司</option>
                  <option value="superadmin">管理者</option>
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
                  グループ
                </label>
                <select
                  value={form.groupId}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, groupId: e.target.value }))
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
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => saveUser()} style={BP}>
                <Icon name="save" size={14} />
                {editId ? "更新" : "追加"}
              </button>
              {editId && (
                <button
                  onClick={() => {
                    setEditId(null);
                    setForm({
                      name: "",
                      email: "",
                      password: "",
                      role: "member",
                      groupId: "",
                    });
                  }}
                  style={BB}
                >
                  キャンセル
                </button>
              )}
            </div>
          </div>
          <div style={C}>
            <h3
              style={{
                margin: "0 0 16px",
                fontSize: 15,
                fontWeight: 700,
                color: "var(--text-primary, #1e293b)",
              }}
            >
              ユーザー一覧（{users.length}名）
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {users.map((u) => {
                const g = groups.find((g) => g.id === u.groupId);
                const r = rm[u.role] || rm.member;
                return (
                  <div
                    key={u.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "12px 14px",
                      background: "var(--surface-2, #f8fafc)",
                      borderRadius: 8,
                      border: "1px solid var(--card-border, #e2e8f0)",
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        flexShrink: 0,
                        background:
                          u.role === "superadmin"
                            ? "#DC2626"
                            : u.role === "admin"
                              ? "#D97706"
                              : "var(--accent, #3B82F6)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontSize: 15,
                        fontWeight: 700,
                      }}
                    >
                      {u.name[0]}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 15,
                          fontWeight: 600,
                          color: "var(--text-primary, #1e293b)",
                        }}
                      >
                        {u.name}
                      </div>
                      <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
                        {u.email}
                        {g ? ` · ${g.name}` : ""}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: "3px 10px",
                        borderRadius: 20,
                        background: r.bg,
                        color: r.c,
                        border: `1px solid ${r.b}`,
                        flexShrink: 0,
                      }}
                    >
                      {r.l}
                    </span>
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <button
                        onClick={() => setEditUser(u)}
                        style={{
                          ...BB,
                          padding: "5px 10px",
                          fontSize: 13,
                          gap: 4,
                        }}
                      >
                        <Icon name="edit" size={13} />
                        編集
                      </button>
                      <button
                        onClick={() => deleteUser(u.id)}
                        style={{
                          ...BB,
                          padding: "5px 10px",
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
                        <Icon name="trash" size={13} />
                        削除
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {tab === "groups" && (
        <div>
          <div style={{ ...C, marginBottom: 16 }}>
            <h3
              style={{
                margin: "0 0 16px",
                fontSize: 15,
                fontWeight: 700,
                color: "var(--text-primary, #1e293b)",
              }}
            >
              グループを追加
            </h3>
            <GroupForm groups={groups} setGroups={setGroups} />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))",
              gap: 16,
            }}
          >
            {groups.map((g) => {
              const members = users.filter(
                (u) => String(u.groupId) === String(g.id),
              );
              const admins = members.filter((u) => u.role === "admin");
              const mems = members.filter((u) => u.role === "member");
              return (
                <div
                  key={g.id}
                  style={{ ...C, borderTop: `4px solid ${g.color}` }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      marginBottom: 16,
                    }}
                  >
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: "50%",
                        background: g.color,
                      }}
                    />
                    <h3
                      style={{
                        margin: 0,
                        fontSize: 15,
                        fontWeight: 700,
                        color: "var(--text-primary, #1e293b)",
                      }}
                    >
                      {g.name}
                    </h3>
                    <span
                      style={{
                        marginLeft: "auto",
                        fontSize: 13,
                        color: "var(--text-muted, #94a3b8)",
                      }}
                    >
                      {members.length}名
                    </span>
                  </div>
                  {admins.length > 0 && (
                    <div style={{ marginBottom: 10 }}>
                      <div
                        style={{
                          fontSize: 12,
                          color: "var(--text-muted, #94a3b8)",
                          fontWeight: 600,
                          marginBottom: 6,
                        }}
                      >
                        上司
                      </div>
                      {admins.map((u) => (
                        <div
                          key={u.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            padding: "6px 10px",
                            background: "#FFFBEB",
                            borderRadius: 8,
                            marginBottom: 4,
                            border: "1px solid #FDE68A",
                          }}
                        >
                          <div
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 8,
                              background:
                                "#D97706",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#fff",
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {u.name[0]}
                          </div>
                          <span
                            style={{
                              fontSize: 14,
                              fontWeight: 600,
                              color: "#92400E",
                            }}
                          >
                            {u.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {mems.length > 0 && (
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          color: "var(--text-muted, #94a3b8)",
                          fontWeight: 600,
                          marginBottom: 6,
                        }}
                      >
                        部下
                      </div>
                      {mems.map((u) => (
                        <div
                          key={u.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            padding: "6px 10px",
                            background: "var(--accent-light, #EFF6FF)",
                            borderRadius: 8,
                            marginBottom: 4,
                            border: "1px solid var(--accent-border, #BFDBFE)",
                          }}
                        >
                          <div
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 8,
                              background:
                                "var(--accent, #3B82F6)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#fff",
                              fontSize: 12,
                              fontWeight: 700,
                            }}
                          >
                            {u.name[0]}
                          </div>
                          <span style={{ fontSize: 14, color: "#1D4ED8" }}>
                            {u.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {members.length === 0 && (
                    <div
                      style={{
                        textAlign: "center",
                        color: "var(--text-muted, #94a3b8)",
                        fontSize: 14,
                        padding: "16px 0",
                      }}
                    >
                      メンバーなし
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {tab === "export" && (
        <div style={{ ...C, maxWidth: 600 }}>
          <h3
            style={{
              margin: "0 0 12px",
              fontSize: 15,
              fontWeight: 700,
              color: "var(--text-primary, #1e293b)",
            }}
          >
            CSVエクスポート
          </h3>
          <p
            style={{
              fontSize: 14,
              color: "var(--text-secondary, #64748b)",
              margin: "0 0 20px",
              lineHeight: 1.6,
            }}
          >
            全メンバーの日報記録をCSVファイルとしてダウンロードできます。
            <br />
            含まれる項目：日付・氏名・業務タイトル・詳細・開始/終了時間・時間(分)・業務区分・上司コメント
          </p>
          <div
            style={{
              background: "var(--surface-2, #f8fafc)",
              borderRadius: 8,
              padding: 16,
              border: "1px solid var(--card-border, #e2e8f0)",
              marginBottom: 20,
            }}
          >
            <div
              style={{
                fontSize: 14,
                color: "var(--text-primary, #1e293b)",
                fontWeight: 600,
                marginBottom: 4,
              }}
            >
              現在のデータ数
            </div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "var(--accent, #3B82F6)" }}>
              {logs.length}
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 400,
                  color: "var(--text-secondary, #64748b)",
                  marginLeft: 6,
                }}
              >
                件
              </span>
            </div>
            <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)", marginTop: 4 }}>
              {INIT_USERS.filter((u) => u.role !== "superadmin").length}
              名分の記録
            </div>
          </div>
          <button
            onClick={exportCSV}
            style={{ ...BP, padding: "12px 24px", fontSize: 15 }}
          >
            <Icon name="download" size={16} />
            CSVをダウンロード
          </button>
        </div>
      )}
      {editUser && (
        <EditUserModal
          user={editUser}
          groups={groups}
          allUsers={users}
          onClose={() => setEditUser(null)}
          onSave={(updated) => {
            setUsers((p) => p.map((u) => (u.id === updated.id ? updated : u)));
            setEditUser(null);
            onRefreshUsers();
          }}
        />
      )}
    </div>
  );
}

export { SuperAdminPage };
