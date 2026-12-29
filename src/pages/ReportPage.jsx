import { useEffect, useMemo, useState } from "react";
import { PieChart } from "../dashboard/charts";
import { CATEGORIES } from "../shared/constants";
import { Icon } from "../shared/Icon";
import { BB, BP, C, I } from "../shared/styles";
import { useIsMobile } from "../shared/useIsMobile";
import { supabase } from "../supabase";

function ReportPage({ currentUser, allUsers, groups, isAdmin, isSA }) {
  const [reportType, setReportType] = useState("weekly");
  const isMobile = useIsMobile();
  // 一覧の月（月次レポートは年）のまとまりのうち、開いているもの。null のときは最新だけ開く
  const [openGroups, setOpenGroups] = useState(null);
  const [scope, setScope] = useState("self"); // "self" | "all" | memberId
  const [reports, setReports] = useState([]);
  const [selectedPeriod, setSelectedPeriod] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [genMsg, setGenMsg] = useState("");
  const [showGenModal, setShowGenModal] = useState(false);
  const [genStartDate, setGenStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return d.toISOString().slice(0, 10);
  });

  const [genYear, setGenYear] = useState(() => new Date().getFullYear());
  const [genMonth, setGenMonth] = useState(() => new Date().getMonth() + 1);

  const teamMembers = useMemo(() => {
    if (!isAdmin) return [];
    return allUsers.filter((u) => {
      if (u.id === currentUser.id) return false;
      if (u.role === "superadmin") return false;
      if (isSA) return true;
      return String(u.groupId) === String(currentUser.groupId);
    });
  }, [allUsers, currentUser, isAdmin, isSA]);

  const nameOf = (userId) =>
    allUsers.find((u) => u.id === userId)?.name || "不明なユーザー";

  useEffect(() => {
    const fetchReports = async () => {
      setLoading(true);
      const table = reportType === "weekly" ? "weekly_reports" : "monthly_reports";
      let query = supabase.from(table).select("*");
      if (scope === "self") {
        query = query.eq("user_id", currentUser.id);
      } else if (scope === "all") {
        const ids = teamMembers.map((m) => m.id);
        query = query.in("user_id", ids.length > 0 ? ids : [currentUser.id]);
      } else {
        query = query.eq("user_id", scope);
      }
      const { data } = await query;
      setReports(data || []);
      setSelectedPeriod(null);
      setOpenGroups(null);
      setLoading(false);
    };
    fetchReports();
  }, [reportType, scope, currentUser.id, teamMembers]);

  const periodKey = (r) =>
    reportType === "weekly" ? `${r.period_start}_${r.period_end}` : `${r.year}_${String(r.month).padStart(2, "0")}`;
  const periodLabel = (r) =>
    reportType === "weekly" ? `${r.period_start} 〜 ${r.period_end}` : `${r.year}年${r.month}月`;

  const periodGroups = useMemo(() => {
    const g = {};
    reports.forEach((r) => {
      const k = periodKey(r);
      if (!g[k]) g[k] = [];
      g[k].push(r);
    });
    return Object.entries(g).sort((a, b) => b[0].localeCompare(a[0]));
  }, [reports, reportType]);

  // 何も選んでいないときは、最新の期間を表示する
  const activePeriod = selectedPeriod ?? periodGroups[0]?.[0] ?? null;
  const selectedReports = activePeriod
    ? periodGroups.find(([k]) => k === activePeriod)?.[1] || []
    : [];
  // 一覧を月ごと（月次は年ごと）にまとめる
  const listGroups = (() => {
    const g = [];
    periodGroups.forEach(([key, recs]) => {
      const r = recs[0];
      const gk = reportType === "weekly" ? String(r.period_start).slice(0, 7) : String(r.year);
      const label =
        reportType === "weekly"
          ? `${gk.slice(0, 4)}年${Number(gk.slice(5, 7))}月`
          : `${gk}年`;
      const last = g[g.length - 1];
      if (last && last.gk === gk) last.items.push([key, recs]);
      else g.push({ gk, label, items: [[key, recs]] });
    });
    return g;
  })();
  const isGroupOpen = (gk, idx) => (openGroups ? openGroups.includes(gk) : idx === 0);
  const toggleGroup = (gk) =>
    setOpenGroups((p) => {
      const cur = p ?? (listGroups[0] ? [listGroups[0].gk] : []);
      return cur.includes(gk) ? cur.filter((x) => x !== gk) : [...cur, gk];
    });

