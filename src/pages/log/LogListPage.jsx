import { useMemo, useState } from "react";
import { CATEGORIES } from "../../shared/constants";
import { Icon } from "../../shared/Icon";
import { C } from "../../shared/styles";
import { extractTags } from "../../shared/utils";
import { CardLogView } from "./CardLogView";
import { DateGroup } from "./DateGroup";
import { MonthHeader } from "./MonthHeader";

function LogListPage({
  logs,
  currentUser,
  onDelete,
  onSaveManagerComment,
  onSaveDayComment,
  onUpdateMemberComment,
  onEditLog,
  filterUser,
  onDuplicate,
}) {
  const storageKey = `pinnedTags_${currentUser.id}`;
  const targetLogs = filterUser
    ? logs.filter((l) => l.user === filterUser)
    : logs.filter((l) => l.user === currentUser.name);
  const [fd, setFd] = useState("");
  const [fk, setFk] = useState("");
  const [fc, setFc] = useState("");
  const [activeTags, setActiveTags] = useState([]);
  const [pinnedTags, setPinnedTags] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || "[]");
    } catch {
      return [];
    }
  });

  const allTags = useMemo(() => {
    const tagSet = new Set();
    targetLogs.forEach((l) => {
      extractTags(l.task).forEach((t) => tagSet.add(t));
      extractTags(l.detail).forEach((t) => tagSet.add(t));
      extractTags(l.dayComment).forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [targetLogs]);

  const togglePin = (tag) => {
    setPinnedTags((p) => {
      const next = p.includes(tag) ? p.filter((t) => t !== tag) : [...p, tag];
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  };

  const normalize = (str) =>
    (str || "")
      .normalize("NFKC")
      .replace(/[\u3041-\u3096]/g, (s) =>
        String.fromCharCode(s.charCodeAt(0) + 0x60),
      )
      .toLowerCase();

  const filtered = useMemo(
    () =>
      targetLogs
        .filter((l) => !fd || l.date === fd)
        .filter((l) => !fc || l.cat === fc)
        .filter((l) => {
          if (!fk) return true;
          const keyword = normalize(fk);
          return (
            normalize(l.task).includes(keyword) ||
            normalize(l.detail).includes(keyword)
          );
        })
        .filter((l) => {
          if (activeTags.length === 0) return true;
          const tags = [
            ...extractTags(l.task),
            ...extractTags(l.detail),
            ...extractTags(l.dayComment),
          ];
          return activeTags.every((at) => tags.includes(at));
        })
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            (a.start || "").localeCompare(b.start || ""),
        ),
    [targetLogs, fd, fc, fk, activeTags],
  );
  const grouped = useMemo(() => {
    const g = {};
    filtered.forEach((l) => {
      if (!g[l.date]) g[l.date] = [];
      g[l.date].push(l);
    });
    return g;
  }, [filtered]);

  const [viewMode, setViewMode] = useState(
    () => localStorage.getItem("logViewMode") || "list",
  );
  const changeViewMode = (mode) => {
    setViewMode(mode);
    localStorage.setItem("logViewMode", mode);
  };

  // 当月以外を月単位で折りたたむための処理（リスト表示用）
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthGroupedForList = useMemo(() => {
    const mg = {};
    Object.entries(grouped).forEach(([date, recs]) => {
      const month = date.slice(0, 7);
      if (!mg[month]) mg[month] = [];
      mg[month].push([date, recs]);
    });
    Object.values(mg).forEach((arr) => arr.sort((a, b) => b[0].localeCompare(a[0])));
    return Object.entries(mg).sort((a, b) => b[0].localeCompare(a[0]));
  }, [grouped]);
  const [expandedMonths, setExpandedMonths] = useState(() => new Set([currentMonth]));
  const toggleMonth = (month) => {
    setExpandedMonths((p) => {
      const next = new Set(p);
      if (next.has(month)) next.delete(month);
      else next.add(month);
      return next;
    });
  };

  return (
    <div>
      {filterUser && (
        <div
          style={{
            background: "#FEF3C7",
            border: "1px solid #FDE68A",
            borderRadius: 8,
            padding: "10px 16px",
            marginBottom: 16,
            fontSize: 14,
            color: "#92400E",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span style={{ display: "inline-flex" }}><Icon name="msg" size={14} /></span>
          各業務行をクリックして展開すると、コメント・総括コメントを入力できます。
        </div>
      )}
      <div
        style={{
          ...C,
          marginBottom: 16,
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <input
          value={fk}
          onChange={(e) => setFk(e.target.value)}
          placeholder="キーワードで検索（業務名・詳細）"
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid var(--card-border, #e2e8f0)",
            fontSize: 14,
            outline: "none",
            minWidth: 200,
          }}
        />
        <input
          type="date"
          value={fd}
          onChange={(e) => setFd(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid var(--card-border, #e2e8f0)",
            fontSize: 14,
            outline: "none",
          }}
        />
        <select
          value={fc}
          onChange={(e) => setFc(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid var(--card-border, #e2e8f0)",
            fontSize: 14,
            outline: "none",
          }}
        >
          <option value="">全区分</option>
          {Object.entries(CATEGORIES).map(([k, v]) => (
            <option key={k} value={k}>
              {k}: {v.label}
            </option>
          ))}
        </select>
        {(fd || fc || fk || activeTags.length > 0) && (
          <button
            onClick={() => {
              setFd("");
              setFc("");
              setFk("");
              setActiveTags([]);
            }}
            style={{
              padding: "8px 12px",
              borderRadius: 8,
              border: "1px solid var(--card-border, #e2e8f0)",
              background: "var(--card-bg, #fff)",
              fontSize: 14,
              cursor: "pointer",
              color: "var(--text-secondary, #64748b)",
            }}
          >
            リセット
          </button>
        )}
        <div
          style={{
            marginLeft: "auto",
            fontSize: 14,
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <b style={{ color: "var(--text-primary, #1e293b)" }}>{filtered.length}件</b>
          <div
            style={{
              display: "flex",
              gap: 2,
              background: "var(--surface-3, #f1f5f9)",
              borderRadius: 8,
              padding: 3,
            }}
          >
            {[
              ["list", "リスト"],
              ["card", "カード"],
            ].map(([id, label]) => (
              <button
                key={id}
                onClick={() => changeViewMode(id)}
                style={{
                  padding: "5px 12px",
                  borderRadius: 6,
                  border: "none",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: viewMode === id ? 600 : 400,
                  fontFamily: "inherit",
                  background: viewMode === id ? "var(--card-bg, #fff)" : "transparent",
                  color: viewMode === id ? "var(--text-primary, #1e293b)" : "var(--text-secondary, #64748b)",
                  boxShadow:
                    viewMode === id ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {allTags.length > 0 && (
        <div style={{ ...C, marginBottom: 16, padding: "12px 16px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <span style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", fontWeight: 600 }}>
              タグ
            </span>
            <span style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)" }}>
              タグをクリックで絞り込み・右クリックでピン留め
            </span>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {/* ピン留めタグを先に表示 */}
            {pinnedTags
              .filter((t) => allTags.includes(t))
              .map((tag) => {
                const isActive = activeTags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() =>
                      setActiveTags((p) =>
                        isActive ? p.filter((t) => t !== tag) : [...p, tag],
                      )
                    }
                    onContextMenu={(e) => {
                      e.preventDefault();
                      togglePin(tag);
                    }}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 20,
                      border: "1px solid",
                      fontSize: 13,
                      cursor: "pointer",
                      fontFamily: "inherit",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      borderColor: isActive ? "var(--accent, #3B82F6)" : "var(--accent-border, #BFDBFE)",
                      background: isActive ? "var(--accent, #3B82F6)" : "var(--accent-light, #EFF6FF)",
                      color: isActive ? "#fff" : "var(--accent-ink, #1D4ED8)",
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    固定 #{tag}
                  </button>
                );
              })}
            {/* 通常タグ */}
            {allTags
              .filter((t) => !pinnedTags.includes(t))
              .map((tag) => {
                const isActive = activeTags.includes(tag);
                return (
                  <button
                    key={tag}
                    onClick={() =>
                      setActiveTags((p) =>
                        isActive ? p.filter((t) => t !== tag) : [...p, tag],
                      )
                    }
                    onContextMenu={(e) => {
                      e.preventDefault();
                      togglePin(tag);
                    }}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 20,
                      border: "1px solid",
                      fontSize: 13,
                      cursor: "pointer",
                      fontFamily: "inherit",
                      borderColor: isActive ? "var(--accent, #3B82F6)" : "var(--card-border, #e2e8f0)",
                      background: isActive ? "var(--accent, #3B82F6)" : "var(--surface-2, #f8fafc)",
                      color: isActive ? "#fff" : "var(--text-secondary, #64748b)",
                      fontWeight: isActive ? 600 : 400,
                    }}
                  >
                    #{tag}
                  </button>
                );
              })}
          </div>
          {activeTags.length > 0 && (
            <div
              style={{
                marginTop: 8,
                fontSize: 13,
                color: "var(--text-secondary, #64748b)",
                display: "flex",
                alignItems: "center",
                gap: 4,
                flexWrap: "wrap",
              }}
            >
              {activeTags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    background: "#F5F3FF",
                    color: "#6D28D9",
                    padding: "2px 8px",
                    borderRadius: 8,
                    fontWeight: 600,
                  }}
                >
                  #{tag}
                </span>
              ))}
              <span style={{ marginLeft: 4 }}>
                すべて含む（AND） · {filtered.length}件
              </span>
            </div>
          )}
        </div>
      )}
      {Object.keys(grouped).length === 0 ? (
        <div
          style={{
            ...C,
            textAlign: "center",
            color: "var(--text-muted, #94a3b8)",
            fontSize: 15,
            padding: 48,
          }}
        >
          記録がありません
        </div>
      ) : viewMode === "card" ? (
        <CardLogView
          grouped={grouped}
          currentUser={currentUser}
          onDelete={onDelete}
          onSaveManagerComment={onSaveManagerComment}
          onSaveDayComment={onSaveDayComment}
          onUpdateMemberComment={onUpdateMemberComment}
          onEditLog={onEditLog}
          onDuplicate={onDuplicate}
          onTagClick={(tag) =>
            setActiveTags((p) => (p.includes(tag) ? p : [...p, tag]))
          }
        />
      ) : (
        monthGroupedForList.map(([month, dateEntries]) => {
          const isExpanded = expandedMonths.has(month);
          const [y, m] = month.split("-");
          return (
            <div key={month} style={{ marginBottom: 16 }}>
              <MonthHeader
                y={y}
                m={m}
                recs={dateEntries.flatMap(([, recs]) => recs)}
                isExpanded={isExpanded}
                onClick={() => toggleMonth(month)}
              />
              {isExpanded && dateEntries.map(([date, recs]) => (
                <DateGroup
                  key={date}
                  date={date}
                  recs={recs}
                  currentUser={currentUser}
                  onDelete={onDelete}
                  onSaveManagerComment={onSaveManagerComment}
                  onSaveDayComment={onSaveDayComment}
                  onUpdateMemberComment={onUpdateMemberComment}
                  onEditLog={onEditLog}
                  onDuplicate={onDuplicate}
                  onTagClick={(tag) => setActiveTags((p) => p.includes(tag) ? p : [...p, tag])}
                />
              ))}
            </div>
          );
        })
      )}
    </div>
  );
}

export { LogListPage };
