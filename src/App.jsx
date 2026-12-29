import { useEffect, useMemo, useState } from "react";
import { PieChart } from "./dashboard/charts";
import { DashboardAlerts } from "./dashboard/DashboardAlerts";
import { ManagerCommentsWidget } from "./dashboard/ManagerCommentsWidget";
import { QuoteWidget } from "./dashboard/QuoteWidget";
import { SummaryPanel } from "./dashboard/SummaryPanel";
import { WeatherWidget } from "./dashboard/WeatherWidget";
import { InviteModal } from "./pages/admin/InviteModal";
import { SuperAdminPage } from "./pages/admin/SuperAdminPage";
import { BoardPage } from "./pages/board/BoardPage";
import { DailyReportPage } from "./pages/DailyReportPage";
import { LogListPage } from "./pages/log/LogListPage";
import { MemberDetailPage } from "./pages/MemberDetailPage";
import { MyPage } from "./pages/mypage/MyPage";
import { TeamPage } from "./pages/TeamPage";
import { CATEGORIES } from "./shared/constants";
import { Icon } from "./shared/Icon";
import { BB, BP, C, I } from "./shared/styles";
import { useIsMobile } from "./shared/useIsMobile";
import { newRow, withRetry, withTimeout } from "./shared/utils";
import { supabase } from "./supabase";

