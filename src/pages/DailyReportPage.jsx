import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORIES } from "../shared/constants";
import { Icon } from "../shared/Icon";
import { BB, BP, C, I } from "../shared/styles";
import { extractTags, newRow, withTimeout } from "../shared/utils";
import { supabase } from "../supabase";

function DailyReportPage({ currentUser, onSave, draft, onDraftChange, logs }) {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(draft?.date ?? today);
  const [dayComment, setDayComment] = useState(draft?.dayComment ?? "");
  const [saved, setSaved] = useState(false);
  // 下書きを自動保存した時刻（表示用）
  const [draftSavedAt, setDraftSavedAt] = useState(null);
  const [rows, setRows] = useState(
    () => draft?.rows ?? [newRow(), newRow(), newRow()],
  );
  const [templates, setTemplates] = useState([]);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [showSaveTemplate, setShowSaveTemplate] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [templateType, setTemplateType] = useState("report"); // "report" or "row"
  const [templateRowTarget, setTemplateRowTarget] = useState(null); // 業務行テンプレート保存時の対象行
  const [templateSaved, setTemplateSaved] = useState(false);
  const [templateTab, setTemplateTab] = useState("report");
  const [tagSuggest, setTagSuggest] = useState({
    rowId: null,
    field: null,
    candidates: [],
    word: "",
  });

  const allPastTags = useMemo(() => {
    const tagSet = new Set();
    (logs || [])
      .filter((l) => l.userId === currentUser.id)
      .forEach((l) => {
        extractTags(l.task).forEach((t) => tagSet.add(t));
        extractTags(l.detail).forEach((t) => tagSet.add(t));
        extractTags(l.dayComment).forEach((t) => tagSet.add(t));
      });
    return Array.from(tagSet);
  }, [logs]);

  const handleTagInput = (rowId, field, val) => {
    upd(rowId, field, val);
    // 各行の末尾にある#タグにマッチ（textareaの改行対応）
    const lastLine = val.split("\n").pop() || "";
    const match = lastLine.match(/#(\S*)$/);
    if (match) {
      const word = match[1];
      const candidates = allPastTags.filter(
        (t) => t.toLowerCase().startsWith(word.toLowerCase()) && t !== word,
      );
      setTagSuggest({ rowId, field, candidates, word });
    } else {
      setTagSuggest({ rowId: null, field: null, candidates: [], word: "" });
    }
  };

  const applyTag = (rowId, field, currentVal, tag) => {
    const lines = currentVal.split("\n");
    lines[lines.length - 1] = lines[lines.length - 1].replace(
      /#(\S*)$/,
      `#${tag} `,
    );
    const newVal = lines.join("\n");
    upd(rowId, field, newVal);
    setTagSuggest({ rowId: null, field: null, candidates: [], word: "" });
  };

  useEffect(() => {
    const fetchTemplates = async () => {
      const { data } = await supabase
        .from("log_templates")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false });
      if (data) setTemplates(data);
    };
    fetchTemplates();
  }, []);

  const handleSaveTemplate = async () => {
    if (!templateName.trim()) return;
    // templateRowTargetがあれば業務行1行、なければ日報全体
    const actualType = templateRowTarget ? "row" : "report";
    let saveRows;
    if (actualType === "row") {
      saveRows = [
        {
          task: templateRowTarget.task,
          detail: templateRowTarget.detail,
          start: templateRowTarget.start,
          end: templateRowTarget.end,
          cat: templateRowTarget.cat,
        },
      ];
    } else {
      saveRows = rows
        .filter((r) => r.task)
        .map((r) => ({
          task: r.task,
          detail: r.detail,
          start: r.start,
          end: r.end,
          cat: r.cat,
        }));
    }
    if (saveRows.length === 0) return;
    const { data, error } = await supabase
      .from("log_templates")
      .insert({
        user_id: currentUser.id,
        name: templateName.trim(),
        rows: saveRows,
        type: actualType,
      })
      .select()
      .single();
    if (!error && data) {
      setTemplates((p) => [data, ...p]);
      setTemplateName("");
      setTemplateRowTarget(null);
      setShowSaveTemplate(false);
      setTemplateSaved(true);
      setTimeout(() => setTemplateSaved(false), 2000);
    }
  };

  const sortByTime = (rows) => {
    return [...rows].sort((a, b) => {
      if (!a.start && !b.start) return 0;
      if (!a.start) return 1;
      if (!b.start) return -1;
      return a.start.localeCompare(b.start);
    });
  };

  const handleLoadTemplate = (tmpl) => {
    setRows((p) => {
      const nonEmpty = p.filter((r) => r.task);
      const newRows = tmpl.rows.map((r) => ({ ...newRow(), ...r }));
      const sorted = sortByTime([...nonEmpty, ...newRows]);
      // 空白行を最低2行確保
      return [...sorted, newRow(), newRow()];
    });
    setShowTemplateModal(false);
  };

  const handleDeleteTemplate = async (id) => {
    await supabase.from("log_templates").delete().eq("id", id);
    setTemplates((p) => p.filter((t) => t.id !== id));
  };

  // ページ移動時にドラフトを保存（debounceで連続実行を防ぐ）
  useEffect(() => {
    const timer = setTimeout(() => {
      onDraftChange?.({ date, dayComment, rows });
      setDraftSavedAt(new Date());
    }, 1000);
    return () => clearTimeout(timer);
  }, [date, dayComment, rows]);
  const getMins = (s, e) => {
    if (!s || !e) return 0;
    const [sh, sm] = s.split(":").map(Number),
      [eh, em] = e.split(":").map(Number);
    const v = eh * 60 + em - (sh * 60 + sm);
    return v > 0 ? v : 0;
  };
  const updTimers = {};
