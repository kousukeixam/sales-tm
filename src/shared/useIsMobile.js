import { useEffect, useState } from "react";

// 画面幅がスマホ相当（768px未満）かどうか。スマホの向き変更やウィンドウの拡大縮小に追従する
function useIsMobile() {
  const [mobile, setMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768,
  );
  useEffect(() => {
    const onResize = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return mobile;
}

export { useIsMobile };
