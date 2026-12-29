import { useState } from "react";
import { Icon } from "../../shared/Icon";
import { BB, BP, I } from "../../shared/styles";
import { supabase } from "../../supabase";

function GroupForm({ groups, setGroups }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState("#3B82F6");
  const [editId, setEditId] = useState(null);
  const [ok, setOk] = useState("");

  const handleSave = async () => {
    if (!name.trim()) return;
    if (editId) {
      const { error } = await supabase
        .from("groups")
        .update({ name: name.trim(), color })
        .eq("id", editId);
      if (!error) {
        setGroups((p) =>
          p.map((g) =>
            g.id === editId ? { ...g, name: name.trim(), color } : g,
          ),
        );
        setOk("更新しました！");
      }
    } else {
      const { data, error } = await supabase
        .from("groups")
        .insert({ name: name.trim(), color })
        .select()
        .single();
      if (!error && data) {
        setGroups((p) => [...p, data]);
        setOk("追加しました！");
      }
    }
    setName("");
    setColor("#3B82F6");
    setEditId(null);
    setTimeout(() => setOk(""), 2000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("このグループを削除しますか？")) return;
    const { error } = await supabase.from("groups").delete().eq("id", id);
    if (!error) setGroups((p) => p.filter((g) => g.id !== id));
  };

  return (
    <div>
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
      <div
        style={{
          display: "flex",
          gap: 12,
          alignItems: "flex-end",
          flexWrap: "wrap",
        }}
      >
        <div style={{ flex: 1 }}>
          <label
            style={{
              fontSize: 13,
              color: "var(--text-secondary, #64748b)",
              display: "block",
              marginBottom: 5,
            }}
          >
            グループ名
          </label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="例：営業第3グループ"
            style={I}
            onFocus={(e) => (e.target.style.borderColor = "var(--accent, #3B82F6)")}
            onBlur={(e) => (e.target.style.borderColor = "var(--card-border, #e2e8f0)")}
          />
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
            カラー
          </label>
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            style={{
              width: 48,
              height: 38,
              borderRadius: 8,
              border: "1px solid var(--card-border, #e2e8f0)",
              cursor: "pointer",
              padding: 2,
            }}
          />
        </div>
        <button onClick={handleSave} style={BP}>
          <Icon name="save" size={14} />
          {editId ? "更新" : "追加"}
        </button>
        {editId && (
          <button
            onClick={() => {
              setEditId(null);
              setName("");
              setColor("#3B82F6");
            }}
            style={BB}
          >
            キャンセル
          </button>
        )}
      </div>
      <div
        style={{
          marginTop: 16,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {groups.map((g) => (
          <div
            key={g.id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 14px",
              background: "var(--surface-2, #f8fafc)",
              borderRadius: 8,
              border: "1px solid var(--card-border, #e2e8f0)",
            }}
          >
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: "50%",
                background: g.color,
                flexShrink: 0,
              }}
            />
            <span
              style={{
                fontSize: 14,
                fontWeight: 600,
                color: "var(--text-primary, #1e293b)",
                flex: 1,
              }}
            >
              {g.name}
            </span>
            <button
              onClick={() => {
                setEditId(g.id);
                setName(g.name);
                setColor(g.color);
              }}
              style={{ ...BB, padding: "5px 10px", fontSize: 13, gap: 4 }}
            >
              <Icon name="edit" size={13} />
              編集
            </button>
            <button
              onClick={() => handleDelete(g.id)}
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
              onMouseLeave={(e) => (e.currentTarget.style.background = "var(--card-bg, #fff)")}
            >
              <Icon name="trash" size={13} />
              削除
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export { GroupForm };
