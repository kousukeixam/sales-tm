import { useState } from "react";
import { SummaryPanel } from "../dashboard/SummaryPanel";
import { Icon } from "../shared/Icon";
import { C } from "../shared/styles";
import { LogListPage } from "./log/LogListPage";

function MemberDetailPage({
  member,
  logs,
  currentUser,
  onBack,
  onSaveManagerComment,
  onSaveDayComment,
}) {
  const memberLogs = logs.filter((l) => l.user === member.name);
  const [tab, setTab] = useState("dashboard");
  return (
    <div>
      <div
        style={{
          ...C,
          marginBottom: 20,
          display: "flex",
          alignItems: "center",
          gap: 16,
        }}
      >
        <button
          onClick={onBack}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 14px",
            background: "var(--surface-2, #f8fafc)",
            border: "1px solid var(--card-border, #e2e8f0)",
            borderRadius: 8,
            fontSize: 14,
            color: "var(--text-secondary, #64748b)",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "var(--accent-light, #EFF6FF)";
            e.currentTarget.style.color = "var(--accent, #3B82F6)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "var(--surface-2, #f8fafc)";
            e.currentTarget.style.color = "var(--text-secondary, #64748b)";
          }}
        >
          <Icon name="back" size={16} />
          メンバー一覧に戻る
        </button>
        <div style={{ width: 1, height: 32, background: "var(--card-border, #e2e8f0)" }} />
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: 8,
            background: "var(--accent, #3B82F6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#fff",
            fontSize: 16,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {member.name[0]}
        </div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text-primary, #1e293b)" }}>
            {member.name} の記録
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)" }}>
            総 {memberLogs.length}件
          </div>
        </div>
      </div>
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
          ["dashboard", "ダッシュボード"],
          ["log", "記録一覧・コメント入力"],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding: "8px 18px",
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
      {tab === "dashboard" && (
        <SummaryPanel logs={memberLogs} subtitle={member.name} />
      )}
      {tab === "log" && (
        <LogListPage
          logs={logs}
          currentUser={currentUser}
          onDelete={() => {}}
          onSaveManagerComment={onSaveManagerComment}
          onSaveDayComment={onSaveDayComment}
          onEditLog={() => {}}
          filterUser={member.name}
        />
      )}
    </div>
  );
}

export { MemberDetailPage };
