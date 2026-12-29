
const C = {
  background: "var(--card-bg, #fff)",
  borderRadius: 10,
  border: "1px solid var(--card-border, #e2e8f0)",
  boxShadow: "0 1px 2px rgba(19,32,58,0.06)",
  padding: "18px 22px",
};
const I = {
  padding: "9px 12px",
  borderRadius: 8,
  border: "1px solid var(--input-border, #e2e8f0)",
  fontSize: 14,
  color: "var(--text-primary, #1e293b)",
  outline: "none",
  background: "var(--input-bg, #fafafa)",
  fontFamily: "inherit",
  width: "100%",
  boxSizing: "border-box",
};
const BB = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  padding: "9px 18px",
  borderRadius: 8,
  border: "1px solid var(--card-border, #e2e8f0)",
  background: "var(--card-bg, #fff)",
  color: "var(--text-primary, #1e293b)",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
  transition: "all 0.15s",
  fontFamily: "inherit",
};
const BP = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  padding: "9px 20px",
  background: "var(--accent, #3B82F6)",
  color: "#fff",
  border: "none",
  borderRadius: 8,
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
  fontFamily: "inherit",
};
// 付箋風の色（ライト・ダーク両方で読めるよう、テーマ変数に予備値を付ける）
const darkSafeNote = {
  bg: "var(--note-bg, #FFF8E6)",
  line: "var(--note-line, #E9B949)",
  ink: "var(--note-ink, #6B4A00)",
};

export { BB, BP, C, I, darkSafeNote };
