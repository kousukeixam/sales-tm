import { useEffect, useState } from "react";
import { DashboardAlerts } from "./dashboard/DashboardAlerts";
import { ManagerCommentsWidget } from "./dashboard/ManagerCommentsWidget";
import { QuoteWidget } from "./dashboard/QuoteWidget";
import { SummaryPanel } from "./dashboard/SummaryPanel";
import { WeatherWidget } from "./dashboard/WeatherWidget";
import { InviteModal } from "./pages/admin/InviteModal";
import { SuperAdminPage } from "./pages/admin/SuperAdminPage";
import { AnnouncementPage } from "./pages/AnnouncementPage";
import { BoardPage } from "./pages/board/BoardPage";
import { DailyReportPage } from "./pages/DailyReportPage";
import { FeedbackAdminPage } from "./pages/feedback/FeedbackAdminPage";
import { FeedbackPage } from "./pages/feedback/FeedbackPage";
import { LogListPage } from "./pages/log/LogListPage";
import { LoginPage } from "./pages/LoginPage";
import { MemberDetailPage } from "./pages/MemberDetailPage";
import { MyPage } from "./pages/mypage/MyPage";
import { RankingPage } from "./pages/RankingPage";
import { ReportPage } from "./pages/ReportPage";
import { TeamPage } from "./pages/TeamPage";
import { Icon } from "./shared/Icon";
import { newRow, withRetry, withTimeout } from "./shared/utils";
import { supabase } from "./supabase";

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
