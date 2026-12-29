import { useMemo, useState } from "react";
import { Icon } from "../../shared/Icon";
import { BB, BP, C, I } from "../../shared/styles";
import { useIsMobile } from "../../shared/useIsMobile";
import { supabase } from "../../supabase";
import { CardModal } from "./CardModal";
import { KanbanColumn } from "./KanbanColumn";

function BoardPage({ currentUser, allUsers, groups, boards, setBoards }) {
  const isMobile = useIsMobile();
  const myGroup = groups.find((g) => g.id === currentUser.groupId);
  const groupMembers = allUsers.filter(
    (u) =>
      String(u.groupId) === String(currentUser.groupId) &&
      u.role !== "superadmin" &&
      u.id !== currentUser.id,
  );
  const [viewId, setViewId] = useState(currentUser.id);
  const [modal, setModal] = useState(null);
  const [addingCol, setAddingCol] = useState(false);
  const [newColName, setNewColName] = useState("");
  const [filterPrio, setFilterPrio] = useState("");
  const [colSortBy, setColSortBy] = useState(() => {
    try { return JSON.parse(localStorage.getItem("todoColSortBy") || "{}"); }
    catch { return {}; }
  });
  const updateColSortBy = (updater) => {
    setColSortBy((p) => {
      const next = typeof updater === "function" ? updater(p) : updater;
      localStorage.setItem("todoColSortBy", JSON.stringify(next));
      return next;
    });
  };
  const isOwner = viewId === currentUser.id;
  const viewUser = allUsers.find((u) => u.id === viewId);
  const board = boards[viewId] || { cols: [], cards: [] };
  const visibleCards = useMemo(
    () => board.cards.filter((c) => !filterPrio || c.prio === filterPrio),
    [board.cards, filterPrio],
  );
  const sortCards = (cards, sortBy) => {
    if (sortBy === "prio") {
      const order = { high: 0, mid: 1, low: 2 };
      return [...cards].sort(
        (a, b) => (order[a.prio] ?? 99) - (order[b.prio] ?? 99),
      );
    }
    if (sortBy === "due") {
      return [...cards].sort((a, b) => {
        if (!a.due && !b.due) return 0;
        if (!a.due) return 1;
        if (!b.due) return -1;
        return a.due.localeCompare(b.due);
      });
    }
    return cards;
  };
  const colCards = (cId) =>
    sortCards(
      visibleCards.filter((c) => c.col === cId),
      colSortBy[cId] || "",
    );
  const totalByStatus = useMemo(() => {
    const all = Object.entries(boards)
      .filter(([uid]) =>
        allUsers.find(
          (u) =>
            String(u.id) === String(uid) &&
            String(u.groupId) === String(currentUser.groupId),
        ),
      )
      .flatMap(([, b]) => b.cards);
    return {
      todo: all.filter((c) => c.col === "todo").length,
      prog: all.filter((c) => c.col === "prog").length,
      done: all.filter((c) => c.col === "done").length,
      total: all.length,
    };
  }, [boards, allUsers, currentUser.groupId]);
  const handleDrop = async (cardId, newColId) => {
    if (!isOwner) return;

    // 先にUIを更新（即時反映）
    setBoards((p) => ({
      ...p,
      [viewId]: {
        ...board,
        cards: board.cards.map((c) =>
          c.id === cardId ? { ...c, col: newColId } : c,
        ),
      },
    }));

    // その後DBに保存
    await supabase
      .from("kanban_cards")
      .update({ col: newColId })
      .eq("id", cardId);
  };
  const handleSave = async (updated) => {
    if (!updated.id) {
      const { data, error } = await supabase
        .from("kanban_cards")
        .insert({
          user_id: currentUser.id,
          col: updated.col,
          title: updated.title,
          description: updated.desc,
          prio: updated.prio,
          due: updated.due,
          comments: updated.comments,
        })
        .select()
        .single();
      if (!error && data) {
        setBoards((p) => ({
          ...p,
          [viewId]: {
            ...p[viewId],
            cards: [...(p[viewId]?.cards || []), { ...updated, id: data.id }],
          },
        }));
      }
    } else {
      const { error } = await supabase
        .from("kanban_cards")
        .update({
          col: updated.col,
          title: updated.title,
          description: updated.desc,
          prio: updated.prio,
          due: updated.due,
          comments: updated.comments,
        })
        .eq("id", updated.id);
      if (!error) {
        setBoards((p) => ({
          ...p,
          [viewId]: {
            ...p[viewId],
            cards: (p[viewId]?.cards || []).map((c) =>
              c.id === updated.id ? updated : c,
            ),
          },
        }));
      }
    }
  };
  const handleDelete = async (id) => {
    const { error } = await supabase.from("kanban_cards").delete().eq("id", id);
    if (!error) {
      setBoards((p) => ({
        ...p,
        [viewId]: {
          ...board,
          cards: board.cards.filter((c) => c.id !== id),
        },
      }));
    }
  };
  const handleAddCol = async () => {
    if (!newColName.trim()) return;
    const newColId = `col_${Date.now()}`;
    const { error } = await supabase.from("kanban_cols").insert({
      user_id: currentUser.id,
      col_id: newColId,
      name: newColName.trim(),
      position: board.cols.length,
    });
    if (!error) {
      setBoards((p) => ({
        ...p,
        [viewId]: {
          ...board,
          cols: [...board.cols, { id: newColId, name: newColName.trim() }],
        },
      }));
    }
    setNewColName("");
    setAddingCol(false);
  };
  const handleDeleteCol = async (colId) => {
    if (
      !window.confirm("このカラムを削除しますか？カードも一緒に削除されます。")
    )
      return;

    // カラム内のカードを削除
    await supabase
      .from("kanban_cards")
      .delete()
      .eq("col", colId)
      .eq("user_id", currentUser.id);

    // カラムを削除
    await supabase
      .from("kanban_cols")
      .delete()
      .eq("col_id", colId)
      .eq("user_id", currentUser.id);

    setBoards((p) => ({
      ...p,
      [viewId]: {
        ...board,
        cols: board.cols.filter((c) => c.id !== colId),
        cards: board.cards.filter((c) => c.col !== colId),
      },
    }));
  };
  return (
    <div>
      <div
        style={{
          ...C,
          marginBottom: 20,
          display: "flex",
          gap: 16,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div style={{ flex: isMobile ? "1 1 100%" : 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "var(--text-primary, #1e293b)",
              marginBottom: 2,
            }}
          >
            {myGroup?.name || "全社"} — タスクサマリー
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
            グループ全体の進捗
          </div>
        </div>
        {[
          ["未着手", totalByStatus.todo, "var(--text-secondary, #64748b)"],
          ["進行中", totalByStatus.prog, "#3B82F6"],
          ["完了", totalByStatus.done, "#10B981"],
          ["合計", totalByStatus.total, "var(--text-primary, #1e293b)"],
        ].map(([l, v, c]) => (
          <div
            key={l}
            style={{
              flex: isMobile ? "1 1 0" : "none",
              textAlign: "center",
              padding: isMobile ? "8px 4px" : "10px 18px",
              background: "var(--surface-2, #f8fafc)",
              borderRadius: 8,
              border: "1px solid var(--card-border, #e2e8f0)",
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 700, color: c }}>{v}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)", marginTop: 2 }}>
              {l}
            </div>
          </div>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          gap: 8,
          marginBottom: 20,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <span style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", fontWeight: 500 }}>
          ToDoリストを選択：
        </span>
        <button
          onClick={() => setViewId(currentUser.id)}
          style={{
            ...BB,
            background: viewId === currentUser.id ? "var(--accent, #3B82F6)" : "var(--card-bg, #fff)",
            color: viewId === currentUser.id ? "#fff" : "var(--text-secondary, #64748b)",
            borderColor: viewId === currentUser.id ? "var(--accent, #3B82F6)" : "var(--card-border, #e2e8f0)",
            fontSize: 13,
            padding: "6px 14px",
            gap: 6,
          }}
        >
          <div
            style={{
              width: 20,
              height: 20,
              borderRadius: "50%",
              background: "var(--accent, #3B82F6)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              fontSize: 11,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {currentUser.name[0]}
          </div>
          マイToDo
        </button>
        {groupMembers.map((m) => (
          <button
            key={m.id}
            onClick={() => setViewId(m.id)}
            style={{
              ...BB,
              background: viewId === m.id ? "var(--accent-light, #EFF6FF)" : "var(--card-bg, #fff)",
              color: viewId === m.id ? "var(--accent-ink, #1D4ED8)" : "var(--text-secondary, #64748b)",
              borderColor: viewId === m.id ? "var(--accent-border, #BFDBFE)" : "var(--card-border, #e2e8f0)",
              fontSize: 13,
              padding: "6px 14px",
              gap: 6,
            }}
          >
            <div
              style={{
                width: 20,
                height: 20,
                borderRadius: "50%",
                background: "var(--accent, #3B82F6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: 11,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              {m.name[0]}
            </div>
            {m.name}
          </button>
        ))}
      </div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          marginBottom: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <h2
              style={{
                margin: 0,
                fontSize: 17,
                fontWeight: 700,
                color: "var(--text-primary, #1e293b)",
              }}
            >
              {isOwner ? "マイToDo" : `${viewUser?.name} のToDoリスト`}
            </h2>
            {!isOwner && (
              <span
                style={{
                  fontSize: 12,
                  padding: "3px 10px",
                  borderRadius: 20,
                  background: "#FEF3C7",
                  color: "#92400E",
                  border: "1px solid #FDE68A",
                  fontWeight: 600,
                }}
              >
                閲覧・コメントのみ
              </span>
            )}
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)", marginTop: 2 }}>
            {isOwner
              ? "ドラッグでカードを移動 / クリックで編集"
              : "クリックしてコメントを追加できます"}
          </div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <select
            value={filterPrio}
            onChange={(e) => setFilterPrio(e.target.value)}
            style={{ ...I, width: "auto", padding: "7px 12px" }}
          >
            <option value="">優先度：すべて</option>
            <option value="high">高</option>
            <option value="mid">中</option>
            <option value="low">低</option>
          </select>
        </div>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          gap: 12,
          overflowX: isMobile ? "visible" : "auto",
          paddingBottom: 16,
          alignItems: isMobile ? "stretch" : "flex-start",
        }}
      >
        {board.cols.map((col) => (
          <KanbanColumn
            key={col.id}
            col={col}
            cards={colCards(col.id)}
            isOwner={isOwner}
            sortValue={colSortBy[col.id]}
            onSortChange={(colId, val) => updateColSortBy((p) => ({ ...p, [colId]: val }))}
            onAddCard={(cId) =>
              setModal({
                card: {
                  col: cId,
                  title: "",
                  desc: "",
                  prio: "mid",
                  due: "",
                  comments: [],
                },
                colId: cId,
              })
            }
            onOpenCard={(c) => setModal({ card: c, colId: c.col })}
            onDrop={handleDrop}
            onDeleteCol={handleDeleteCol}
          />
        ))}
        {isOwner &&
          (addingCol ? (
            <div
              style={{
                width: 280,
                flexShrink: 0,
                background: "var(--surface-2, #f8fafc)",
                borderRadius: 10,
                border: "1px solid var(--card-border, #e2e8f0)",
                padding: 14,
                alignSelf: "flex-start",
              }}
            >
              <input
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="カラム名を入力"
                autoFocus
                style={{ ...I, marginBottom: 10 }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleAddCol();
                  if (e.key === "Escape") setAddingCol(false);
                }}
              />
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={handleAddCol} style={BP}>
                  <Icon name="check" size={14} />
                  追加
                </button>
                <button onClick={() => setAddingCol(false)} style={BB}>
                  キャンセル
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setAddingCol(true)}
              style={{
                width: 220,
                flexShrink: 0,
                padding: 14,
                border: "1.5px dashed var(--line-strong, #cbd5e1)",
                borderRadius: 10,
                background: "transparent",
                color: "var(--text-muted, #94a3b8)",
                fontSize: 14,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 8,
                alignSelf: "flex-start",
                fontFamily: "inherit",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--accent, #3B82F6)";
                e.currentTarget.style.color = "var(--accent, #3B82F6)";
                e.currentTarget.style.background = "var(--accent-light, #EFF6FF)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--line-strong, #cbd5e1)";
                e.currentTarget.style.color = "var(--text-muted, #94a3b8)";
                e.currentTarget.style.background = "transparent";
              }}
            >
              <Icon name="plus" size={16} />
              カラムを追加
            </button>
          ))}
      </div>
      {modal && (
        <CardModal
          card={modal.card}
          isOwner={isOwner}
          currentUser={currentUser}
          onClose={() => setModal(null)}
          onSave={(c) => handleSave({ ...c, col: modal.colId })}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

export { BoardPage };
