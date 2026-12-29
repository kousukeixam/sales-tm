import { useState } from "react";
import { withTimeout } from "../shared/utils";
import { supabase } from "../supabase";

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

export { LoginPage };
