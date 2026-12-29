
const addDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
};
const newRow = () => ({
  id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
  task: "",
  detail: "",
  start: "",
  end: "",
  cat: "",
  managerComment: "",
});

const extractTags = (text) => {
  if (!text) return [];
  // 全角スペース・半角スペース・改行を区切り文字として認識
  const normalized = (text || "").replace(/[\u3000\u00A0]/g, " ");
  const matches = normalized.match(/#([^\s#]+)/g) || [];
  return matches.map((t) => t.slice(1));
};

// 通信が応答しないまま固まることを防ぐための共通タイムアウトヘルパー
const withTimeout = (promise, ms = 10000) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("通信がタイムアウトしました")), ms)),
  ]);

// 一時的な通信の乱れであれば自動で再試行するための共通ヘルパー
const withRetry = async (fn, retries = 2, delayMs = 800) => {
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (e) {
      if (i === retries) throw e;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
};

export { addDays, extractTags, newRow, withRetry, withTimeout };
