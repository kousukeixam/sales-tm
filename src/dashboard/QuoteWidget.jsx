import { useMemo } from "react";
import { C } from "../shared/styles";

const QUOTES = [
  {
    text: "成功とは、失敗を重ねても熱意を失わない能力である。",
    author: "ウィンストン・チャーチル",
  },
  { text: "どんなに遠い道のりも、一歩から始まる。", author: "老子" },
  {
    text: "今日できることを明日に延ばすな。",
    author: "ベンジャミン・フランクリン",
  },
  { text: "夢を見るからこそ、人生は輝く。", author: "モーツァルト" },
  { text: "困難な状況は、強い人間を作る。", author: "ロイ・T・ベネット" },
  { text: "行動こそが、成功への唯一の道である。", author: "パブロ・ピカソ" },
  {
    text: "小さな機会から、偉大なことが始まることが多い。",
    author: "デモステネス",
  },
  {
    text: "人生で大切なのは、どこにいるかではなく、どこへ向かっているかだ。",
    author: "オリバー・ウェンデル・ホームズ",
  },
  { text: "失敗は成功のもと。", author: "ことわざ" },
  {
    text: "あなたの時間は限られている。他人の人生を生きて無駄にするな。",
    author: "スティーブ・ジョブズ",
  },
  {
    text: "最大のリスクは、リスクを取らないことだ。",
    author: "マーク・ザッカーバーグ",
  },
  {
    text: "やってみなければ、何もわからない。",
    author: "テオドア・ルーズベルト",
  },
];

function QuoteWidget() {
  const quote = useMemo(() => QUOTES[new Date().getDate() % QUOTES.length], []);
  return (
    <div style={{ ...C, flex: 1, minWidth: 200 }}>
      <div
        style={{
          fontSize: 13,
          fontWeight: 700,
          color: "var(--text-secondary, #64748b)",
          marginBottom: 10,
        }}
      >
        今日の名言
      </div>
      <div
        style={{
          fontSize: 15,
          color: "var(--text-primary, #1e293b)",
          lineHeight: 1.7,
          fontStyle: "italic",
          marginBottom: 8,
        }}
      >
        「{quote.text}」
      </div>
      <div style={{ fontSize: 13, color: "var(--text-muted, #94a3b8)", textAlign: "right" }}>
        — {quote.author}
      </div>
    </div>
  );
}

export { QuoteWidget };
