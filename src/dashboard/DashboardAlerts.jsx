import { useEffect, useState } from "react";
import { Icon } from "../shared/Icon";
import { addDays } from "../shared/utils";
import { supabase } from "../supabase";
import { TaskCarousel } from "./TaskCarousel";

function DashboardAlerts({ boards, currentUser, onNavigate, noBottomMargin }) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnread = async () => {
      const { data: ann } = await supabase.from("announcements").select("id");
      const { data: reads } = await supabase
        .from("announcement_reads")
        .select("announcement_id")
        .eq("user_id", currentUser.id);
      if (ann) {
        const readIds = new Set((reads || []).map((r) => r.announcement_id));
        setUnreadCount(ann.filter((a) => !readIds.has(a.id)).length);
      }
    };
    fetchUnread();
  }, [currentUser.id]);

  const today = new Date().toISOString().split("T")[0];
  const myBoard = boards[currentUser.id] || { cards: [] };
  const urgentCards = myBoard.cards.filter((c) => {
    if (c.col === "done" || !c.due) return false;
    return c.due <= addDays(3);
  }).sort((a, b) => a.due.localeCompare(b.due));

  const hasTasks = urgentCards.length > 0;
  const hasAnnouncements = unreadCount > 0;

  if (!hasTasks && !hasAnnouncements) return null;

  const taskBlock = (
    <div
      onClick={() => onNavigate?.("board")}
      style={{
        background: "var(--note-bg, #FFFBEB)", border: "1px solid var(--note-line, #FDE68A)", borderRadius: 10,
        padding: "12px 16px", cursor: "pointer", flex: hasTasks && hasAnnouncements ? 1 : "0 1 360px",
        minWidth: 260,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "var(--note-ink, #92400E)" }}>期日が近いタスク</span>
        <span style={{ fontSize: 12, background: "#F59E0B", color: "#fff", padding: "1px 8px", borderRadius: 8, fontWeight: 700 }}>
          {urgentCards.length}件
        </span>
      </div>
      <TaskCarousel items={urgentCards} today={today} />
    </div>
  );

  const annBlock = (
    <div
      onClick={() => onNavigate?.("announcement")}
      style={{
        background: "var(--accent-light, #EFF6FF)", border: "1px solid var(--accent-border, #BFDBFE)", borderRadius: 10,
        padding: "12px 16px", display: "flex", alignItems: "center", gap: 8,
        cursor: "pointer", flex: hasTasks && hasAnnouncements ? 1 : "0 1 360px",
        minWidth: 260,
      }}
    >
      <span style={{ display: "inline-flex", color: "var(--accent-ink, #1D4ED8)" }}><Icon name="megaphone" size={17} /></span>
      <span style={{ fontSize: 14, color: "var(--accent-ink, #1D4ED8)", fontWeight: 600 }}>
        未読のお知らせが {unreadCount}件 あります
      </span>
    </div>
  );

  return (
    <div style={{ display: "flex", gap: 12, marginBottom: noBottomMargin ? 0 : 20, flexWrap: "wrap" }}>
      {hasTasks && taskBlock}
      {hasAnnouncements && annBlock}
    </div>
  );
}

export { DashboardAlerts };
