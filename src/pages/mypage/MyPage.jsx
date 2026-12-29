import { useEffect, useState } from "react";
import { Icon } from "../../shared/Icon";
import { BB, BP, C, I } from "../../shared/styles";
import { supabase } from "../../supabase";
import { AIReferenceManager } from "./AIReferenceManager";

function MyPage({
  currentUser,
  allUsers,
  groups,
  isSA,
  onUpdateUser,
}) {
  const isAdmin = currentUser.role === "admin" || isSA;
  const [myPageTab, setMyPageTab] = useState("profile");
  const [name, setName] = useState(currentUser.name);
  const [newPassword, setNewPassword] = useState("");
  const [managerId, setManagerId] = useState(currentUser.manager_id || "");
  const [groupId, setGroupId] = useState(currentUser.group_id || "");
  const [role, setRole] = useState(currentUser.role || "member");
  const [ok, setOk] = useState("");
  const [err, setErr] = useState("");
  const [weeklySchedule, setWeeklySchedule] = useState({ mode: "scheduled", day_of_week: 1, time_of_day: "06:00" });
  const [monthlySchedule, setMonthlySchedule] = useState({ mode: "scheduled", day_of_month: 1, time_of_day: "06:00" });
  const [scheduleOk, setScheduleOk] = useState("");
  const [challengeSheetInfo, setChallengeSheetInfo] = useState({
    filename: currentUser.challenge_sheet_filename || "",
    updatedAt: currentUser.challenge_sheet_updated_at || "",
  });
  const [uploadingChallengeSheet, setUploadingChallengeSheet] = useState(false);
  const [challengeSheetMsg, setChallengeSheetMsg] = useState("");
  const [actionPlanInfo, setActionPlanInfo] = useState({ filename: "", updatedAt: "" });
  const [uploadingActionPlan, setUploadingActionPlan] = useState(false);
  const [actionPlanMsg, setActionPlanMsg] = useState("");

  useEffect(() => {
    if (!isAdmin && !isSA) return;
    const g = groups.find((g) => String(g.id) === String(groupId));
    if (g) {
      setActionPlanInfo({
        filename: g.action_plan_filename || "",
        updatedAt: g.action_plan_updated_at || "",
      });
    }
  }, [groupId, groups]);

  useEffect(() => {
    const fetchLatest = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", currentUser.id)
        .single();
      if (data) {
        setManagerId(data.manager_id || "");
        setGroupId(data.group_id || "");
        setName(data.name || "");
        setRole(data.role || "member");
      }
    };
    fetchLatest();
  }, [currentUser.id]);

  useEffect(() => {
    const fetchSchedules = async () => {
      const { data } = await supabase
        .from("report_schedules")
        .select("*")
        .eq("user_id", currentUser.id);
      if (data) {
        const weekly = data.find((s) => s.report_type === "weekly");
        const monthly = data.find((s) => s.report_type === "monthly");
        if (weekly) {
          setWeeklySchedule({
            mode: weekly.mode,
            day_of_week: weekly.day_of_week ?? 1,
            time_of_day: (weekly.time_of_day || "06:00:00").slice(0, 5),
          });
        }
        if (monthly) {
          setMonthlySchedule({
            mode: monthly.mode,
            day_of_month: monthly.day_of_month ?? 1,
            time_of_day: (monthly.time_of_day || "06:00:00").slice(0, 5),
          });
        }
      }
    };
    fetchSchedules();
  }, [currentUser.id]);

  const managers = allUsers.filter(
    (u) => u.role === "admin" && u.id !== currentUser.id,
  );

  const handleSave = async () => {
    setOk("");
    setErr("");
    try {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          name,
          group_id: groupId ? parseInt(groupId) : null,
          // 部下は自分のロールを変更できない（送信内容にも含めない）
          ...(!isSA && currentUser.role !== "member"
            ? { role: role === "superadmin" ? currentUser.role : role }
            : {}),
          manager_id: role === "member" ? managerId || null : null,
        })
        .eq("id", currentUser.id);
      if (profileError) throw profileError;

      if (newPassword) {
        const { error: passError } = await supabase.auth.updateUser({
          password: newPassword,
        });
        if (passError) throw passError;
      }

      onUpdateUser({
        ...currentUser,
        name,
        role,
        group_id: groupId ? parseInt(groupId) : null,
        groupId: groupId ? parseInt(groupId) : null,
        manager_id: role === "member" ? managerId || null : null,
      });
      setOk("保存しました！");
      setNewPassword("");
      setTimeout(() => setOk(""), 3000);
    } catch (e) {
      setErr("保存に失敗しました: " + e.message);
    }
  };

  const handleUploadActionPlan = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !groupId) return;
    setUploadingActionPlan(true);
    setActionPlanMsg("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const formData = new FormData();
      formData.append("file", file);
      formData.append("doc_type", "action_plan");
      formData.append("target_user_id", groupId);
      formData.append("uploaded_by", currentUser.id);
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/parse-excel`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session?.access_token}` },
          body: formData,
        },
      );
      const result = await res.json();
      if (result.success) {
        setActionPlanInfo({ filename: result.filename, updatedAt: new Date().toISOString() });
        setActionPlanMsg("アップロードしました！");
      } else {
        setActionPlanMsg("失敗しました: " + (result.error || "不明なエラー"));
      }
    } catch (err) {
      setActionPlanMsg("失敗しました: " + err.message);
    } finally {
      setUploadingActionPlan(false);
      setTimeout(() => setActionPlanMsg(""), 4000);
      e.target.value = "";
    }
  };

  const handleUploadChallengeSheet = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingChallengeSheet(true);
    setChallengeSheetMsg("");
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const formData = new FormData();
      formData.append("file", file);
      formData.append("doc_type", "challenge_sheet");
      formData.append("target_user_id", currentUser.id);
      formData.append("uploaded_by", currentUser.id);
      const res = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/parse-excel`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session?.access_token}` },
          body: formData,
        },
      );
      const result = await res.json();
      if (result.success) {
        setChallengeSheetInfo({ filename: result.filename, updatedAt: new Date().toISOString() });
        setChallengeSheetMsg("アップロードしました！");
      } else {
        setChallengeSheetMsg("失敗しました: " + (result.error || "不明なエラー"));
      }
    } catch (err) {
      setChallengeSheetMsg("失敗しました: " + err.message);
    } finally {
      setUploadingChallengeSheet(false);
      setTimeout(() => setChallengeSheetMsg(""), 4000);
      e.target.value = "";
    }
  };

  const handleSaveSchedule = async (type) => {
    const sched = type === "weekly" ? weeklySchedule : monthlySchedule;
    const payload = {
      user_id: currentUser.id,
      report_type: type,
      mode: sched.mode,
      time_of_day: sched.time_of_day,
      day_of_week: type === "weekly" ? sched.day_of_week : null,
      day_of_month: type === "monthly" ? sched.day_of_month : null,
      updated_by: currentUser.id,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabase
      .from("report_schedules")
      .upsert(payload, { onConflict: "user_id,report_type" });
    if (!error) {
      setScheduleOk(`${type === "weekly" ? "週次" : "月次"}レポートの設定を保存しました！`);
      setTimeout(() => setScheduleOk(""), 3000);
    } else {
      alert("設定の保存に失敗しました: " + error.message);
    }
  };

  return (
    <div style={{ maxWidth: 760, display: "flex", flexDirection: "column", gap: 18 }}>
      <div
        role="tablist"
        style={{
          display: "flex",
          gap: 4,
          flexWrap: "wrap",
          borderBottom: "1px solid var(--card-border, #e2e8f0)",
        }}
      >
        {[
          ["profile", "プロフィール", "person"],
          ["report", "レポート設定", "chart"],
        ].map(([id, label, icon]) => (
          <button
            key={id}
            onClick={() => setMyPageTab(id)}
            aria-selected={myPageTab === id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 16px",
              border: "none",
              borderBottom: `2px solid ${myPageTab === id ? "var(--accent, #3B82F6)" : "transparent"}`,
              marginBottom: -1,
              cursor: "pointer",
              fontSize: 15,
              fontFamily: "inherit",
              background: "transparent",
              color: myPageTab === id ? "var(--accent-ink, #1D4ED8)" : "var(--text-secondary, #64748b)",
              fontWeight: myPageTab === id ? 700 : 400,
            }}
          >
            <Icon name={icon} size={15} />
            {label}
          </button>
        ))}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>

      {myPageTab === "profile" && (
        <div style={{ ...C, marginBottom: 16 }}>
          <h3 style={{ margin: "0 0 20px", fontSize: 15, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
            プロフィール設定
          </h3>
          {ok && (
            <div style={{ background: "#DCFCE7", border: "1px solid #BBF7D0", borderRadius: 8, padding: "10px 14px", marginBottom: 14, color: "#15803D", fontSize: 14, display: "flex", alignItems: "center", gap: 6 }}>
              <Icon name="check" size={14} />
              {ok}
            </div>
          )}
          {err && (
            <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "10px 14px", marginBottom: 14, color: "#991B1B", fontSize: 14 }}>
              {err}
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 5 }}>氏名</label>
            <input value={name} onChange={(e) => setName(e.target.value)} style={I} />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 5 }}>メールアドレス</label>
            <div style={{ ...I, background: "var(--surface-3, #f1f5f9)", color: "var(--text-muted, #94a3b8)" }}>{currentUser.email}</div>
          </div>

          {!isSA && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 5 }}>ロール</label>
              {currentUser.role === "member" ? (
                // 部下は表示のみ（変更は管理者の画面から）
                <div style={{ ...I, background: "var(--surface-3, #f1f5f9)", color: "var(--text-secondary, #64748b)" }}>
                  部下（member）
                </div>
              ) : (
                <select value={role} onChange={(e) => setRole(e.target.value)} style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--card-border, #e2e8f0)", fontSize: 15, background: "var(--card-bg, #fff)", color: "var(--text-primary, #1e293b)" }}>
                  <option value="member">部下（member）</option>
                  <option value="admin">上司（admin）</option>
                </select>
              )}
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 5 }}>所属グループ</label>
            <select value={groupId} onChange={(e) => setGroupId(e.target.value)} style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--card-border, #e2e8f0)", fontSize: 15, background: "var(--card-bg, #fff)", color: "var(--text-primary, #1e293b)" }}>
              <option value="">未所属</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
          </div>

          {role === "member" && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 5 }}>上司</label>
              <select value={managerId} onChange={(e) => setManagerId(e.target.value)} style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: "1px solid var(--card-border, #e2e8f0)", fontSize: 15, background: "var(--card-bg, #fff)", color: "var(--text-primary, #1e293b)" }}>
                <option value="">未設定</option>
                {managers.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 5 }}>
              パスワード変更 <span style={{ fontWeight: 400, fontSize: 12 }}>（変更しない場合は空欄）</span>
            </label>
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="新しいパスワード" style={I} />
          </div>

          {isSA && (
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 13, color: "var(--text-secondary, #64748b)", display: "block", marginBottom: 5 }}>ロール</label>
              <select value={role} onChange={(e) => setRole(e.target.value)} style={I}>
                <option value="member">部下</option>
                <option value="admin">上司</option>
                <option value="superadmin">管理者</option>
              </select>
            </div>
          )}

          <button onClick={handleSave} style={BP}>
            <Icon name="save" size={14} />
            保存
          </button>
        </div>
      )}

      {myPageTab === "report" && (
        <div>
          <div style={{ ...C, marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 4px", fontSize: 15, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
              チャレンジシート
            </h3>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
              アップロードすると、上司がONに設定した場合にレポート生成の参考情報として活用されます
            </p>
            {challengeSheetMsg && (
              <div style={{ background: challengeSheetMsg.includes("失敗") ? "#FEF2F2" : "#DCFCE7", border: `1px solid ${challengeSheetMsg.includes("失敗") ? "#FECACA" : "#BBF7D0"}`, borderRadius: 8, padding: "8px 14px", marginBottom: 12, color: challengeSheetMsg.includes("失敗") ? "#991B1B" : "#15803D", fontSize: 14 }}>
                {challengeSheetMsg}
              </div>
            )}
            {challengeSheetInfo.filename ? (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", border: "1px dashed var(--line-strong, #cbd5e1)", borderRadius: 8 }}>
                <Icon name="list" size={18} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary, #1e293b)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {challengeSheetInfo.filename}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--text-muted, #94a3b8)" }}>
                    {challengeSheetInfo.updatedAt ? `${new Date(challengeSheetInfo.updatedAt).toLocaleString("ja-JP")} 更新` : ""}
                  </div>
                </div>
                <label style={{ ...BB, padding: "5px 12px", fontSize: 13, cursor: "pointer" }}>
                  {uploadingChallengeSheet ? "アップロード中..." : "差し替え"}
                  <input type="file" accept=".xlsx,.xls" onChange={handleUploadChallengeSheet} disabled={uploadingChallengeSheet} style={{ display: "none" }} />
                </label>
              </div>
            ) : (
              <label style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "20px 14px", border: "1px dashed var(--line-strong, #cbd5e1)", borderRadius: 8, color: "var(--text-muted, #94a3b8)", cursor: "pointer", fontSize: 14 }}>
                <Icon name="plus" size={16} />
                {uploadingChallengeSheet ? "アップロード中..." : "クリックしてExcelファイルを選択"}
                <input type="file" accept=".xlsx,.xls" onChange={handleUploadChallengeSheet} disabled={uploadingChallengeSheet} style={{ display: "none" }} />
              </label>
            )}
          </div>

          <div style={{ ...C, marginBottom: 16 }}>
            <h3 style={{ margin: "0 0 16px", fontSize: 15, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
              レポート自動生成設定
            </h3>
            {scheduleOk && (
              <div style={{ background: "#DCFCE7", border: "1px solid #BBF7D0", borderRadius: 8, padding: "10px 14px", marginBottom: 14, color: "#15803D", fontSize: 14 }}>
                {scheduleOk}
              </div>
            )}

            <div style={{ marginBottom: 20, paddingBottom: 20, borderBottom: "1px solid var(--line-soft, #f1f5f9)" }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary, #1e293b)", marginBottom: 10 }}>週次レポート</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                {[
                  ["scheduled", "自動生成"],
                  ["manual", "手動のみ"],
                ].map(([m, label]) => (
                  <button
                    key={m}
                    onClick={() => setWeeklySchedule((p) => ({ ...p, mode: m }))}
                    style={{
                      padding: "7px 16px", borderRadius: 8, border: "1px solid",
                      borderColor: weeklySchedule.mode === m ? "var(--accent, #3B82F6)" : "var(--card-border, #e2e8f0)",
                      background: weeklySchedule.mode === m ? "var(--accent-light, #EFF6FF)" : "var(--card-bg, #fff)",
                      color: weeklySchedule.mode === m ? "var(--accent-ink, #1D4ED8)" : "var(--text-secondary, #64748b)",
                      fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {weeklySchedule.mode === "scheduled" && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <select
                    value={weeklySchedule.day_of_week}
                    onChange={(e) => setWeeklySchedule((p) => ({ ...p, day_of_week: parseInt(e.target.value) }))}
                    style={{ ...I, width: "auto" }}
                  >
                    {["日", "月", "火", "水", "木", "金", "土"].map((d, i) => (
                      <option key={i} value={i}>{d}曜日</option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={weeklySchedule.time_of_day}
                    onChange={(e) => setWeeklySchedule((p) => ({ ...p, time_of_day: e.target.value }))}
                    style={{ ...I, width: "auto" }}
                  />
                </div>
              )}
              <button onClick={() => handleSaveSchedule("weekly")} style={{ ...BP, marginTop: 12, fontSize: 13, padding: "6px 14px" }}>
                週次設定を保存
              </button>
            </div>

            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary, #1e293b)", marginBottom: 10 }}>月次レポート</div>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                {[
                  ["scheduled", "自動生成"],
                  ["manual", "手動のみ"],
                ].map(([m, label]) => (
                  <button
                    key={m}
                    onClick={() => setMonthlySchedule((p) => ({ ...p, mode: m }))}
                    style={{
                      padding: "7px 16px", borderRadius: 8, border: "1px solid",
                      borderColor: monthlySchedule.mode === m ? "var(--accent, #3B82F6)" : "var(--card-border, #e2e8f0)",
                      background: monthlySchedule.mode === m ? "var(--accent-light, #EFF6FF)" : "var(--card-bg, #fff)",
                      color: monthlySchedule.mode === m ? "var(--accent-ink, #1D4ED8)" : "var(--text-secondary, #64748b)",
                      fontSize: 14, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {monthlySchedule.mode === "scheduled" && (
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <select
                    value={monthlySchedule.day_of_month}
                    onChange={(e) => setMonthlySchedule((p) => ({ ...p, day_of_month: parseInt(e.target.value) }))}
                    style={{ ...I, width: "auto" }}
                  >
                    {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>{d}日</option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={monthlySchedule.time_of_day}
                    onChange={(e) => setMonthlySchedule((p) => ({ ...p, time_of_day: e.target.value }))}
                    style={{ ...I, width: "auto" }}
                  />
                </div>
              )}
              <button onClick={() => handleSaveSchedule("monthly")} style={{ ...BP, marginTop: 12, fontSize: 13, padding: "6px 14px" }}>
                月次設定を保存
              </button>
            </div>
          </div>

          {isAdmin && (
            <AIReferenceManager
              currentUser={currentUser}
              groups={groups}
              teamMembers={allUsers.filter(
                (u) => String(u.groupId) === String(groupId) && u.id !== currentUser.id && u.role !== "superadmin",
              )}
            />
          )}
        </div>
      )}

      </div>
    </div>
  );
}

export { MyPage };
