import { useMemo, useState } from "react";
import { DateGroup } from "./DateGroup";
import { DayCard } from "./DayCard";
import { MonthHeader } from "./MonthHeader";

function CardLogView({
  grouped,
  currentUser,
  onDelete,
  onSaveManagerComment,
  onSaveDayComment,
  onUpdateMemberComment,
  onEditLog,
  onDuplicate,
  onTagClick,
}) {
  const [selectedDate, setSelectedDate] = useState(null);

  // 月別グルーピング
  const monthGroups = useMemo(() => {
    const mg = {};
    Object.entries(grouped).forEach(([date, recs]) => {
      const month = date.slice(0, 7); // YYYY-MM
      if (!mg[month]) mg[month] = [];
      mg[month].push([date, recs]);
    });
    // 日付降順
    Object.values(mg).forEach((arr) =>
      arr.sort((a, b) => b[0].localeCompare(a[0])),
    );
    return Object.entries(mg).sort((a, b) => b[0].localeCompare(a[0]));
  }, [grouped]);

  const selectedRecs = selectedDate ? grouped[selectedDate] : null;

  const handleSelect = (date) => {
    setSelectedDate((prev) => (prev === date ? null : date));
  };

  const currentMonth = new Date().toISOString().slice(0, 7);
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
    <div
      style={{
        display: "flex",
        gap: 16,
        alignItems: "flex-start",
        width: "100%",
        maxWidth: "100%",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          transition: "width 0.35s cubic-bezier(0.4,0,0.2,1)",
          width: selectedDate ? 280 : "100%",
          minWidth: selectedDate ? 280 : "auto",
          flexShrink: 0,
        }}
      >
        {monthGroups.map(([month, dates]) => {
          const isExpanded = expandedMonths.has(month);
          const [y, m] = month.split("-");
          return (
            <div key={month} style={{ marginBottom: 16 }}>
              <MonthHeader
                y={y}
                m={m}
                recs={dates.flatMap(([, recs]) => recs)}
                isExpanded={isExpanded}
                onClick={() => toggleMonth(month)}
                compact={!!selectedDate}
              />
              {isExpanded && (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: selectedDate
                      ? "1fr"
                      : "repeat(auto-fill, minmax(200px, 1fr))",
                    gap: 10,
                  }}
                >
                {dates.map(([date, recs]) => (
                  <DayCard
                    key={date}
                    date={date}
                    recs={recs}
                    selected={selectedDate === date}
                    compact={!!selectedDate}
                    onClick={() => handleSelect(date)}
                  />
                ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div
        style={{
          flex: 1,
          minWidth: 0,
          maxWidth: "100%",
          opacity: selectedDate ? 1 : 0,
          transform: selectedDate ? "translateX(0)" : "translateX(20px)",
          transition: "opacity 0.3s 0.1s, transform 0.3s 0.1s",
          pointerEvents: selectedDate ? "auto" : "none",
          display: selectedDate ? "block" : "none",
        }}
      >
        {selectedRecs && (
          <DateGroup
            date={selectedDate}
            recs={selectedRecs}
            currentUser={currentUser}
            onDelete={onDelete}
            onSaveManagerComment={onSaveManagerComment}
            onSaveDayComment={onSaveDayComment}
            onUpdateMemberComment={onUpdateMemberComment}
            onEditLog={onEditLog}
            onDuplicate={onDuplicate}
            onTagClick={onTagClick}
          />
        )}
      </div>
    </div>
  );
}

export { CardLogView };