const deleteReport = async (r) => {
    if (!window.confirm(`${periodLabel(r)} のレポートを削除しますか？この操作は取り消せません。`)) return;
    const table = reportType === "weekly" ? "weekly_reports" : "monthly_reports";
    const { error } = await supabase.from(table).delete().eq("id", r.id);
    if (error) {
      alert("削除に失敗しました: " + error.message);
      return;
    }
    setReports((prev) => prev.filter((x) => x.id !== r.id));
    setSelectedPeriod(null);
  };

  const downloadReport = (r) => {
    const text = `${nameOf(r.user_id)} ${periodLabel(r)}\n生成日時: ${new Date(r.generated_at).toLocaleString("ja-JP")}\n\n${r.content}`;
    const blob = new Blob([text], { type: "text/plain;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${reportType === "weekly" ? "週報" : "月報"}_${nameOf(r.user_id)}_${periodKey(r)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateNow = async () => {
    setGenerating(true);
    setGenMsg("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      let body;
      if (reportType === "weekly") {
        const start = new Date(genStartDate);
        const end = new Date(genStartDate);
        end.setDate(end.getDate() + 6);
        const fmt = (d) => d.toISOString().slice(0, 10);
        body = {
          user_id: currentUser.id,
          report_type: "weekly",
          period_start: fmt(start),
          period_end: fmt(end),
        };
      } else {
        body = {
          user_id: currentUser.id,
          report_type: "monthly",
          year: genYear,
          month: genMonth,
        };
      }
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-report`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify(body),
        },
      );
      const result = await res.json();
      if (result.skipped) {
        setGenMsg("この期間に日報の記録がないため、レポートは作成されませんでした。");
      } else if (result.success) {
        setGenMsg("レポートを生成しました！");
        const table = reportType === "weekly" ? "weekly_reports" : "monthly_reports";
        const { data } = await supabase
          .from(table)
          .select("*")
          .eq("user_id", currentUser.id);
        setReports(data || []);
        setTimeout(() => {
          setShowGenModal(false);
          setGenMsg("");
        }, 1500);
      } else {
        setGenMsg("生成に失敗しました: " + (result.error || "不明なエラー"));
      }
    } catch (e) {
      setGenMsg("生成に失敗しました: " + e.message);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div>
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
        {isAdmin && (
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            style={{ ...I, width: "auto" }}
          >
            <option value="self">自分</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
            <option value="all">チーム全員</option>
          </select>
        )}
        <div style={{ display: "flex", gap: 4 }}>
          {[
            ["weekly", "週次レポート"],
            ["monthly", "月次レポート"],
          ].map(([id, label]) => (
            <button
              key={id}
              onClick={() => setReportType(id)}
              style={{
                padding: "7px 16px",
                borderRadius: 8,
                border: "none",
                cursor: "pointer",
                fontSize: 14,
                fontWeight: reportType === id ? 600 : 400,
                fontFamily: "inherit",
                background: reportType === id ? "var(--accent, #3B82F6)" : "transparent",
                color: reportType === id ? "#fff" : "var(--text-secondary, #64748b)",
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {scope === "self" && (
          <div style={{ marginLeft: "auto" }}>
            <button onClick={() => setShowGenModal(true)} style={BP}>
              {reportType === "weekly" ? "期間を設定して生成" : "月を指定して生成"}
            </button>
          </div>
        )}
      </div>

      {showGenModal && (
        <div
          style={{
            position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
            display: "flex", alignItems: "center", justifyContent: "center", zIndex: 200,
          }}
          onClick={(e) => e.target === e.currentTarget && setShowGenModal(false)}
        >
          <div style={{ background: "var(--card-bg, #fff)", borderRadius: 12, padding: 28, width: 420, maxWidth: "95vw", boxShadow: "0 24px 64px rgba(0,0,0,0.22)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
                {reportType === "weekly" ? "期間を設定して生成" : "月を指定して生成"}
              </h3>
              <button onClick={() => setShowGenModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted, #94a3b8)" }}>
                <Icon name="x" size={18} />
              </button>
            </div>
            {reportType === "weekly" ? (
              <>
                <div style={{ marginBottom: 8 }}>
                  <label style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 5 }}>
                    開始日（1週間分が対象になります）
                  </label>
                  <input
                    type="date"
                    value={genStartDate}
                    onChange={(e) => setGenStartDate(e.target.value)}
                    style={I}
                  />
                </div>
                <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)", marginBottom: 20 }}>
                  対象期間：{genStartDate} 〜 {(() => {
                    const d = new Date(genStartDate);
                    d.setDate(d.getDate() + 6);
                    return d.toISOString().slice(0, 10);
                  })()}
                </div>
              </>
            ) : (
              <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
                <select
                  value={genYear}
                  onChange={(e) => setGenYear(parseInt(e.target.value))}
                  style={{ ...I, width: "auto" }}
                >
                  {[genYear - 1, genYear, genYear + 1].map((y) => (
                    <option key={y} value={y}>{y}年</option>
                  ))}
                </select>
                <select
                  value={genMonth}
                  onChange={(e) => setGenMonth(parseInt(e.target.value))}
                  style={{ ...I, width: "auto" }}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                    <option key={m} value={m}>{m}月</option>
                  ))}
                </select>
              </div>
            )}
            {genMsg && (
              <div style={{ fontSize: 13, color: genMsg.includes("失敗") ? "#EF4444" : "#15803D", marginBottom: 14 }}>
                {genMsg}
              </div>
            )}
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => setShowGenModal(false)} style={BB}>
                キャンセル
              </button>
              <button onClick={handleGenerateNow} disabled={generating} style={{ ...BP, opacity: generating ? 0.6 : 1 }}>
                {generating ? "生成中..." : "生成する"}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}>
          読み込み中...
        </div>
      ) : periodGroups.length === 0 ? (
        <div style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}>
          レポートがまだありません
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "260px 1fr",
            gap: 16,
            alignItems: "start",
          }}
        >
          {isMobile ? (
            // スマホ：月ごとに区切った選択欄
            <label style={{ display: "block" }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 4 }}>
                期間を選ぶ
              </span>
              <select
                value={activePeriod || ""}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                style={{ ...I, fontSize: 15, padding: "10px 12px" }}
              >
                {listGroups.map((grp) => (
                  <optgroup key={grp.gk} label={grp.label}>
                    {grp.items.map(([key, recs]) => (
                      <option key={key} value={key}>
                        {periodLabel(recs[0])}
                        {scope === "all" ? `（${recs.length}名分）` : ""}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
          ) : (
            // PC：月ごとの見出しで開閉できる一覧
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {listGroups.map((grp, gi) => {
                const open = isGroupOpen(grp.gk, gi);
                return (
                  <div key={grp.gk}>
                    <button
                      onClick={() => toggleGroup(grp.gk)}
                      aria-expanded={open}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 10px",
                        background: "transparent",
                        border: "none",
                        cursor: "pointer",
                        fontFamily: "inherit",
                        textAlign: "left",
                        color: "var(--text-primary, #1e293b)",
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          color: "var(--text-muted, #94a3b8)",
                          transform: open ? "rotate(90deg)" : "none",
                          transition: "transform 0.15s",
                        }}
                      >
                        ▶
                      </span>
                      <span style={{ fontSize: 14, fontWeight: 700 }}>{grp.label}</span>
                      <span style={{ fontSize: 12.5, color: "var(--text-muted, #94a3b8)" }}>
                        {grp.items.length}件
                      </span>
                    </button>
                    {open && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 4 }}>
                        {grp.items.map(([key, recs]) => (
                          <div
                            key={key}
                            onClick={() => setSelectedPeriod(key)}
                            style={{
                              background: activePeriod === key ? "var(--accent-light, #EFF6FF)" : "var(--card-bg, #fff)",
                              border: `1px solid ${activePeriod === key ? "var(--accent-border, #BFDBFE)" : "var(--card-border, #e2e8f0)"}`,
                              borderRadius: 8,
                              padding: "9px 12px",
                              cursor: "pointer",
                            }}
                          >
                            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary, #1e293b)" }}>
                              {periodLabel(recs[0])}
                            </div>
                            <div style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)" }}>
                              {scope === "all" ? `${recs.length}名分` : "生成済み"}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div>
            {!activePeriod ? (
              <div style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}>
                一覧から期間を選んでください
              </div>
            ) : scope === "all" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {selectedReports.map((r) => (
                  <div key={r.id} style={C}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 10,
                        marginBottom: 10,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: "50%",
                            background: "var(--accent, #3B82F6)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#fff",
                            fontSize: 14,
                            fontWeight: 700,
                          }}
                        >
                          {nameOf(r.user_id)[0]}
                        </div>
                        <span style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary, #1e293b)" }}>
                          {nameOf(r.user_id)}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          onClick={() => downloadReport(r)}
                          style={{ ...BB, whiteSpace: "nowrap", padding: "5px 12px", fontSize: 13, gap: 4 }}
                        >
                          <Icon name="download" size={13} />
                          DL
                        </button>
                        <button
                          onClick={() => deleteReport(r)}
                          style={{ ...BB, whiteSpace: "nowrap", padding: "5px 12px", fontSize: 13, gap: 4, color: "var(--danger, #DC2626)", borderColor: "var(--danger-border, #FECACA)" }}
                        >
                          <Icon name="trash" size={13} />
                        </button>
                      </div>
                    </div>
                    <div style={{ fontSize: 14, color: "var(--text-body, #475569)", lineHeight: 1.8, whiteSpace: "pre-wrap" }}>
                      {r.content}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              selectedReports.map((r) => (
                <div key={r.id} style={C}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 10,
                      marginBottom: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary, #1e293b)" }}>
                        {periodLabel(r)}
                      </div>
                      <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
                        {nameOf(r.user_id)}・{new Date(r.generated_at).toLocaleString("ja-JP")} 生成
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        onClick={() => downloadReport(r)}
                        style={{ ...BB, whiteSpace: "nowrap", gap: 6 }}
                      >
                        <Icon name="download" size={14} />
                        ダウンロード
                      </button>
                      <button
                        onClick={() => deleteReport(r)}
                        style={{ ...BB, whiteSpace: "nowrap", gap: 6, color: "var(--danger, #DC2626)", borderColor: "var(--danger-border, #FECACA)" }}
                      >
                        <Icon name="trash" size={14} />
                        削除
                      </button>
                    </div>
                  </div>
                  {r.category_summary && (
                    <div style={{ borderTop: "1px solid var(--line-soft, #f1f5f9)", paddingTop: 12, marginBottom: 12 }}>
                      <PieChart
                        data={Object.entries(CATEGORIES).map(([k, v]) => ({
                          label: `${k}: ${v.label}`,
                          value: r.category_summary[k] || 0,
                          color: v.color,
                        }))}
                      />
                    </div>
                  )}
                  <div
                    style={{
                      borderTop: r.category_summary ? "none" : "1px solid var(--line-soft, #f1f5f9)",
                      paddingTop: r.category_summary ? 0 : 12,
                      fontSize: 14,
                      color: "var(--text-body, #475569)",
                      lineHeight: 1.8,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {r.content}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export { ReportPage };
