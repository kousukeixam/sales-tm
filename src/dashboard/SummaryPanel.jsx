import { useMemo, useState } from "react";
import { CATEGORIES } from "../shared/constants";
import { C } from "../shared/styles";
import { BarChart, MonthBar, PieChart } from "./charts";
import { DeptShare } from "./DeptShare";

function SummaryPanel({ logs, subtitle, deptData }) {
  const today = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const firstDay = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-01`;
  const lastDay = (() => {
    const last = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return `${last.getFullYear()}-${pad(last.getMonth() + 1)}-${pad(last.getDate())}`;
  })();
  const [df, setDf] = useState(firstDay);
  const [dt, setDt] = useState(lastDay);
  // ワンタッチで選べる期間（今週は月曜はじまり）
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const quickRanges = (() => {
    const mon = new Date(today);
    mon.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const sun = new Date(mon);
    sun.setDate(mon.getDate() + 6);
    const lmFirst = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lmLast = new Date(today.getFullYear(), today.getMonth(), 0);
    return [
      ["今週", ymd(mon), ymd(sun)],
      ["今月", firstDay, lastDay],
      ["先月", ymd(lmFirst), ymd(lmLast)],
      ["今年", `${today.getFullYear()}-01-01`, `${today.getFullYear()}-12-31`],
    ];
  })();
  const { cs, md, totM, totC } = useMemo(() => {
    const f = logs.filter((l) => l.date >= df && l.date <= dt);
    const cs = {};
    Object.keys(CATEGORIES).forEach((k) => (cs[k] = { minutes: 0, count: 0 }));
    f.forEach((l) => {
      if (!cs[l.cat]) return;
      cs[l.cat].minutes += l.minutes;
      cs[l.cat].count += 1;
    });
    const md = Array.from({ length: 12 }, () => {
      const o = { total: 0 };
      Object.keys(CATEGORIES).forEach((k) => (o[k] = 0));
      return o;
    });
    f.forEach((l) => {
      if (!CATEGORIES[l.cat]) return;
      const mi = parseInt(l.date.split("-")[1]) - 1;
      md[mi][l.cat] += l.minutes;
      md[mi].total += l.minutes;
    });
    return {
      cs,
      md,
      totM: Object.values(cs).reduce((s, c) => s + c.minutes, 0),
      totC: Object.values(cs).reduce((s, c) => s + c.count, 0),
    };
  }, [logs, df, dt]);
  const pd = Object.entries(CATEGORIES).map(([k, v]) => ({
    label: `${k}: ${v.label}`,
    value: cs[k].minutes,
    color: v.color,
  }));
  const bd = Object.entries(CATEGORIES).map(([k, v]) => ({
    label: k,
    value: cs[k].minutes,
    color: v.color,
  }));
  return (
    <div>
      <div
        style={{
          ...C,
          marginBottom: 20,
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        {subtitle && (
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "var(--text-primary, #1e293b)",
              marginRight: 4,
            }}
          >
            {subtitle}
          </span>
        )}
        <span style={{ fontSize: 14, color: "var(--text-secondary, #64748b)" }}>集計期間</span>
        <div
          style={{
            display: "inline-flex",
            gap: 2,
            padding: 3,
            border: "1px solid var(--card-border, #e2e8f0)",
            borderRadius: 8,
          }}
        >
          {quickRanges.map(([label, from, to]) => {
            const on = df === from && dt === to;
            return (
              <button
                key={label}
                onClick={() => {
                  setDf(from);
                  setDt(to);
                }}
                style={{
                  border: "none",
                  borderRadius: 6,
                  padding: "5px 12px",
                  fontSize: 14,
                  cursor: "pointer",
                  fontFamily: "inherit",
                  fontWeight: on ? 700 : 400,
                  background: on ? "var(--accent, #3B82F6)" : "transparent",
                  color: on ? "#fff" : "var(--text-secondary, #64748b)",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
        <input
          type="date"
          value={df}
          onChange={(e) => setDf(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid var(--card-border, #e2e8f0)",
            fontSize: 14,
            outline: "none",
          }}
        />
        <span style={{ color: "var(--text-muted, #94a3b8)" }}>〜</span>
        <input
          type="date"
          value={dt}
          onChange={(e) => setDt(e.target.value)}
          style={{
            padding: "8px 12px",
            borderRadius: 8,
            border: "1px solid var(--card-border, #e2e8f0)",
            fontSize: 14,
            outline: "none",
          }}
        />
        <div style={{ marginLeft: "auto", fontSize: 14 }}>
          <b style={{ color: "var(--text-primary, #1e293b)" }}>{totC}件</b>
          <span style={{ color: "var(--text-muted, #94a3b8)", margin: "0 6px" }}>/</span>
          <b style={{ color: "var(--text-primary, #1e293b)" }}>
            {Math.round((totM / 60) * 10) / 10}h
          </b>
        </div>
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 12,
          marginBottom: 20,
        }}
      >
        {Object.entries(CATEGORIES).map(([k, v]) => (
          <div
            key={k}
            style={{
              background: "var(--card-bg, #fff)",
              borderRadius: 10,
              padding: 16,
              border: "1px solid var(--card-border, #e2e8f0)",
              boxShadow: "0 1px 2px rgba(19,32,58,0.06)",
              borderTop: `3px solid ${v.color}`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 13.5,
                  fontWeight: 700,
                  color: "var(--text-primary, #1e293b)",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 20,
                    height: 20,
                    borderRadius: 4,
                    background: v.color,
                    color: "#fff",
                    fontSize: 12,
                  }}
                >
                  {k}
                </span>
                {v.label}
              </span>
              <span style={{ fontSize: 12.5, color: "var(--text-muted, #94a3b8)" }}>
                {cs[k].count}件
              </span>
            </div>
            <div
              style={{
                fontSize: 26,
                fontWeight: 700,
                lineHeight: 1.2,
                color: "var(--text-primary, #1e293b)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {Math.round((cs[k].minutes / 60) * 10) / 10}
              <span style={{ fontSize: 13, fontWeight: 400, color: "var(--text-secondary, #64748b)", marginLeft: 2 }}>
                時間
              </span>
            </div>
            {totM > 0 && (
              <div
                style={{
                  marginTop: 10,
                  height: 6,
                  background: "var(--surface-3, #f1f5f9)",
                  borderRadius: 2,
                }}
              >
                <div
                  style={{
                    height: "100%",
                    borderRadius: 2,
                    background: v.color,
                    width: `${(cs[k].minutes / totM) * 100}%`,
                    transition: "width 0.6s",
                  }}
                />
              </div>
            )}
            {totM > 0 && (
              <div style={{ fontSize: 12.5, color: "var(--text-secondary, #64748b)", marginTop: 4 }}>
                全体の {Math.round((cs[k].minutes / totM) * 100)}%
              </div>
            )}
          </div>
        ))}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <div style={C}>
          <h3
            style={{
              margin: "0 0 16px",
              fontSize: 15,
              fontWeight: 600,
              color: "var(--text-primary, #1e293b)",
            }}
          >
            区分別 時間構成比
          </h3>
          <PieChart data={pd} />
        </div>
        <div style={C}>
          <h3
            style={{
              margin: "0 0 16px",
              fontSize: 15,
              fontWeight: 600,
              color: "var(--text-primary, #1e293b)",
            }}
          >
            区分別 合計時間
          </h3>
          <BarChart data={bd} />
        </div>
      </div>
      <div style={C}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: 15,
              fontWeight: 600,
              color: "var(--text-primary, #1e293b)",
            }}
          >
            月別 業務区分別 合計時間
          </h3>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {Object.entries(CATEGORIES).map(([k, v]) => (
              <div
                key={k}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 12,
                }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: v.color,
                  }}
                />
                <span style={{ color: "var(--text-secondary, #64748b)" }}>
                  {k}: {v.label}
                </span>
              </div>
            ))}
          </div>
        </div>
        <MonthBar monthlyData={md} />
      </div>
      {deptData && <DeptShare {...deptData} df={df} dt={dt} />}
    </div>
  );
}

export { SummaryPanel };