const upd = useCallback(
  (id, field, val) => {
    setRows((r) =>
      r.map((row) => (row.id === id ? { ...row, [field]: val } : row)),
    );
    if (field === "end") {
      clearTimeout(updTimers[id]);
      updTimers[id] = setTimeout(() => {
        setRows((p) =>
          p.map((r) => (r.id === id ? { ...r, _minsVisible: true } : r))
        );
      }, 300);
    }
  },
  [],
);
  const addRow_fn = () => setRows((r) => [...r, newRow()]);
  const delRow = (id) =>
    setRows((r) => (r.length > 1 ? r.filter((row) => row.id !== id) : r));
  const totalMins = rows.reduce((s, r) => s + getMins(r.start, r.end), 0);
  const [savedComment, setSavedComment] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSeconds, setSaveSeconds] = useState(0);

  // 転記（業務行があれば行＋コメント、なければコメントのみ）
  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setSaveError("");
    setSaveSeconds(0);
    const timer = setInterval(() => setSaveSeconds((s) => s + 1), 1000);
    try {
      await withTimeout(doSave(), 15000);
    } catch (e) {
      console.error("転記処理でエラー・タイムアウトが発生しました:", e);
      setSaveError("保存に時間がかかっています。通信状況をご確認の上、ページを再読み込みしてから再度お試しください。");
    } finally {
      clearInterval(timer);
      setSaving(false);
      setSaveSeconds(0);
    }
  };

  const doSave = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert("セッションが切れています。ページを再読み込みしてログインし直してください。");
        window.location.reload();
        return;
      }
    } catch (e) {
      console.error("セッション確認エラー:", e);
      // セッション確認に失敗しても処理は継続する（誤って止まらないように）
    }

    // 「タイトル」が未入力なのに、他の項目（詳細・時間・区分）には何かしら入力されている行がある場合、
    // 黙って転記対象から外すと内容が消えてしまうため、転記自体を止めて気づけるようにする
    const incompleteRows = rows
      .map((r, i) => ({ ...r, _index: i + 1 }))
      .filter((r) => !r.task && (r.detail?.trim() || r.start || r.end || r.cat));
    if (incompleteRows.length > 0) {
      alert(
        `タイトルが未入力の行があります（${incompleteRows.map((r) => `${r._index}行目`).join("・")}）。\nタイトルを入力するか、その行の内容をすべて削除してから転記してください。`,
      );
      return;
    }

    const valid = rows.filter(
      (r) => r.task && r.start && r.end && r.cat && getMins(r.start, r.end) > 0,
    );
    if (!valid.length && !dayComment.trim()) return;

    // 振り返りコメントは day_comments テーブルで独立管理（既存があれば追記）
    if (dayComment.trim()) {
      const { data: existingC } = await supabase
        .from("day_comments")
        .select("comment")
        .eq("user_id", currentUser.id)
        .eq("date", date)
        .maybeSingle();
      const existingComment = existingC?.comment || "";
      const finalComment = existingComment
        ? `${existingComment}\n\n${dayComment.trim()}`
        : dayComment.trim();
      const { error: commentError } = await supabase
        .from("day_comments")
        .upsert(
          { user_id: currentUser.id, user_name: currentUser.name, date, comment: finalComment },
          { onConflict: "user_id,date" },
        );
      if (commentError) {
        alert("振り返りコメントの保存に失敗しました: " + commentError.message);
        return;
      }
    }

    if (valid.length > 0) {
      const newLogs = valid.map((r) => ({
        user_id: currentUser.id,
        user_name: currentUser.name,
        date,
        task: r.task,
        detail: r.detail,
        start_time: r.start,
        end_time: r.end,
        minutes: getMins(r.start, r.end),
        cat: r.cat,
      }));
      const { data: inserted, error } = await supabase
        .from("logs")
        .insert(newLogs)
        .select();
      if (error) {
        alert("保存に失敗しました: " + error.message);
        return;
      }
      onSave(
        (inserted || []).map((l) => ({
          id: l.id,
          date: l.date,
          task: l.task,
          detail: l.detail,
          start: l.start_time,
          end: l.end_time,
          minutes: l.minutes,
          cat: l.cat,
          user: l.user_name,
          userId: l.user_id,
          managerComment: "",
          managerDayComment: "",
          dayComment: dayComment.trim() || "",
        })),
      );
    } else {
      {
        const { data: inserted, error } = await supabase
          .from("logs")
          .insert({
            user_id: currentUser.id,
            user_name: currentUser.name,
            date,
            task: "（コメントのみ）",
            minutes: 0,
            cat: "other",
          })
          .select();
        if (error) {
          alert("保存に失敗しました: " + error.message);
          return;
        }
        onSave(
          (inserted || []).map((l) => ({
            id: l.id,
            date: l.date,
            task: l.task,
            detail: l.detail || "",
            start: l.start_time || "",
            end: l.end_time || "",
            minutes: l.minutes,
            cat: l.cat,
            user: l.user_name,
            userId: l.user_id,
            managerComment: "",
            managerDayComment: "",
            dayComment: l.day_comment || "",
          })),
        );
      }
    }
    setRows([newRow(), newRow(), newRow()]);
    setDayComment("");
    onDraftChange?.(null);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      window.location.reload();
    }, 1500);
  };

  // 振り返りコメントだけ転記（業務行なしでもOK）
  const handleSaveCommentOnly = async () => {
    if (!dayComment.trim()) return;
    // 同じ日付・同ユーザーの既存レコードを確認
    const { data: existing, error: fetchError } = await supabase
      .from("logs")
      .select("id, day_comment")
      .eq("user_id", currentUser.id)
      .eq("date", date);

    console.log("[振り返り保存] 既存レコード取得結果:", existing, "エラー:", fetchError);

    if (existing && existing.length > 0) {
      const existingComment = existing
        .map((r) => r.day_comment)
        .find((c) => c && c.trim()) || "";
      console.log("[振り返り保存] 既存コメント:", existingComment, "新規入力:", dayComment);
      const finalComment = existingComment
        ? `${existingComment}\n\n${dayComment.trim()}`
        : dayComment.trim();
      console.log("[振り返り保存] 最終的に保存する内容:", finalComment);
      // 既存レコードがあれば全レコードのday_commentを統一して更新
      const { error } = await supabase
        .from("logs")
        .update({ day_comment: finalComment })
        .eq("user_id", currentUser.id)
        .eq("date", date);
      if (error) {
        alert("保存に失敗しました: " + error.message);
        return;
      }
    } else {
      // レコードがなければコメントのみのレコードを新規作成
      const { error } = await supabase.from("logs").insert({
        user_id: currentUser.id,
        user_name: currentUser.name,
        date,
        task: "（コメントのみ）",
        minutes: 0,
        cat: "other",
        day_comment: dayComment.trim(),
      });
      if (error) {
        alert("保存に失敗しました: " + error.message);
        return;
      }
    }
    setSavedComment(true);
    setTimeout(() => setSavedComment(false), 2000);
  };
  return (
    <div>
      <div
        style={{
          ...C,
          marginBottom: 16,
          display: "flex",
          gap: 16,
          alignItems: "center",
          flexWrap: "wrap",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <div>
            <label
              style={{
                fontSize: 13,
                color: "var(--text-secondary, #64748b)",
                display: "block",
                marginBottom: 4,
              }}
            >
              日付
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid var(--card-border, #e2e8f0)",
                fontSize: 15,
                outline: "none",
              }}
            />
          </div>
          <div>
            <div style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", marginBottom: 4 }}>
              氏名
            </div>
            <div
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "var(--text-primary, #1e293b)",
                padding: "8px 12px",
                background: "var(--surface-2, #f8fafc)",
                borderRadius: 8,
                border: "1px solid var(--card-border, #e2e8f0)",
              }}
            >
              {currentUser.name}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button onClick={() => setShowTemplateModal(true)} style={{ ...BB }}>
            <Icon name="list" size={15} />
            テンプレート
          </button>
          <button onClick={() => setShowSaveTemplate(true)} style={{ ...BB }}>
            <Icon name="save" size={15} />
            テンプレート保存
          </button>
        </div>

        {/* テンプレート呼び出しモーダル */}
        {showTemplateModal && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 200,
            }}
            onClick={(e) =>
              e.target === e.currentTarget && setShowTemplateModal(false)
            }
          >
            <div
              style={{
                background: "var(--card-bg, #fff)",
                borderRadius: 12,
                padding: 28,
                width: 500,
                maxWidth: "95vw",
                maxHeight: "80vh",
                overflow: "auto",
                boxShadow: "0 24px 64px rgba(0,0,0,0.22)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 16,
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
                  テンプレートを選択
                </h3>
                <button
                  onClick={() => setShowTemplateModal(false)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--text-muted, #94a3b8)",
                  }}
                >
                  <Icon name="x" size={18} />
                </button>
              </div>
              {/* タブ切り替え */}
              <div
                style={{
                  display: "flex",
                  gap: 4,
                  marginBottom: 16,
                  background: "var(--surface-3, #f1f5f9)",
                  borderRadius: 8,
                  padding: 4,
                }}
              >
                {[
                  ["report", "日報テンプレート"],
                  ["row", "業務行テンプレート"],
                ].map(([tab, label]) => (
                  <button
                    key={tab}
                    onClick={() => setTemplateTab(tab)}
                    style={{
                      flex: 1,
                      padding: "7px 0",
                      borderRadius: 8,
                      border: "none",
                      cursor: "pointer",
                      fontSize: 14,
                      fontWeight: templateTab === tab ? 600 : 400,
                      fontFamily: "inherit",
                      background: templateTab === tab ? "var(--card-bg, #fff)" : "transparent",
                      color: templateTab === tab ? "var(--text-primary, #1e293b)" : "var(--text-secondary, #64748b)",
                      boxShadow:
                        templateTab === tab
                          ? "0 1px 3px rgba(0,0,0,0.1)"
                          : "none",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {(() => {
                const filtered = templates.filter(
                  (t) => (t.type || "report") === templateTab,
                );
                if (filtered.length === 0)
                  return (
                    <div
                      style={{
                        textAlign: "center",
                        color: "var(--text-muted, #94a3b8)",
                        padding: "32px 0",
                        fontSize: 14,
                      }}
                    >
                      保存済みのテンプレートがありません
                    </div>
                  );
                return (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 10,
                    }}
                  >
                    {filtered.map((t) => (
                      <div
                        key={t.id}
                        style={{
                          background: "var(--surface-2, #f8fafc)",
                          borderRadius: 8,
                          padding: "12px 14px",
                          border: "1px solid var(--card-border, #e2e8f0)",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            marginBottom: 8,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 15,
                              fontWeight: 700,
                              color: "var(--text-primary, #1e293b)",
                              flex: 1,
                            }}
                          >
                            {t.name}
                          </span>
                          <button
                            onClick={() => handleLoadTemplate(t)}
                            style={{ ...BP, padding: "5px 14px", fontSize: 13 }}
                          >
                            追加
                          </button>
                          <button
                            onClick={() => handleDeleteTemplate(t.id)}
                            style={{
                              ...BB,
                              padding: "5px 10px",
                              fontSize: 13,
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
                          </button>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: 4,
                          }}
                        >
                          {t.rows.map((r, i) => (
                            <div
                              key={i}
                              style={{
                                fontSize: 13,
                                color: "var(--text-secondary, #64748b)",
                                display: "flex",
                                gap: 8,
                              }}
                            >
                              <span
                                style={{
                                  color: r.cat
                                    ? CATEGORIES[r.cat]?.color
                                    : "#94a3b8",
                                  fontWeight: 600,
                                }}
                              >
                                {r.cat || "-"}
                              </span>
                              <span>{r.task}</span>
                              {r.start && r.end && (
                                <span style={{ color: "var(--text-muted, #94a3b8)" }}>
                                  {r.start}〜{r.end}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* テンプレート保存モーダル */}
        {showSaveTemplate && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 200,
            }}
            onClick={(e) =>
              e.target === e.currentTarget && setShowSaveTemplate(false)
            }
          >
            <div
              style={{
                background: "var(--card-bg, #fff)",
                borderRadius: 12,
                padding: 28,
                width: 420,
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
                  テンプレートとして保存
                </h3>
                <button
                  onClick={() => setShowSaveTemplate(false)}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: "var(--text-muted, #94a3b8)",
                  }}
                >
                  <Icon name="x" size={18} />
                </button>
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 4,
                  marginBottom: 16,
                  background: "var(--surface-3, #f1f5f9)",
                  borderRadius: 8,
                  padding: 4,
                }}
              >
                {[
                  ["report", "日報全体"],
                  ["row", "業務行1行"],
                ].map(([type, label]) => {
                  const isActive = templateRowTarget
                    ? type === "row"
                    : type === "report";
                  return (
                    <button
                      key={type}
                      onClick={() => {
                        if (type === "report") {
                          setTemplateRowTarget(null);
                        } else {
                          // 業務行タブを押したとき、入力済みの最初の行をデフォルトでセット
                          const firstRow = rows.find((r) => r.task);
                          setTemplateRowTarget(firstRow || null);
                        }
                      }}
                      style={{
                        flex: 1,
                        padding: "7px 0",
                        borderRadius: 8,
                        border: "none",
                        cursor: "pointer",
                        fontSize: 14,
                        fontWeight: isActive ? 600 : 400,
                        fontFamily: "inherit",
                        background: isActive ? "var(--card-bg, #fff)" : "transparent",
                        color: isActive ? "var(--text-primary, #1e293b)" : "var(--text-secondary, #64748b)",
                        boxShadow: isActive
                          ? "0 1px 3px rgba(0,0,0,0.1)"
                          : "none",
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              {templateRowTarget && (
                <div style={{ marginBottom: 12 }}>
                  <label
                    style={{
                      fontSize: 13,
                      color: "var(--text-secondary, #64748b)",
                      display: "block",
                      marginBottom: 5,
                    }}
                  >
                    保存する業務行を選択
                  </label>
                  <select
                    value={templateRowTarget?.id || ""}
                    onChange={(e) => {
                      const row = rows.find((r) => r.id === e.target.value);
                      setTemplateRowTarget(row || null);
                    }}
                    style={I}
                  >
                    <option value="">選択してください</option>
                    {rows
                      .filter((r) => r.task)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.cat ? `[${r.cat}] ` : ""}
                          {r.task}
                        </option>
                      ))}
                  </select>
                </div>
              )}
              <div style={{ marginBottom: 16 }}>
                <label
                  style={{
                    fontSize: 13,
                    color: "var(--text-secondary, #64748b)",
                    display: "block",
                    marginBottom: 5,
                  }}
                >
                  テンプレート名
                </label>
                <input
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="例：定期訪問ルート、週次社内作業"
                  style={I}
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && handleSaveTemplate()}
                />
              </div>
              <div
                style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}
              >
                <button onClick={() => setShowSaveTemplate(false)} style={BB}>
                  キャンセル
                </button>
                <button
                  onClick={handleSaveTemplate}
                  disabled={!templateName.trim()}
                  style={{ ...BP, opacity: templateName.trim() ? 1 : 0.4 }}
                >
                  <Icon name="save" size={14} />
                  保存
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          marginBottom: 14,
        }}
      >
        {rows.map((row, i) => {
          const mins = getMins(row.start, row.end);
          const valid = row.task && row.start && row.end && row.cat && mins > 0;
          const cc = row.cat ? CATEGORIES[row.cat].color : "#cbd5e1";
          const cb = row.cat
            ? `color-mix(in srgb, ${CATEGORIES[row.cat].color} 9%, var(--card-bg, #fff))`
            : "var(--card-bg, #fff)";
          return (
            <div
              key={row.id}
              style={{
                background: "var(--card-bg, #fff)",
                borderRadius: 10,
                border: "1px solid var(--card-border, #e2e8f0)",
                borderLeft: `4px solid ${valid ? cc : "var(--card-border, #e2e8f0)"}`,
                boxShadow: "0 1px 2px rgba(19,32,58,0.06)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 14px",
                  background: valid ? cb : "var(--surface-2, #fafafa)",
                  borderBottom: "1px solid var(--line-soft, #f1f5f9)",
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 6,
                    background: valid ? cc : "var(--card-border, #e2e8f0)",
                    color: "#fff",
                    fontSize: 13,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {i + 1}
                </span>
                <div style={{ flex: "1 1 260px", minWidth: 220 }}>
                  <div style={{ position: "relative" }}>
                    <input
                      value={row.task}
                      onChange={(e) =>
                        handleTagInput(row.id, "task", e.target.value)
                      }
                      placeholder="業務名（必須）例：〇〇社 見積提出　#タグで分類できます"
                      aria-label={`${i + 1}件目の業務名`}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 7,
                        border: "1px solid var(--card-border, #e2e8f0)",
                        fontSize: 15,
                        color: "var(--text-primary, #1e293b)",
                        background: "var(--card-bg, #fff)",
                        outline: "none",
                        boxSizing: "border-box",
                        fontWeight: 500,
                      }}
                      onFocus={(e) => (e.target.style.borderColor = "var(--accent, #3B82F6)")}
                      onBlur={(e) => {
                        e.target.style.borderColor = "var(--card-border, #e2e8f0)";
                        setTimeout(
                          () =>
                            setTagSuggest({
                              rowId: null,
                              field: null,
                              candidates: [],
                              word: "",
                            }),
                          150,
                        );
                      }}
                    />
                    {tagSuggest.rowId === row.id &&
                      tagSuggest.field === "task" &&
                      tagSuggest.candidates.length > 0 && (
                        <div
                          style={{
                            position: "absolute",
                            top: "100%",
                            left: 0,
                            zIndex: 50,
                            background: "var(--card-bg, #fff)",
                            border: "1px solid var(--card-border, #e2e8f0)",
                            borderRadius: 8,
                            boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                            overflow: "hidden",
                            minWidth: 180,
                            marginTop: 2,
                          }}
                        >
                          {tagSuggest.candidates.map((tag) => (
                            <div
                              key={tag}
                              onMouseDown={() =>
                                applyTag(row.id, "task", row.task, tag)
                              }
                              style={{
                                padding: "8px 14px",
                                cursor: "pointer",
                                fontSize: 14,
                                color: "#6D28D9",
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                              onMouseEnter={(e) =>
                                (e.currentTarget.style.background = "#F5F3FF")
                              }
                              onMouseLeave={(e) =>
                                (e.currentTarget.style.background = "var(--card-bg, #fff)")
                              }
                            >
                              <span
                                style={{ color: "#8B5CF6", fontWeight: 600 }}
                              >
                                #{tag}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    {extractTags(row.task).length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          gap: 4,
                          flexWrap: "wrap",
                          marginTop: 6,
                        }}
                      >
                        {extractTags(row.task).map((tag) => (
                          <span
                            key={tag}
                            style={{
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: 8,
                              background: "#F5F3FF",
                              color: "#6D28D9",
                              fontSize: 12,
                              fontWeight: 600,
                              border: "1px solid #DDD6FE",
                            }}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {/* 区分：A〜E のボタンで選ぶ（選んだときの処理は従来のプルダウンと同じ upd） */}
                <div role="group" aria-label="業務区分" style={{ display: "flex", gap: 4 }}>
                  {Object.entries(CATEGORIES).map(([k, v]) => {
                    const on = row.cat === k;
                    return (
                      <button
                        key={k}
                        type="button"
                        title={`${k}: ${v.label}（${v.desc}）`}
                        aria-pressed={on}
                        onClick={() => upd(row.id, "cat", k)}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 6,
                          border: `1px solid ${on ? v.color : "var(--card-border, #e2e8f0)"}`,
                          background: on ? v.color : "var(--card-bg, #fff)",
                          color: on ? "#fff" : "var(--text-secondary, #64748b)",
                          fontSize: 15,
                          fontWeight: 700,
                          cursor: "pointer",
                          fontFamily: "inherit",
                          padding: 0,
                        }}
                      >
                        {k}
                      </button>
                    );
                  })}
                  {row.cat && CATEGORIES[row.cat] && (
                    <span
                      style={{
                        alignSelf: "center",
                        marginLeft: 6,
                        fontSize: 13,
                        fontWeight: 700,
                        color: "var(--text-secondary, #64748b)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {CATEGORIES[row.cat].label}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    flexWrap: "wrap",
                  }}
                >
                  <input
                    type="time"
                    value={row.start}
                    onChange={(e) => upd(row.id, "start", e.target.value)}
                    style={{
                      padding: "7px 10px",
                      borderRadius: 7,
                      border: "1px solid var(--card-border, #e2e8f0)",
                      fontSize: 15,
                      outline: "none",
                    }}
                  />
                  <span style={{ color: "var(--text-muted, #94a3b8)", fontSize: 14 }}>〜</span>
                  <input
                    type="time"
                    value={row.end}
                    onChange={(e) => upd(row.id, "end", e.target.value)}
                    style={{
                      padding: "7px 10px",
                      borderRadius: 7,
                      border: "1px solid var(--card-border, #e2e8f0)",
                      fontSize: 15,
                      outline: "none",
                    }}
                  />
                    {row._minsVisible && mins > 0 && (
                    <span
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: cc,
                        background: cb,
                        padding: "3px 8px",
                        borderRadius: 5,
                        border: `1px solid ${cc}33`,
                      }}
                    >
                      {mins}分
                    </span>
                  )}
                </div>
                <div
                  style={{
                    marginLeft: "auto",
                    alignItems: "center",
                    display: "flex",
                    gap: 6,
                    flexShrink: 0,
                  }}
                >
                  {row.task && (
                    <>
                      <button
                        onClick={() => {
                          setRows((p) => [
                            ...p,
                            {
                              ...newRow(),
                              task: row.task,
                              detail: row.detail,
                              start: row.start,
                              end: row.end,
                              cat: row.cat,
                            },
                          ]);
                        }}
                        style={{
                          background: "var(--accent-light, #EFF6FF)",
                          border: "1px solid var(--accent-border, #BFDBFE)",
                          cursor: "pointer",
                          color: "var(--accent, #3B82F6)",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          fontFamily: "inherit",
                        }}
                      >
                        複製
                      </button>
                      <button
                        onClick={() => {
                          setTemplateType("row");
                          setTemplateRowTarget(row);
                          setShowSaveTemplate(true);
                        }}
                        style={{
                          background: "var(--card-bg, #fff)",
                          border: "1px solid var(--card-border, #e2e8f0)",
                          cursor: "pointer",
                          color: "var(--text-secondary, #64748b)",
                          padding: "4px 8px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 600,
                          fontFamily: "inherit",
                        }}
                        title="この業務をテンプレートとして保存"
                      >
                        テンプレ保存
                      </button>
                    </>
                  )}
                  {rows.length > 1 && (
                    <button
                      onClick={() => delRow(row.id)}
                      aria-label={`${i + 1}件目を削除`}
                      style={{
                        background: "var(--card-bg, #fff)",
                        border: "1px solid var(--danger-border, #FECACA)",
                        cursor: "pointer",
                        color: "var(--danger, #DC2626)",
                        padding: "4px 8px",
                        borderRadius: 6,
                        display: "flex",
                        flexShrink: 0,
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      削除
                    </button>
                  )}
                </div>
              </div>
              <div
                style={{
                  padding: "12px 14px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <div>
                  <label
                    style={{
                      fontSize: 13.5,
                      color: "var(--text-secondary, #64748b)",
                      fontWeight: 600,
                      display: "block",
                      marginBottom: 4,
                    }}
                  >
                    詳細{" "}
                    <span style={{ fontWeight: 400, fontSize: 12.5, color: "var(--text-muted, #94a3b8)" }}>
                      （右下をドラッグして高さを調整できます）
                    </span>
                  </label>
                  <div style={{ position: "relative" }}>
                    <textarea
                      value={row.detail}
                      onChange={(e) =>
                        handleTagInput(row.id, "detail", e.target.value)
                      }
                      placeholder="場所・相手・内容・目的など詳細を入力...(#タグで分類できます)"
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        borderRadius: 7,
                        border: "1px solid var(--card-border, #e2e8f0)",
                        fontSize: 15,
                        color: "var(--text-primary, #1e293b)",
                        background: "var(--card-bg, #fff)",
                        outline: "none",
                        resize: "vertical",
                        minHeight: 104,
                        maxHeight: 480,
                        boxSizing: "border-box",
                        fontFamily: "inherit",
                        lineHeight: 1.7,
                      }}
                      onFocus={(e) => (e.target.style.borderColor = "var(--accent, #3B82F6)")}
                      onBlur={(e) => {
                        e.target.style.borderColor = "var(--card-border, #e2e8f0)";
                        setTimeout(
                          () =>
                            setTagSuggest({
                              rowId: null,
                              field: null,
                              candidates: [],
                              word: "",
                            }),
                          150,
                        );
                      }}
                    />
                    {tagSuggest.rowId === row.id &&
                      tagSuggest.field === "detail" &&
                      tagSuggest.candidates.length > 0 && (
                        <div
                          style={{
                            position: "absolute",
                            bottom: "100%",
                            left: 0,
                            zIndex: 50,
                            background: "var(--card-bg, #fff)",
                            border: "1px solid var(--card-border, #e2e8f0)",
                            borderRadius: 8,
                            boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                            overflow: "hidden",
                            minWidth: 180,
                            marginTop: 2,
                          }}
                        >
                          {tagSuggest.candidates.map((tag) => (
                            <div
                              key={tag}
                              onMouseDown={() =>
                                applyTag(row.id, "detail", row.detail, tag)
                              }
                              style={{
                                padding: "8px 14px",
                                cursor: "pointer",
                                fontSize: 14,
                                color: "#6D28D9",
                                display: "flex",
                                alignItems: "center",
                                gap: 6,
                              }}
                              onMouseEnter={(e) =>
                                (e.currentTarget.style.background = "#F5F3FF")
                              }
                              onMouseLeave={(e) =>
                                (e.currentTarget.style.background = "var(--card-bg, #fff)")
                              }
                            >
                              <span
                                style={{ color: "#8B5CF6", fontWeight: 600 }}
                              >
                                #{tag}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    {extractTags(row.detail).length > 0 && (
                      <div
                        style={{
                          display: "flex",
                          gap: 4,
                          flexWrap: "wrap",
                          marginTop: 6,
                        }}
                      >
                        {extractTags(row.detail).map((tag) => (
                          <span
                            key={tag}
                            style={{
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: 8,
                              background: "#F5F3FF",
                              color: "#6D28D9",
                              fontSize: 12,
                              fontWeight: 600,
                              border: "1px solid #DDD6FE",
                            }}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {row.managerComment && (
                  <div
                    style={{
                      background: "#FFFBEB",
                      border: "1px solid #FDE68A",
                      borderRadius: 8,
                      padding: "8px 12px",
                      display: "flex",
                      gap: 8,
                    }}
                  >
                    <span style={{ flexShrink: 0, display: "inline-flex", color: "var(--note-ink, #92400E)" }}><Icon name="msg" size={14} /></span>
                    <div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: "#D97706",
                          marginBottom: 2,
                        }}
                      >
                        上司コメント
                      </div>
                      <div
                        style={{
                          fontSize: 14,
                          color: "#92400E",
                          lineHeight: 1.6,
                        }}
                      >
                        {row.managerComment}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <button
        onClick={addRow_fn}
        style={{
          width: "100%",
          padding: "11px",
          borderRadius: 10,
          border: "2px dashed var(--line-strong, #cbd5e1)",
          background: "transparent",
          color: "var(--text-secondary, #64748b)",
          fontSize: 14,
          fontWeight: 600,
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          marginBottom: 16,
          transition: "all 0.2s",
          fontFamily: "inherit",
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = "var(--accent, #3B82F6)";
          e.currentTarget.style.color = "var(--accent, #3B82F6)";
          e.currentTarget.style.background = "var(--accent-light, #EFF6FF)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "var(--line-strong, #cbd5e1)";
          e.currentTarget.style.color = "var(--text-secondary, #64748b)";
          e.currentTarget.style.background = "transparent";
        }}
      >
        <Icon name="plus" size={16} />
        行を追加する（現在 {rows.length} 行）
      </button>
      <div style={{ display: "flex", justifyContent: "flex-end", margin: "-6px 0 14px" }}>
          {totalMins > 0 && (
            <div
              style={{
                padding: "8px 16px",
                background: "var(--accent-light, #EFF6FF)",
                borderRadius: 8,
                border: "1px solid var(--accent-border, #BFDBFE)",
              }}
            >
              <span style={{ fontSize: 13, color: "var(--text-secondary, #64748b)" }}>本日合計 </span>
              <span style={{ fontSize: 16, fontWeight: 700, color: "var(--accent, #3B82F6)" }}>
                {Math.floor(totalMins / 60)}h
                {totalMins % 60 > 0 ? `${totalMins % 60}m` : ""}
              </span>
            </div>
          )}
      </div>
      <div style={{ ...C, marginBottom: 14 }}>
        <label
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: "var(--text-primary, #1e293b)",
            display: "flex",
            alignItems: "center",
            gap: 7,
            marginBottom: 10,
          }}
        >
          <Icon name="msg" size={15} />
          本日の振り返り・総括コメント
          <span
            style={{
              fontSize: 13,
              color: "var(--text-muted, #94a3b8)",
              fontWeight: 400,
              marginLeft: 4,
            }}
          >
            （上司への共有事項）
          </span>
        </label>
        <textarea
          value={dayComment}
          onChange={(e) => setDayComment(e.target.value)}
          rows={4}
          placeholder="本日の振り返り・気づき・上司への共有事項を入力..."
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: 8,
            border: "1px solid var(--card-border, #e2e8f0)",
            fontSize: 15,
            color: "var(--text-primary, #1e293b)",
            background: "var(--card-bg, #fff)",
            outline: "none",
            resize: "vertical",
            minHeight: 110,
            fontFamily: "inherit",
            boxSizing: "border-box",
            lineHeight: 1.6,
          }}
          onFocus={(e) => (e.target.style.borderColor = "var(--accent, #3B82F6)")}
          onBlur={(e) => (e.target.style.borderColor = "var(--card-border, #e2e8f0)")}
        />
      </div>
      <div style={C}>
        <p
          style={{
            margin: "0 0 8px",
            fontSize: 13,
            fontWeight: 600,
            color: "var(--text-secondary, #64748b)",
          }}
        >
          業務区分
        </p>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {Object.entries(CATEGORIES).map(([k, v]) => (
            <div
              key={k}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "4px 10px",
                background: `color-mix(in srgb, ${v.color} 9%, var(--card-bg, #fff))`,
                borderRadius: 6,
                border: `1px solid ${v.color}33`,
              }}
            >
              <span style={{ fontWeight: 700, color: v.color, fontSize: 14 }}>
                {k}
              </span>
              <span style={{ fontSize: 13, color: "var(--text-secondary, #64748b)" }}>{v.desc}</span>
            </div>
          ))}
        </div>
      </div>
      {/* 画面下に固定する保存バー（転記ボタン・自動保存の表示・エラー） */}
      <div
        style={{
          position: "sticky",
          bottom: 0,
          zIndex: 20,
          marginTop: 14,
          padding: "12px 0",
          background: "linear-gradient(transparent, var(--bg, #f1f5f9) 30%)",
        }}
      >
        {saveError && (
          <div
            style={{
              background: "#FEF2F2",
              border: "1px solid #FECACA",
              borderRadius: 8,
              padding: "10px 14px",
              fontSize: 14,
              color: "#991B1B",
              marginTop: 8,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <span>⚠️ {saveError}</span>
            <button
              onClick={() => window.location.reload()}
              style={{ ...BB, padding: "4px 10px", fontSize: 13, flexShrink: 0 }}
            >
              再読み込み
            </button>
          </div>
        )}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          {draftSavedAt && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: 13.5,
                color: "var(--text-secondary, #64748b)",
                marginRight: "auto",
              }}
            >
              <span style={{ color: "#16A34A", display: "inline-flex" }}>
                <Icon name="check" size={14} />
              </span>
              下書きを自動保存しました（
              {String(draftSavedAt.getHours()).padStart(2, "0")}:
              {String(draftSavedAt.getMinutes()).padStart(2, "0")}）
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={saving}
            style={{ ...BP, opacity: saving ? 0.6 : 1 }}
          >
            {saved ? (
              <>
                <Icon name="check" size={16} />
                保存しました！
              </>
            ) : saving ? (
              <>転記中...（{saveSeconds}秒経過）</>
            ) : (
              <>
                <Icon name="save" size={16} />
                転記する
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export { DailyReportPage };