function LoginPage({ onLogin }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [loginSeconds, setLoginSeconds] = useState(0);
  const go = async () => {
    setLoading(true);
    setErr("");
    setLoginSeconds(0);
    const timer = setInterval(() => setLoginSeconds((s) => s + 1), 1000);
    // パスワードの確認に成功したかどうか（成功後に止まった場合は再読み込みで回復させる）
    let signedIn = false;
    try {
      const { data, error } = await withTimeout(
        supabase.auth.signInWithPassword({ email, password: pass }),
        15000,
      );
      if (error) {
        setErr("メールアドレスまたはパスワードが正しくありません");
        return;
      }
      signedIn = true;

      // ログイン直後はセッション同期にタイムラグが生じることがあるため、
      // 失敗時は少し待って最大3回までリトライする
      let profile = null;
      let lastError = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        const { data: p, error: profileError } = await withTimeout(
          supabase.from("profiles").select("*").eq("id", data.user.id).single(),
          8000,
        );
        if (p && !profileError) {
          profile = p;
          break;
        }
        lastError = profileError;
        console.error(`プロフィール取得失敗(${attempt}回目):`, profileError);
        if (attempt < 3) await new Promise((r) => setTimeout(r, 500 * attempt));
      }

      if (!profile) {
        console.error("プロフィール取得に最終的に失敗しました:", lastError);
        setErr("ログインに成功しましたが、プロフィール情報の取得に失敗しました。ページを再読み込みしてください。");
        return;
      }
      onLogin({ ...profile, email: data.user.email });
    } catch (e) {
      console.error("ログイン処理で例外発生:", e);
      if (signedIn) {
        // 長時間放置したタブでは、ログイン自体は成功してもその後の通信が止まることがある。
        // ログイン状態は保存済みなので、再読み込みすればホーム画面が表示される
        setErr("ログインできました。画面を読み込み直しています…");
        setTimeout(() => window.location.reload(), 300);
        return;
      }
      setErr("ログインに時間がかかっているか、失敗しました。通信状況をご確認の上、もう一度お試しください。");
    } finally {
      clearInterval(timer);
      setLoading(false);
      setLoginSeconds(0);
    }
  };
  // ログイン画面はテーマ設定の外にあるため、色は直接指定する
  const si = {
    width: "100%",
    padding: "12px 14px",
    background: "var(--card-bg, #fff)",
    border: "1px solid #D5DCE6",
    borderRadius: 6,
    color: "#1C2534",
    fontSize: 15,
    outline: "none",
    boxSizing: "border-box",
    fontFamily: "inherit",
  };
  const lb = {
    color: "#556070",
    fontSize: 13,
    fontWeight: 700,
    display: "block",
    marginBottom: 6,
  };
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "40px 16px",
        boxSizing: "border-box",
        background: "#13203A",
        fontFamily: "'Noto Sans JP','Helvetica Neue',sans-serif",
      }}
    >
      {/* 中央：アプリ名とログインフォームをまとめたカード */}
      <div
        style={{
          width: "100%",
          maxWidth: 400,
          background: "#fff",
          borderRadius: 12,
          boxShadow: "0 12px 32px rgba(0,0,0,0.25)",
          padding: "40px 36px 32px",
          boxSizing: "border-box",
        }}
      >
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <h1 style={{ fontSize: 30, fontWeight: 700, margin: 0, color: "#13203A" }}>Sales TM</h1>
          <p style={{ color: "#556070", fontSize: 14, lineHeight: 1.7, margin: "10px 0 0" }}>
            {/* 言葉の途中で改行されないよう、まとまりごとに折り返す */}
            <span style={{ display: "inline-block" }}>毎日の営業活動を記録して、</span>
            <span style={{ display: "inline-block" }}>時間の使い方を振り返るための</span>
            <span style={{ display: "inline-block" }}>日報システムです。</span>
          </p>
        </div>
        {err && (
          <div
            style={{
              background: "#FEF2F2",
              border: "1px solid #FECACA",
              borderRadius: 6,
              padding: "10px 14px",
              marginBottom: 20,
              color: "#991B1B",
              fontSize: 14,
            }}
          >
            {err}
          </div>
        )}
        <div style={{ marginBottom: 16 }}>
          <label style={lb} htmlFor="login-email">
            メールアドレス
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="yourname@company.com"
            style={si}
            onKeyDown={(e) => e.key === "Enter" && go()}
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label style={lb} htmlFor="login-pass">
            パスワード
          </label>
          <input
            id="login-pass"
            type="password"
            autoComplete="current-password"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder="••••••••"
            style={si}
            onKeyDown={(e) => e.key === "Enter" && go()}
          />
        </div>
        <button
          onClick={go}
          disabled={loading}
          style={{
            width: "100%",
            padding: 13,
            borderRadius: 6,
            border: "none",
            background: loading ? "rgba(59,130,246,0.5)" : "#2563EB",
            color: "#fff",
            fontSize: 15,
            fontWeight: 700,
            cursor: loading ? "default" : "pointer",
            fontFamily: "inherit",
          }}
        >
          {loading ? `ログイン中...（${loginSeconds}秒経過）` : "ログイン"}
        </button>
        <p style={{ fontSize: 13, color: "#8592A3", textAlign: "center", marginTop: 16 }}>
          <span style={{ display: "inline-block" }}>パスワードを忘れた場合は、</span>
          <span style={{ display: "inline-block" }}>上司または管理者に連絡してください</span>
        </p>
      </div>
    </div>
  );
}
function RankingPage({ logs, users, currentUser }) {
  const [period, setPeriod] = useState("month");

  const getRange = () => {
    const today = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const todayStr = today.toISOString().split("T")[0];
    if (period === "day") return { from: todayStr, to: todayStr };
    if (period === "week") {
      const dow = today.getDay();
      const mon = new Date(today);
      mon.setDate(today.getDate() - (dow === 0 ? 6 : dow - 1));
      const sun = new Date(mon);
      sun.setDate(mon.getDate() + 6);
      return {
        from: mon.toISOString().split("T")[0],
        to: sun.toISOString().split("T")[0],
      };
    }
    const first = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-01`;
    const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return {
      from: first,
      to: `${last.getFullYear()}-${pad(last.getMonth() + 1)}-${pad(last.getDate())}`,
    };
  };

  const ranking = useMemo(() => {
    const { from, to } = getRange();
    const filtered = logs.filter(
      (l) => l.date >= from && l.date <= to && l.task !== "（コメントのみ）",
    );
    const countMap = {};
    filtered.forEach((l) => {
      if (!countMap[l.userId]) countMap[l.userId] = 0;
      countMap[l.userId]++;
    });
    return users
      .filter((u) => u.role !== "superadmin")
      .map((u) => ({ ...u, count: countMap[u.id] || 0 }))
      .sort((a, b) => b.count - a.count);
  }, [logs, users, period]);

  // 1〜3位は金・銀・銅の丸で表示する
  const medals = [
    { bg: "#E9B949", c: "#4A3300" },
    { bg: "#C9CED6", c: "#2E3540" },
    { bg: "#D69A6A", c: "#3D2210" },
  ];
  const periodLabel = { day: "今日", week: "今週", month: "今月" };

  return (
    <div style={{ maxWidth: 640 }}>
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
        }}
      >
        {[
          ["day", "今日"],
          ["week", "今週"],
          ["month", "今月"],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setPeriod(id)}
            style={{
              padding: "7px 20px",
              borderRadius: 8,
              border: "none",
              cursor: "pointer",
              fontSize: 14,
              fontWeight: period === id ? 600 : 400,
              fontFamily: "inherit",
              background: period === id ? "var(--accent, #3B82F6)" : "transparent",
              color: period === id ? "#fff" : "var(--text-secondary, #64748b)",
              transition: "all 0.15s",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {ranking.map((u, i) => {
          const isMe = u.id === currentUser.id;
          const rank = i + 1;
          const medal = medals[i] || null;
          const avatarBg =
            u.role === "admin"
              ? "#D97706"
              : "var(--accent, #3B82F6)";
          const maxCount = ranking[0]?.count || 1;

          return (
            <div
              key={u.id}
              style={{
                background: isMe ? "var(--accent-light, #EFF6FF)" : "var(--card-bg, #fff)",
                borderRadius: 10,
                border: `1px solid ${isMe ? "var(--accent-border, #BFDBFE)" : "var(--card-border, #e2e8f0)"}`,
                padding: "14px 18px",
                display: "flex",
                alignItems: "center",
                gap: 14,
                boxShadow:
                  rank <= 3 && u.count > 0
                    ? "0 2px 8px rgba(0,0,0,0.07)"
                    : "none",
              }}
            >
              <div style={{ width: 32, textAlign: "center", flexShrink: 0 }}>
                {medal && u.count > 0 ? (
                  <span
                    style={{
                      display: "inline-flex",
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 15,
                      fontWeight: 700,
                      background: medal.bg,
                      color: medal.c,
                    }}
                  >
                    {rank}
                  </span>
                ) : (
                  <span
                    style={{ fontSize: 15, fontWeight: 700, color: "var(--text-muted, #94a3b8)" }}
                  >
                    {rank}
                  </span>
                )}
              </div>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  flexShrink: 0,
                  background: avatarBg,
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
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <span
                    style={{
                      fontSize: 15,
                      fontWeight: isMe ? 700 : 600,
                      color: "var(--text-primary, #1e293b)",
                    }}
                  >
                    {u.name}
                  </span>
                  {isMe && (
                    <span
                      style={{
                        fontSize: 11,
                        background: "var(--accent, #3B82F6)",
                        color: "#fff",
                        padding: "1px 7px",
                        borderRadius: 8,
                        fontWeight: 600,
                      }}
                    >
                      あなた
                    </span>
                  )}
                </div>
                <div
                  style={{
                    height: 6,
                    background: "var(--surface-3, #f1f5f9)",
                    borderRadius: 3,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      borderRadius: 3,
                      background:
                        rank === 1
                          ? "#F59E0B"
                          : rank === 2
                            ? "#94a3b8"
                            : rank === 3
                              ? "#CD7F32"
                              : isMe
                                ? "var(--accent, #3B82F6)"
                                : "#cbd5e1",
                      width: `${maxCount > 0 ? (u.count / maxCount) * 100 : 0}%`,
                      transition: "width 0.6s",
                    }}
                  />
                </div>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0 }}>
                <div
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: rank === 1 && u.count > 0 ? "#F59E0B" : "var(--text-primary, #1e293b)",
                  }}
                >
                  {u.count}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)" }}>件</div>
              </div>
            </div>
          );
        })}
        {ranking.length === 0 && (
          <div
            style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}
          >
            データがありません
          </div>
        )}
      </div>
    </div>
  );
}

function AnnouncementPage({ currentUser, groups, isSA }) {
  const [announcements, setAnnouncements] = useState([]);
  const [reads, setReads] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadSeconds, setLoadSeconds] = useState(0);
  const [form, setForm] = useState({
    title: "",
    content: "",
    priority: "normal",
    target_group_id: "",
  });
  const [posting, setPosting] = useState(false);
  const [ok, setOk] = useState("");
  const [editId, setEditId] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    setLoadError(false);
    setLoadSeconds(0);
    const timer = setInterval(() => setLoadSeconds((s) => s + 1), 1000);
    try {
      const { data: ann } = await withRetry(
        () => withTimeout(
          supabase.from("announcements").select("*").order("created_at", { ascending: false }),
          10000,
        ),
        1,
        800,
      );
      const { data: rd } = await withRetry(
        () => withTimeout(
          supabase.from("announcement_reads").select("announcement_id").eq("user_id", currentUser.id),
          10000,
        ),
        1,
        800,
      );
      if (ann) setAnnouncements(ann);
      if (rd) setReads(new Set(rd.map((r) => r.announcement_id)));
    } catch (e) {
      console.error("お知らせの取得に失敗しました:", e);
      setLoadError(true);
    } finally {
      clearInterval(timer);
      setLoading(false);
      setLoadSeconds(0);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const markRead = async (id) => {
    if (reads.has(id)) return;
    await supabase
      .from("announcement_reads")
      .insert({ announcement_id: id, user_id: currentUser.id });
    setReads((p) => new Set([...p, id]));
  };

  const handlePost = async () => {
    if (!form.title || !form.content) return;
    setPosting(true);
    if (editId) {
      const { error } = await supabase
        .from("announcements")
        .update({
          title: form.title,
          content: form.content,
          priority: form.priority,
          target_group_id: form.target_group_id
            ? parseInt(form.target_group_id)
            : null,
        })
        .eq("id", editId);
      if (!error) {
        setAnnouncements((p) =>
          p.map((a) =>
            a.id === editId
              ? {
                  ...a,
                  ...form,
                  target_group_id: form.target_group_id
                    ? parseInt(form.target_group_id)
                    : null,
                }
              : a,
          ),
        );
        setOk("更新しました！");
      }
      setEditId(null);
    } else {
      const { data, error } = await supabase
        .from("announcements")
        .insert({
          title: form.title,
          content: form.content,
          priority: form.priority,
          target_group_id: form.target_group_id
            ? parseInt(form.target_group_id)
            : null,
          created_by: currentUser.id,
        })
        .select()
        .single();
      if (!error && data) {
        setAnnouncements((p) => [data, ...p]);
        setOk("投稿しました！");
      }
    }
    setForm({
      title: "",
      content: "",
      priority: "normal",
      target_group_id: "",
    });
    setPosting(false);
    setTimeout(() => setOk(""), 2000);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("このお知らせを削除しますか？")) return;
    await supabase.from("announcements").delete().eq("id", id);
    setAnnouncements((p) => p.filter((a) => a.id !== id));
  };

  const priorityStyle = {
    normal: {
      bg: "#EFF6FF",
      color: "#1D4ED8",
      border: "#BFDBFE",
      label: "通常",
    },
    important: {
      bg: "#FEF3C7",
      color: "#D97706",
      border: "#FDE68A",
      label: "重要",
    },
    urgent: {
      bg: "#FEF2F2",
      color: "#991B1B",
      border: "#FECACA",
      label: "緊急",
    },
  };

  const visibleAnnouncements = announcements.filter((a) => {
    if (!a.target_group_id) return true;
    return String(a.target_group_id) === String(currentUser.groupId) || isSA;
  });

  const unreadCount = visibleAnnouncements.filter(
    (a) => !reads.has(a.id),
  ).length;

  return (
    <div>
      {isSA && (
        <div style={{ ...C, marginBottom: 20 }}>
          <h3
            style={{
              margin: "0 0 16px",
              fontSize: 15,
              fontWeight: 700,
              color: "var(--text-primary, #1e293b)",
            }}
          >
            {editId ? "お知らせを編集" : "お知らせを投稿"}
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
          <div style={{ marginBottom: 12 }}>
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
              value={form.title}
              onChange={(e) =>
                setForm((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="お知らせのタイトル"
              style={I}
            />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label
              style={{
                fontSize: 13,
                color: "var(--text-secondary, #64748b)",
                display: "block",
                marginBottom: 5,
              }}
            >
              本文
            </label>
            <textarea
              value={form.content}
              onChange={(e) =>
                setForm((p) => ({ ...p, content: e.target.value }))
              }
              rows={4}
              placeholder="お知らせの内容を入力..."
              style={{
                ...I,
                resize: "vertical",
                minHeight: 80,
                lineHeight: 1.6,
              }}
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 12,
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
                重要度
              </label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm((p) => ({ ...p, priority: e.target.value }))
                }
                style={I}
              >
                <option value="normal">通常</option>
                <option value="important">重要</option>
                <option value="urgent">緊急</option>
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
                対象グループ
              </label>
              <select
                value={form.target_group_id}
                onChange={(e) =>
                  setForm((p) => ({ ...p, target_group_id: e.target.value }))
                }
                style={I}
              >
                <option value="">全員</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={handlePost}
              disabled={posting || !form.title || !form.content}
              style={{
                ...BP,
                opacity: posting || !form.title || !form.content ? 0.4 : 1,
              }}
            >
              <Icon name="msg" size={14} />
              {editId ? "更新する" : "投稿する"}
            </button>
            {editId && (
              <button
                onClick={() => {
                  setEditId(null);
                  setForm({
                    title: "",
                    content: "",
                    priority: "normal",
                    target_group_id: "",
                  });
                }}
                style={BB}
              >
                キャンセル
              </button>
            )}
          </div>
        </div>
      )}

      <div
        style={{
          ...C,
          marginBottom: 16,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
          お知らせ一覧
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
          読み込み中...（{loadSeconds}秒経過）
        </div>
      ) : loadError ? (
        <div style={{ ...C, textAlign: "center", padding: 48 }}>
          <p style={{ color: "var(--text-muted, #94a3b8)", marginBottom: 14, fontSize: 14 }}>
            読み込みに時間がかかっています。通信状況をご確認の上、再試行してください。
          </p>
          <button onClick={fetchAll} style={BP}>
            再試行
          </button>
        </div>
      ) : visibleAnnouncements.length === 0 ? (
        <div
          style={{ ...C, textAlign: "center", color: "var(--text-muted, #94a3b8)", padding: 48 }}
        >
          お知らせはありません
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {visibleAnnouncements.map((a) => {
            const ps = priorityStyle[a.priority] || priorityStyle.normal;
            const isRead = reads.has(a.id);
            const targetGroup = groups.find((g) => g.id === a.target_group_id);
            return (
              <div
                key={a.id}
                onClick={() => markRead(a.id)}
                style={{
                  ...C,
                  borderLeft: `4px solid ${isRead ? "var(--card-border, #e2e8f0)" : ps.border}`,
                  cursor: "pointer",
                  opacity: isRead ? 0.85 : 1,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                    marginBottom: 10,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                        marginBottom: 6,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          padding: "2px 9px",
                          borderRadius: 20,
                          background: ps.bg,
                          color: ps.color,
                          border: `1px solid ${ps.border}`,
                        }}
                      >
                        {ps.label}
                      </span>
                      {targetGroup && (
                        <span
                          style={{
                            fontSize: 12,
                            padding: "2px 9px",
                            borderRadius: 20,
                            background: "var(--surface-3, #f1f5f9)",
                            color: "var(--text-secondary, #64748b)",
                            border: "1px solid var(--card-border, #e2e8f0)",
                          }}
                        >
                          宛先：{targetGroup.name}
                        </span>
                      )}
                      {!targetGroup && (
                        <span
                          style={{
                            fontSize: 12,
                            padding: "2px 9px",
                            borderRadius: 20,
                            background: "var(--surface-3, #f1f5f9)",
                            color: "var(--text-secondary, #64748b)",
                            border: "1px solid var(--card-border, #e2e8f0)",
                          }}
                        >
                          宛先：全員
                        </span>
                      )}
                      {!isRead && (
                        <span
                          style={{
                            fontSize: 11,
                            background: "#EF4444",
                            color: "#fff",
                            padding: "1px 7px",
                            borderRadius: 8,
                            fontWeight: 700,
                          }}
                        >
                          NEW
                        </span>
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
                      {a.title}
                    </div>
                    <div
                      style={{
                        fontSize: 14,
                        color: "var(--text-body, #475569)",
                        lineHeight: 1.7,
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {a.content}
                    </div>
                  </div>
                  {isSA && (
                    <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditId(a.id);
                          setForm({
                            title: a.title,
                            content: a.content,
                            priority: a.priority,
                            target_group_id: a.target_group_id
                              ? String(a.target_group_id)
                              : "",
                          });
                        }}
                        style={{
                          ...BB,
                          padding: "4px 10px",
                          fontSize: 13,
                          gap: 4,
                        }}
                      >
                        <Icon name="edit" size={12} />
                        編集
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(a.id);
                        }}
                        style={{
                          ...BB,
                          padding: "4px 10px",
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
                        <Icon name="trash" size={12} />
                        削除
                      </button>
                    </div>
                  )}
                </div>
                <div
                  style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)", textAlign: "right" }}
                >
                  {new Date(a.created_at).toLocaleString("ja-JP")}
                  {isRead && <span style={{ marginLeft: 8 }}>✓ 既読</span>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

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

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem("darkMode") === "true",
  );
  const [accentColor, setAccentColor] = useState(
    () => localStorage.getItem("accentColor") || "blue",
  );
  const [inviteSession, setInviteSession] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);

  // ▼ セッション自動復元
  useEffect(() => {
    // 初回マウント時に即座にセッション確認
    const initSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (session?.user) {
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .single();
          if (profile && !profileError) {
            setCurrentUser({
              ...profile,
              email: session.user.email,
              groupId: profile.group_id,
            });
          }
        }
      } catch (e) {
        console.error("セッション復元エラー:", e);
      } finally {
        setAuthLoading(false);
      }
    };
    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "TOKEN_REFRESHED") {
        if (session?.user) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", session.user.id)
            .single();
          if (profile) {
            setCurrentUser({
              ...profile,
              email: session.user.email,
              groupId: profile.group_id,
            });
          }
        }
      } else if (event === "SIGNED_OUT") {
        setCurrentUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // タイムアウト保険：6秒（低速ネットワーク・古いPCでも安全に動作するよう延長）
  useEffect(() => {
    const timer = setTimeout(() => {
      setAuthLoading(false);
    }, 6000);
    return () => clearTimeout(timer);
  }, []);
  // ▲ セッション自動復元ここまで

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("type=invite") || hash.includes("type=recovery")) {
      setInviteSession(true);
    }
  }, []);
  // タブが裏に回っていた後、操作可能な状態に戻ったタイミングでログイン状態を自動チェックする。
  // 一時的な通信の乱れなら自動再試行で回復し、それでも失敗する場合のみ最終手段としてリロードする。
  useEffect(() => {
    let hiddenAt = null;
    const handleVisibility = async () => {
      if (document.visibilityState !== "visible") {
        hiddenAt = Date.now();
        return;
      }
      // ログイン画面のまま5分以上裏に回っていたら、入力を始める前に読み込み直す
      // （招待メールからのパスワード設定画面は、読み込み直すと手続きが崩れるので対象外）
      if (!currentUser && !inviteSession && hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) {
        window.location.reload();
        return;
      }
      try {
        const { data } = await withRetry(
          () => withTimeout(supabase.auth.getSession(), 8000),
          2,
          1000,
        );
        if (!data?.session && currentUser) {
          window.location.reload();
        }
      } catch (e) {
        console.error("セッション再確認に失敗しました:", e);
        if (currentUser) window.location.reload();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [currentUser, inviteSession]);
  const [page, setPage] = useState("dashboard");
  const [logs, setLogs] = useState([]);
  const [reportDraft, _setReportDraft] = useState(() => {
    try {
      const saved = localStorage.getItem("reportDraft");
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });
  const setReportDraft = (updater) => {
    _setReportDraft((p) => {
      const next = typeof updater === "function" ? updater(p) : updater;
      try {
        if (next) localStorage.setItem("reportDraft", JSON.stringify(next));
        else localStorage.removeItem("reportDraft");
      } catch (e) {
        console.error("ドラフト保存エラー:", e);
      }
      return next;
    });
  };
  useEffect(() => {
    const fetchLogs = async () => {
      const { data, error } = await supabase
        .from("logs")
        .select("*")
        .order("date", { ascending: false });
      const { data: dayComments } = await supabase
        .from("day_comments")
        .select("*");
      // user_id + date をキーにして振り返りコメントを高速に引けるマップを作る
      const commentMap = new Map();
      (dayComments || []).forEach((c) => {
        commentMap.set(`${c.user_id}_${c.date}`, c.comment);
      });
      if (!error && data) {
        const logsWithComments = data.map((l) => ({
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
          managerComment: l.manager_comment || "",
          managerDayComment: l.manager_day_comment || "",
          dayComment: commentMap.get(`${l.user_id}_${l.date}`) || "",
        }));
        // 業務行が1件もない日でも振り返りコメントが残っていれば一覧に表示できるよう、
        // 該当する日付の組み合わせがlogsに存在しない場合は「コメントのみ」の仮想エントリを追加する
        const existingKeys = new Set(logsWithComments.map((l) => `${l.userId}_${l.date}`));
        const virtualEntries = (dayComments || [])
          .filter((c) => !existingKeys.has(`${c.user_id}_${c.date}`))
          .map((c) => ({
            id: `virtual_${c.user_id}_${c.date}`,
            date: c.date,
            task: "（コメントのみ）",
            detail: "",
            start: "",
            end: "",
            minutes: 0,
            cat: "other",
            user: c.user_name,
            userId: c.user_id,
            managerComment: "",
            managerDayComment: "",
            dayComment: c.comment || "",
          }));
        setLogs([...logsWithComments, ...virtualEntries]);
      }
    };
    if (currentUser) fetchLogs();
  }, [currentUser]);
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [boards, setBoards] = useState({});
  useEffect(() => {
    const fetchUsers = async () => {
      const { data, error } = await supabase.from("profiles").select("*");
      if (!error && data) {
        setUsers(
          data.map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role,
            groupId: u.group_id,
            group_id: u.group_id,
            manager_id: u.manager_id,
          })),
        );
      }
    };
    if (currentUser) fetchUsers();
  }, [currentUser]);

  useEffect(() => {
    const fetchGroups = async () => {
      const { data, error } = await supabase.from("groups").select("*");
      if (!error && data) setGroups(data);
    };
    if (currentUser) fetchGroups();
  }, [currentUser]);
  useEffect(() => {
    const fetchBoards = async () => {
      const { data: cards } = await supabase.from("kanban_cards").select("*");
      const { data: cols } = await supabase
        .from("kanban_cols")
        .select("*")
        .order("position");
      const { data: users } = await supabase.from("profiles").select("*");

      if (!users) return;

      const newBoards = {};
      const defaultCols = [
        { col_id: "todo", name: "未着手", position: 0 },
        { col_id: "prog", name: "進行中", position: 1 },
        { col_id: "done", name: "完了", position: 2 },
      ];

      for (const u of users) {
        const userCols = (cols || []).filter((c) => c.user_id === u.id);

        let finalCols;
        if (userCols.length > 0) {
          finalCols = userCols.map((c) => ({ id: c.col_id, name: c.name }));
        } else if (u.id === currentUser.id) {
          // 自分のカラムだけ自動作成
          await supabase
            .from("kanban_cols")
            .insert(defaultCols.map((c) => ({ ...c, user_id: u.id })));
          finalCols = defaultCols.map((c) => ({ id: c.col_id, name: c.name }));
        } else {
          finalCols = defaultCols.map((c) => ({ id: c.col_id, name: c.name }));
        }

        newBoards[u.id] = {
          cols: finalCols,
          cards: (cards || [])
            .filter((c) => c.user_id === u.id)
            .map((c) => ({
              id: c.id,
              col: c.col,
              title: c.title,
              desc: c.description,
              prio: c.prio,
              due: c.due,
              comments: c.comments || [],
            })),
        };
      }
      setBoards(newBoards);
    };
    if (currentUser) fetchBoards();
  }, [currentUser]);
  const [selectedMember, setSelectedMember] = useState(null);
  const [showInvite, setShowInvite] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // 画面幅の変化（スマホの向き変更・ウィンドウの拡大縮小）に追従する
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768,
  );
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const login = (u) => {
    setCurrentUser({
      ...u,
      groupId: u.group_id, // group_idをgroupIdにも設定
    });
    setPage("dashboard");
  };
  const logout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setPage("dashboard");
    setSelectedMember(null);
    setReportDraft(null); // ← ここに追加
  };
  const refreshUsers = async () => {
    const { data, error } = await supabase.from("profiles").select("*");
    if (!error && data) {
      setUsers(
        data.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          groupId: u.group_id,
          group_id: u.group_id,
          manager_id: u.manager_id,
        })),
      );
    }
  };
  const saveLogs = (nl, commentUpdate) => {
    if (commentUpdate) {
      // コメントのみ更新の場合、既存ログのdayCommentを更新
      setLogs((p) =>
        p.map((l) =>
          l.date === commentUpdate.date && l.userId === commentUpdate.userId
            ? { ...l, dayComment: commentUpdate.dayComment }
            : l,
        ),
      );
    }
    if (nl.length > 0) {
      setLogs((p) => [
        ...p,
        ...nl.map((l, i) => ({ ...l, id: p.length + i + 1 })),
      ]);
    }
  };
  const deleteLog = async (id) => {
    const { error } = await supabase.from("logs").delete().eq("id", id);
    if (!error) {
      setLogs((p) => {
        const target = p.find((l) => l.id === id);
        const remaining = p.filter((l) => l.id !== id);
        if (!target) return remaining;
        // 同じ日・同じユーザーの業務行が他に残っているか確認
        const sameDayLogs = remaining.filter(
          (l) => l.date === target.date && l.userId === target.userId,
        );
        const hasRealTask = sameDayLogs.some((l) => l.task !== "（コメントのみ）");
        if (!hasRealTask && target.dayComment && target.dayComment.trim()) {
          // 業務行が0件になったが振り返りコメントが残っている場合、
          // 表示が消えないよう「コメントのみ」の仮想エントリを即座に補完する
          const alreadyHasVirtual = sameDayLogs.some((l) => l.task === "（コメントのみ）");
          if (alreadyHasVirtual) return remaining;
          return [
            ...remaining,
            {
              id: `virtual_${target.userId}_${target.date}`,
              date: target.date,
              task: "（コメントのみ）",
              detail: "",
              start: "",
              end: "",
              minutes: 0,
              cat: "other",
              user: target.user,
              userId: target.userId,
              managerComment: "",
              managerDayComment: target.managerDayComment || "",
              dayComment: target.dayComment,
            },
          ];
        }
        return remaining;
      });
    }
  };
  const editLog = (updated) => {
    setLogs((p) => p.map((l) => (l.id === updated.id ? updated : l)));
  };
  const saveMgrComment = async (id, comment) => {
    const { error } = await supabase
      .from("logs")
      .update({ manager_comment: comment })
      .eq("id", id);
    if (!error) {
      setLogs((p) =>
        p.map((l) => (l.id === id ? { ...l, managerComment: comment } : l)),
      );
    }
  };
  // メンバー本人の振り返りコメント（day_comment）を編集・削除する
  const updateMemberDayComment = async (date, userName, comment, userId) => {
    if (!userId) {
      alert("更新に失敗しました: ユーザー情報が取得できませんでした");
      return;
    }
    const trimmed = comment.trim();
    const { error } = trimmed
      ? await supabase
          .from("day_comments")
          .upsert(
            { user_id: userId, user_name: userName, date, comment: trimmed },
            { onConflict: "user_id,date" },
          )
      : await supabase
          .from("day_comments")
          .delete()
          .eq("user_id", userId)
          .eq("date", date);
    if (!error) {
      setLogs((p) => {
        const updated = p.map((l) =>
          l.date === date && l.userId === userId
            ? { ...l, dayComment: trimmed }
            : l,
        );
        // コメントが空になり、かつ実業務行が無い（＝仮想エントリのみ）場合は
        // 表示する理由がなくなるので仮想エントリ自体を取り除く
        if (!trimmed) {
          return updated.filter(
            (l) =>
              !(
                l.date === date &&
                l.userId === userId &&
                l.task === "（コメントのみ）"
              ),
          );
        }
        return updated;
      });
    } else {
      alert("更新に失敗しました: " + error.message);
    }
  };

  const saveDayComment = async (date, user, comment) => {
    const { error } = await supabase
      .from("logs")
      .update({ manager_day_comment: comment })
      .eq("date", date)
      .eq("user_name", user);
    if (!error) {
      setLogs((p) =>
        p.map((l) =>
          l.date === date && l.user === user
            ? { ...l, managerDayComment: comment }
            : l,
        ),
      );
    }
  };
  const selectMember = (m) => {
    setSelectedMember(m);
    setPage("member_detail");
  };
  const backToTeam = () => {
    setSelectedMember(null);
    setPage("team");
  };

  if (inviteSession) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "#13203A",
          fontFamily: "'Noto Sans JP','Helvetica Neue',sans-serif",
        }}
      >
        <div
          style={{
            background: "rgba(255,255,255,0.03)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 20,
            padding: "48px 44px",
            width: 400,
            boxShadow: "0 25px 60px rgba(0,0,0,0.4)",
          }}
        >
          <div style={{ textAlign: "center", marginBottom: 36 }}>
            <h1
              style={{
                color: "#fff",
                fontSize: 24,
                fontWeight: 700,
                margin: 0,
              }}
            >
              Sales TM
            </h1>
            <p
              style={{
                color: "rgba(255,255,255,0.45)",
                fontSize: 14,
                margin: "6px 0 0",
              }}
            >
              パスワードを設定してください
            </p>
          </div>
          {passwordSaved ? (
            <div
              style={{
                background: "rgba(34,197,94,0.12)",
                border: "1px solid rgba(34,197,94,0.3)",
                borderRadius: 8,
                padding: "10px 14px",
                color: "#86efac",
                fontSize: 14,
                textAlign: "center",
              }}
            >
              パスワードを設定しました！ログインページへ移動してください。
              <br />
              <button
                onClick={() => {
                  setInviteSession(false);
                  window.location.hash = "";
                }}
                style={{
                  marginTop: 12,
                  padding: "8px 20px",
                  borderRadius: 8,
                  border: "none",
                  background: "var(--accent, #3B82F6)",
                  color: "#fff",
                  fontSize: 14,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                ログインへ
              </button>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: 20 }}>
                <label
                  style={{
                    color: "rgba(255,255,255,0.6)",
                    fontSize: 13,
                    display: "block",
                    marginBottom: 6,
                  }}
                >
                  新しいパスワード
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    background: "rgba(255,255,255,0.07)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 8,
                    color: "#fff",
                    fontSize: 15,
                    outline: "none",
                    boxSizing: "border-box",
                    fontFamily: "inherit",
                  }}
                />
              </div>
              <button
                onClick={async () => {
                  if (!newPassword) return;
                  const { error } = await supabase.auth.updateUser({
                    password: newPassword,
                  });
                  if (!error) setPasswordSaved(true);
                  else alert("エラーが発生しました: " + error.message);
                }}
                style={{
                  width: "100%",
                  padding: 13,
                  borderRadius: 8,
                  border: "none",
                  background: "var(--accent, #3B82F6)",
                  color: "#fff",
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: "pointer",
                  fontFamily: "inherit",
                }}
              >
                パスワードを設定する
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  // ▼ 追加：認証確認中はローディング表示
  if (authLoading) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          height: "100vh",
          background: "var(--surface-2, #f8fafc)",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div
          style={{
            width: 40,
            height: 40,
            border: "3px solid var(--card-border, #e2e8f0)",
            borderTop: "3px solid var(--accent, #3B82F6)",
            borderRadius: "50%",
            animation: "spin 0.8s linear infinite",
          }}
        />
        <div style={{ color: "var(--text-secondary, #64748b)", fontSize: 15 }}>読み込み中...</div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }
  // ▲ 追加ここまで

  const ACCENT_COLORS = {
    blue: {
      primary: "#3B82F6",
      gradient: "135deg,#3B82F6,#6366F1",
      light: "#EFF6FF",
      border: "#BFDBFE",
      ink: "#1D4ED8",
    },
    purple: {
      primary: "#8B5CF6",
      gradient: "135deg,#8B5CF6,#A855F7",
      light: "#F5F3FF",
      border: "#DDD6FE",
      ink: "#6D28D9",
    },
    green: {
      primary: "#10B981",
      gradient: "135deg,#10B981,#059669",
      light: "#ECFDF5",
      border: "#A7F3D0",
      ink: "#047857",
    },
    red: {
      primary: "#EF4444",
      gradient: "135deg,#EF4444,#DC2626",
      light: "#FEF2F2",
      border: "#FECACA",
      ink: "#B91C1C",
    },
    orange: {
      primary: "#F59E0B",
      gradient: "135deg,#F59E0B,#D97706",
      light: "#FFFBEB",
      border: "#FDE68A",
      ink: "#B45309",
    },
    pink: {
      primary: "#EC4899",
      gradient: "135deg,#EC4899,#DB2777",
      light: "#FDF2F8",
      border: "#FBCFE8",
      ink: "#BE185D",
    },
  };
  const ACCENT_LABELS = {
    blue: "ブルー",
    purple: "パープル",
    green: "グリーン",
    red: "レッド",
    orange: "オレンジ",
    pink: "ピンク",
  };
  const accent = ACCENT_COLORS[accentColor] || ACCENT_COLORS.blue;

  const themeVars = {
    "--accent": accent.primary,
    "--accent-gradient": `linear-gradient(${accent.gradient})`,
    // ダークモードでは、淡い色をテーマ色を薄く混ぜた暗めの色にする
    "--accent-light": darkMode
      ? `color-mix(in srgb, ${accent.primary} 22%, transparent)`
      : accent.light,
    "--accent-border": darkMode
      ? `color-mix(in srgb, ${accent.primary} 45%, transparent)`
      : accent.border,
    // 選択中の文字色（淡い背景の上で読める濃さ）。ダークでは基本色を使う
    "--accent-ink": darkMode ? accent.primary : accent.ink,
    "--bg": darkMode ? "#0f172a" : "#f1f5f9",
    "--sidebar-bg": darkMode ? "#08101E" : "#13203A",
    "--card-bg": darkMode ? "#1e293b" : "#ffffff",
    "--card-border": darkMode ? "#334155" : "#e2e8f0",
    "--text-primary": darkMode ? "#f1f5f9" : "#1e293b",
    "--text-secondary": darkMode ? "#94a3b8" : "#64748b",
    "--text-muted": darkMode ? "#7C8AA0" : "#94a3b8",
    "--text-body": darkMode ? "#CBD5E1" : "#475569",
    "--surface-2": darkMode ? "#1B2840" : "#f8fafc",
    "--surface-3": darkMode ? "#22304A" : "#f1f5f9",
    "--line-soft": darkMode ? "#26324A" : "#f1f5f9",
    "--line-strong": darkMode ? "#3A4760" : "#cbd5e1",
    "--danger": darkMode ? "#F87171" : "#DC2626",
    "--danger-border": darkMode ? "#7F1D1D" : "#FECACA",
    "--danger-soft": darkMode ? "#3A1818" : "#FEF2F2",
    "--note-bg": darkMode ? "#2A2410" : "#FFF8E6",
    "--note-line": darkMode ? "#B8902E" : "#E9B949",
    "--note-ink": darkMode ? "#F1D58A" : "#6B4A00",
    "--input-bg": darkMode ? "#0f172a" : "#fafafa",
    "--input-border": darkMode ? "#334155" : "#e2e8f0",
  };

  if (!currentUser) return <LoginPage onLogin={login} />;
  const isSA = currentUser.role === "superadmin";
  const isAdmin = currentUser.role === "admin" || isSA;
  const myGroup = groups.find((g) => g.id === currentUser.groupId);
  const roleLabel = isSA
    ? "管理者"
    : currentUser.role === "admin"
      ? "上司"
      : "部下";
  const avatarBg = "var(--accent, #3B82F6)";
  const navItems = [
    { id: "dashboard", label: "ダッシュボード", icon: "chart" },
    { id: "report", label: "日報入力", icon: "edit" },
    { id: "log", label: "自分の記録", icon: "list" },
    ...(isAdmin && !isSA
      ? [{ id: "team", label: "部下の記録", icon: "users" }]
      : []),
    { id: "board", label: "ToDoリスト", icon: "board" },
    // divider: この項目の上に区切り線を入れる
    { id: "announcement", label: "お知らせ", icon: "megaphone", divider: true },
    { id: "ranking", label: "ランキング", icon: "trophy" },
    { id: "reports", label: "レポート", icon: "doc" },
    { id: "mypage", label: "マイページ", icon: "person" },
    ...(!isSA ? [{ id: "feedback", label: "意見・要望", icon: "msg" }] : []),
    ...(isSA ? [{ id: "feedbackAdmin", label: "意見箱", icon: "inbox" }] : []),
    ...(isSA
      ? [{ id: "superadmin", label: "システム管理", icon: "settings" }]
      : []),
    ...(isAdmin || isSA
      ? [{ id: "invite", label: "ユーザー招待", icon: "plus" }]
      : []),
  ];
  const titles = {
    dashboard: "ダッシュボード",
    report: "日報入力",
    log: "自分の記録",
    mypage: "マイページ",
    reports: "レポート",
    board: "ToDoリスト",
    team: "部下の記録",
    member_detail: selectedMember ? `${selectedMember.name} の記録` : "",
    superadmin: "システム管理",
    announcement: "お知らせ",
    ranking: "ランキング",
    feedback: "意見・要望",
    feedbackAdmin: "意見箱",
  };
  const subs = {
    dashboard: isAdmin
      ? "チーム全体の業務集計"
      : "自分の業務集計を確認できます",
    report: "業務内容を入力します（行追加・詳細入力・高さ調整対応）",
    log: "自分の記録を確認できます（行をクリックで詳細・上司コメント表示）",
    mypage: "プロフィール・設定を管理できます",
    reports: "週次・月次レポートを確認・ダウンロードできます",
    board: "マイToDoリストと部署メンバーのToDoリストを確認できます",
    team: "部下を選んで記録・ダッシュボードを確認できます",
    member_detail:
      "ダッシュボードと記録一覧・コメント入力を切り替えて確認できます",
    superadmin: "ユーザー・グループ管理・CSVエクスポート（管理者専用）",
    announcement: "お知らせを確認できます",
    ranking: "今日・今週・今月の活動ランキング",
    feedback: "管理者への意見・要望を送信できます",
    feedbackAdmin: "メンバーからの意見・要望を確認できます",
  };
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        fontFamily: "'Noto Sans JP','Helvetica Neue',-apple-system,sans-serif",
        display: "flex",
        colorScheme: darkMode ? "dark" : "light",
        ...themeVars,
      }}
    >
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 99,
          }}
        />
      )}
      <div
        style={{
          width: 224,
          background: "var(--sidebar-bg)",
          display: "flex",
          flexDirection: "column",
          position: "fixed",
          top: 0,
          left: 0,
          height: "100vh",
          zIndex: 100,
          transform: `translateX(${sidebarOpen || !isMobile ? 0 : -224}px)`,
          transition: "transform 0.3s ease",
        }}
      >
        <div
          style={{
            padding: "22px 20px 18px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div style={{ color: "#fff", fontWeight: 700, fontSize: 17, lineHeight: 1.3 }}>
            Sales TM
          </div>
          <div style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, marginTop: 2 }}>
            営業生産性向上システム
          </div>
          {myGroup && (
            <div
              style={{
                marginTop: 10,
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background: myGroup.color,
                }}
              />
              <span style={{ fontSize: 13, color: "rgba(255,255,255,0.64)" }}>
                {myGroup.name}
              </span>
            </div>
          )}
        </div>
        <nav style={{ flex: 1, padding: "12px 10px", overflowY: "auto" }}>
          {navItems.map((item) => {
            const active =
              page === item.id ||
              (item.id === "team" && page === "member_detail");
            return (
              <div key={item.id}>
                {item.divider && (
                  <div
                    style={{
                      height: 1,
                      background: "rgba(255,255,255,0.08)",
                      margin: "10px 4px",
                    }}
                  />
                )}
                <button
                  onClick={() => {
                    if (item.id === "invite") {
                      setShowInvite(true);
                      setSidebarOpen(false);
                      return;
                    }
                    setPage(item.id);
                    if (item.id !== "team") setSelectedMember(null);
                    setSidebarOpen(false);
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "10px 12px",
                    borderRadius: 6,
                    border: "none",
                    cursor: "pointer",
                    textAlign: "left",
                    marginBottom: 2,
                    background: active
                      ? "color-mix(in srgb, var(--accent, #3B82F6) 24%, transparent)"
                      : "transparent",
                    boxShadow: active ? "inset 3px 0 0 var(--accent, #3B82F6)" : "none",
                    color: active ? "#fff" : "rgba(255,255,255,0.64)",
                    fontSize: 14.5,
                    fontWeight: active ? 700 : 400,
                    transition: "background 0.15s, color 0.15s",
                    fontFamily: "inherit",
                  }}
                >
                  <Icon name={item.icon} size={18} />
                  {item.label}
                </button>
              </div>
            );
          })}
        </nav>
        <div
          style={{
            padding: "14px 16px",
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: "50%",
                flexShrink: 0,
                background: avatarBg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#fff",
                fontSize: 15,
                fontWeight: 700,
              }}
            >
              {currentUser.name[0]}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  color: "#fff",
                  fontSize: 15,
                  fontWeight: 700,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {currentUser.name}
              </div>
              <div style={{ color: "rgba(255,255,255,0.64)", fontSize: 13 }}>
                {roleLabel}
              </div>
            </div>
            <button
              onClick={logout}
              title="ログアウト"
              aria-label="ログアウト"
              style={{
                background: "transparent",
                border: "1px solid rgba(255,255,255,0.16)",
                cursor: "pointer",
                color: "rgba(255,255,255,0.75)",
                width: 32,
                height: 32,
                padding: 0,
                borderRadius: 6,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <Icon name="logout" size={15} />
            </button>
          </div>
          {/* 表示の切り替え：ダークモードとカラーテーマ（設定はこのブラウザに保存される） */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              marginTop: 12,
              paddingTop: 12,
              borderTop: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <button
              onClick={() => {
                const next = !darkMode;
                setDarkMode(next);
                localStorage.setItem("darkMode", String(next));
              }}
              title={darkMode ? "ライトにする" : "ダークにする"}
              aria-label={darkMode ? "ライトにする" : "ダークにする"}
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.16)",
                background: "transparent",
                color: "rgba(255,255,255,0.75)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                padding: 0,
                marginRight: 4,
                flexShrink: 0,
              }}
            >
              <Icon name={darkMode ? "sun" : "moon"} size={16} />
            </button>
            {Object.entries(ACCENT_COLORS).map(([key, c]) => (
              <button
                key={key}
                onClick={() => {
                  setAccentColor(key);
                  localStorage.setItem("accentColor", key);
                }}
                title={ACCENT_LABELS[key]}
                aria-label={`カラーテーマ：${ACCENT_LABELS[key]}`}
                aria-pressed={accentColor === key}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  background: c.primary,
                  border: "2px solid var(--sidebar-bg)",
                  boxShadow: accentColor === key ? "0 0 0 2px #fff" : "none",
                  cursor: "pointer",
                  padding: 0,
                  flexShrink: 0,
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <div
        style={{
          marginLeft: isMobile ? 0 : 224,
          flex: 1,
          padding: isMobile ? "16px 12px" : 24,
          minHeight: "100vh",
          maxWidth: isMobile ? "100vw" : "calc(100vw - 224px)",
          overflowX: "clip",
        }}
      >
        {isMobile && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              marginBottom: 16,
              padding: "10px 0",
            }}
          >
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="メニューを開く"
              style={{
                background: "var(--sidebar-bg)",
                border: "none",
                borderRadius: 8,
                width: 40,
                height: 40,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    style={{
                      width: 18,
                      height: 2,
                      background: "var(--card-bg, #fff)",
                      borderRadius: 2,
                    }}
                  />
                ))}
              </div>
            </button>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
                {titles[page] || ""}
              </div>
              <div style={{ fontSize: 13, color: "var(--text-secondary, #64748b)" }}>
                {subs[page] || ""}
              </div>
            </div>
          </div>
        )}
        {!isMobile && (
          <div style={{ marginBottom: 20 }}>
            <h1
              style={{
                margin: 0,
                fontSize: 24,
                fontWeight: 700,
                lineHeight: 1.3,
                color: "var(--text-primary, #1e293b)",
              }}
            >
              {titles[page] || ""}
            </h1>
            <div style={{ fontSize: 15, color: "var(--text-secondary, #64748b)", marginTop: 4 }}>
              {subs[page] || ""}
            </div>
            {page === "dashboard" && (
              <div style={{ marginTop: 16 }}>
                <DashboardAlerts boards={boards} currentUser={currentUser} onNavigate={setPage} noBottomMargin />
              </div>
            )}
          </div>
        )}        {page === "dashboard" &&
          (() => {
            const DashboardWithFilter = () => {
              const [dashFilter, setDashFilter] = useState("self");
              const filterTabs = [
                { id: "self", label: "自分" },
                {
                  id: "mygroup",
                  label:
                    groups.find(
                      (g) => String(g.id) === String(currentUser.groupId),
                    )?.name || "所属部署",
                },
                ...groups
                  .filter((g) => String(g.id) !== String(currentUser.groupId))
                  .map((g) => ({ id: `group_${g.id}`, label: g.name })),
                { id: "all", label: "全体" },
              ];
              const dashboardLogs = (() => {
                if (dashFilter === "self")
                  return logs.filter((l) => l.userId === currentUser.id);
                if (dashFilter === "all") return logs;
                if (dashFilter === "mygroup") {
                  const ids = new Set(
                    users
                      .filter(
                        (u) =>
                          String(u.groupId) === String(currentUser.groupId),
                      )
                      .map((u) => u.id),
                  );
                  return logs.filter((l) => ids.has(l.userId));
                }
                const gid = dashFilter.replace("group_", "");
                const ids = new Set(
                  users
                    .filter((u) => String(u.groupId) === gid)
                    .map((u) => u.id),
                );
                return logs.filter((l) => ids.has(l.userId));
              })();
              const dashboardSubtitle =
                filterTabs.find((t) => t.id === dashFilter)?.label || "";
              return (
                <div>

                  <div
                    style={{
                      display: "flex",
                      gap: 4,
                      marginBottom: 20,
                      flexWrap: "wrap",
                      background: "var(--card-bg, #fff)",
                      borderRadius: 10,
                      padding: 6,
                      border: "1px solid var(--card-border, #e2e8f0)",
                      width: "fit-content",
                    }}
                  >
                    {filterTabs.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => setDashFilter(t.id)}
                        style={{
                          padding: "7px 16px",
                          borderRadius: 8,
                          border: "none",
                          cursor: "pointer",
                          fontSize: 14,
                          fontWeight: dashFilter === t.id ? 600 : 400,
                          fontFamily: "inherit",
                          background:
                            dashFilter === t.id ? "var(--accent, #3B82F6)" : "transparent",
                          color: dashFilter === t.id ? "#fff" : "var(--text-secondary, #64748b)",
                          transition: "all 0.15s",
                        }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                  <SummaryPanel
                    logs={dashboardLogs}
                    subtitle={dashboardSubtitle}
                    deptData={{
                      logs,
                      users,
                      groups,
                      myGroupId: currentUser.groupId,
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      gap: 16,
                      marginTop: 20,
                      flexWrap: "wrap",
                      alignItems: "flex-start",
                    }}
                  >
                    <WeatherWidget />
                    <QuoteWidget />
                    {currentUser.role === "member" && (
                      <ManagerCommentsWidget
                        logs={logs}
                        currentUser={currentUser}
                        onOpen={() => setPage("log")}
                      />
                    )}
                  </div>
                </div>
              );
            };
            return <DashboardWithFilter />;
          })()}
        {page === "report" && (
          <DailyReportPage
            currentUser={currentUser}
            onSave={saveLogs}
            draft={reportDraft}
            onDraftChange={setReportDraft}
            logs={logs}
          />
        )}
        {page === "log" && (
          <LogListPage
            logs={logs}
            currentUser={currentUser}
            onDelete={deleteLog}
            onSaveManagerComment={saveMgrComment}
            onSaveDayComment={saveDayComment}
            onUpdateMemberComment={updateMemberDayComment}
            onEditLog={editLog}
            onDuplicate={(recs, singleRow) => {
              const today = new Date().toISOString().slice(0, 10);
              const addRows = singleRow
                ? [
                    {
                      ...newRow(),
                      task: singleRow.task,
                      detail: singleRow.detail,
                      start: singleRow.start,
                      end: singleRow.end,
                      cat: singleRow.cat,
                    },
                  ]
                : recs
                    .filter(
                      (r) =>
                        r.user === currentUser.name &&
                        r.task !== "（コメントのみ）",
                    )
                    .map((r) => ({
                      ...newRow(),
                      task: r.task,
                      detail: r.detail,
                      start: r.start,
                      end: r.end,
                      cat: r.cat,
                    }));
              setReportDraft((prev) => {
                const existingRows = prev?.rows ?? [
                  newRow(),
                  newRow(),
                  newRow(),
                ];
                const nonEmpty = existingRows.filter((r) => r.task);
                return {
                  date: today,
                  dayComment: prev?.dayComment ?? "",
                  rows: [...nonEmpty, ...addRows, newRow()],
                };
              });
              setPage("report");
            }}
          />
        )}
        {page === "board" && (
          <BoardPage
            currentUser={currentUser}
            allUsers={users}
            groups={groups}
            boards={boards}
            setBoards={setBoards}
          />
        )}
        {page === "team" && isAdmin && !isSA && (
          <TeamPage
            logs={logs}
            users={users}
            currentUser={currentUser}
            groups={groups}
            onSelectMember={selectMember}
          />
        )}
        {page === "member_detail" && isAdmin && selectedMember && (
          <MemberDetailPage
            member={selectedMember}
            logs={logs}
            currentUser={currentUser}
            onBack={backToTeam}
            onSaveManagerComment={saveMgrComment}
            onSaveDayComment={saveDayComment}
          />
        )}
        {page === "reports" && (
          <ReportPage
            currentUser={currentUser}
            allUsers={users}
            groups={groups}
            isAdmin={isAdmin}
            isSA={isSA}
          />
        )}
        {page === "mypage" && (
          <MyPage
            currentUser={currentUser}
            allUsers={users}
            groups={groups}
            isSA={isSA}
            onUpdateUser={(updated) => setCurrentUser(updated)}
          />
        )}
        {page === "superadmin" && isSA && (
          <SuperAdminPage
            users={users}
            setUsers={setUsers}
            groups={groups}
            setGroups={setGroups}
            logs={logs}
            onRefreshUsers={refreshUsers}
          />
        )}
        {page === "announcement" && (
          <AnnouncementPage
            currentUser={currentUser}
            groups={groups}
            isSA={isSA}
          />
        )}
        {page === "ranking" && (
          <RankingPage logs={logs} users={users} currentUser={currentUser} />
        )}
        {page === "feedback" && !isSA && (
          <FeedbackPage currentUser={currentUser} />
        )}
        {page === "feedbackAdmin" && isSA && <FeedbackAdminPage />}
        {showInvite && (
          <InviteModal
            onClose={() => setShowInvite(false)}
            currentUserRole={currentUser.role}
          />
        )}
      </div>
    </div>
  );
}
