import { useEffect, useState } from "react";

function TaskCarousel({ items, today }) {
  const PAGE_SIZE = 3;
  const totalPages = Math.ceil(items.length / PAGE_SIZE);
  const [page, setPage] = useState(0); // 0 ~ totalPages（最後は複製した先頭ページ）
  const [hovering, setHovering] = useState(false);
  const [transitionOn, setTransitionOn] = useState(true);

  // 自動スライド：常に+1（左方向）のみ。最後の複製ページに着いたら一瞬で先頭へワープ
  useEffect(() => {
    if (totalPages <= 1 || hovering) return;
    const timer = setInterval(() => {
      setTransitionOn(true);
      setPage((p) => p + 1);
    }, 4000);
    return () => clearInterval(timer);
  }, [totalPages, hovering]);

  useEffect(() => {
    if (page === totalPages) {
      const t = setTimeout(() => {
        setTransitionOn(false);
        setPage(0);
      }, 500); // トランジション時間と合わせる
      return () => clearTimeout(t);
    }
  }, [page, totalPages]);

  // 手動操作（矢印・ドット）は左右どちらにも自由に動ける通常のページ番号を使う
  const goTo = (target) => {
    setTransitionOn(true);
    setPage(((target % totalPages) + totalPages) % totalPages);
  };

  // 全ページ分のアイテムをPAGE_SIZEごとにまとめ、末尾に先頭ページの複製を追加（無限ループ用）
  const basePages = Array.from({ length: totalPages }, (_, i) => {
    const slice = items.slice(i * PAGE_SIZE, i * PAGE_SIZE + PAGE_SIZE);
    while (slice.length < PAGE_SIZE) slice.push(null);
    return slice;
  });
  const pages = totalPages > 1 ? [...basePages, basePages[0]] : basePages;
  const trackPages = pages.length;
  const displayPage = totalPages > 1 ? page : 0;
  const activeDot = ((displayPage % totalPages) + totalPages) % totalPages;

  return (
    <div
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      style={{ position: "relative" }}
    >
      <div style={{ overflow: "hidden", width: "100%" }}>
        <div style={{
          display: "flex",
          width: `${trackPages * 100}%`,
          transform: `translateX(-${displayPage * (100 / trackPages)}%)`,
          transition: transitionOn ? "transform 0.5s cubic-bezier(0.4,0,0.2,1)" : "none",
        }}>
          {pages.map((pageItems, pi) => (
            <div key={pi} style={{ width: `${100 / trackPages}%`, flexShrink: 0, display: "flex", flexDirection: "column", gap: 6, paddingRight: 8, boxSizing: "border-box" }}>
              {pageItems.map((c, ci) => {
                if (!c) return <div key={ci} style={{ height: 17 }} />;
                const isOver = c.due < today;
                return (
                  <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#78350F", height: 17 }}>
                    <span style={{
                      fontSize: 11, fontWeight: 700, padding: "1px 7px", borderRadius: 8,
                      background: isOver ? "#FEE2E2" : "#FEF3C7",
                      color: isOver ? "#991B1B" : "#92400E",
                      flexShrink: 0,
                    }}>
                      {isOver ? "期限切れ" : c.due}
                    </span>
                    <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {c.title}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {totalPages > 1 && hovering && (
        <>
          <button
            onClick={(e) => { e.stopPropagation(); goTo(activeDot - 1); }}
            style={{
              position: "absolute", left: -8, top: "50%", transform: "translateY(-50%)",
              width: 22, height: 22, borderRadius: "50%", border: "1px solid #FDE68A",
              background: "var(--card-bg, #fff)", color: "#92400E", fontSize: 12, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 2px rgba(19,32,58,0.06)",
            }}
          >‹</button>
          <button
            onClick={(e) => { e.stopPropagation(); goTo(activeDot + 1); }}
            style={{
              position: "absolute", right: -8, top: "50%", transform: "translateY(-50%)",
              width: 22, height: 22, borderRadius: "50%", border: "1px solid #FDE68A",
              background: "var(--card-bg, #fff)", color: "#92400E", fontSize: 12, cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 1px 2px rgba(19,32,58,0.06)",
            }}
          >›</button>
          <div style={{ display: "flex", justifyContent: "center", gap: 4, marginTop: 8 }}>
            {Array.from({ length: totalPages }).map((_, i) => (
              <div
                key={i}
                onClick={(e) => { e.stopPropagation(); goTo(i); }}
                style={{
                  width: 6, height: 6, borderRadius: "50%", cursor: "pointer",
                  background: i === activeDot ? "#F59E0B" : "#FDE68A",
                }}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export { TaskCarousel };
