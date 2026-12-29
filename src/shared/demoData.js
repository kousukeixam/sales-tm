import { addDays } from "./utils";

const INIT_USERS = [
  {
    id: 1,
    name: "テスト部下1",
    email: "member1@company.com",
    password: "Test1234!",
    role: "member",
    groupId: 1,
  },
  {
    id: 2,
    name: "テスト部下2",
    email: "member2@company.com",
    password: "Test1234!",
    role: "member",
    groupId: 1,
  },
  {
    id: 3,
    name: "テスト上司",
    email: "manager@company.com",
    password: "Test1234!",
    role: "admin",
    groupId: 1,
  },
  {
    id: 4,
    name: "システム管理者",
    email: "sysadmin@company.com",
    password: "sysadmin123",
    role: "superadmin",
    groupId: null,
  },
];
const INIT_GROUPS = [
  { id: 1, name: "営業第1グループ", color: "#3B82F6" },
  { id: 2, name: "営業第2グループ", color: "#8B5CF6" },
];

function generateLogs() {
  const taskDetails = {
    A: [
      {
        task: "A社年次契約更新",
        detail: "A社担当:鈴木様。昨年比+5%で合意。来月中に書類送付予定。",
      },
      { task: "B社集金訪問", detail: "集金額:¥150,000。領収書発行済み。" },
      {
        task: "C社契約締結",
        detail: "新規3年契約。月額¥80,000。オプションA・B込み。",
      },
      {
        task: "D社更新手続き",
        detail: "担当変更あり。新担当:田村様に引き継ぎ完了。",
      },
    ],
    B: [
      {
        task: "新規提案プレゼン",
        detail: "参加者:部長・課長2名。次回ヒアリング設定済み。",
      },
      {
        task: "J社相談対応",
        detail: "コスト削減の相談。現状分析レポートを来週提出予定。",
      },
      {
        task: "PJキックオフ",
        detail: "6名参加。スケジュール・役割分担を確定。",
      },
      { task: "K社見積提出", detail: "3パターンで提出。回答期限:来週金曜。" },
    ],
    C: [
      {
        task: "N社声掛け訪問",
        detail: "担当不在。名刺・資料を置いてきた。後日フォロー予定。",
      },
      {
        task: "O社ヒアリング",
        detail: "来期予算が確保できれば検討したいとのこと。",
      },
      {
        task: "P社紹介訪問",
        detail: "Q社から紹介。担当:高橋様。ニーズは在庫管理システム。",
      },
    ],
    D: [
      {
        task: "サンプル配送",
        detail: "Q社向け。3種類×2セット。送り状番号:1234567890。",
      },
      {
        task: "社内資料整理",
        detail: "顧客台帳の更新。担当変更を反映。30件更新完了。",
      },
      {
        task: "報告書作成",
        detail: "Q3実績レポート。グラフ・前年比分析含む。",
      },
    ],
    E: [
      {
        task: "緊急クレーム対応",
        detail: "R社:納品物に不備。即日対応。再発防止策を作成予定。",
      },
      {
        task: "突発呼び出し",
        detail: "S社向け資料の差し替え対応。1時間で完了。",
      },
      {
        task: "システム障害対応",
        detail: "社内CRMがダウン。IT部門と連携。2時間で復旧。",
      },
    ],
  };
  const mgComments = [
    "よく対応できています。次回は事前準備を意識してみましょう。",
    "この件は今後の重点顧客として引き続きフォローをお願いします。",
    "対応が迅速で良かったです。",
    "",
    "",
    "",
  ];
  const cats = ["A", "B", "C", "D", "E"],
    weights = [35, 25, 20, 12, 8];
  const allDates = [];
  for (let m = 1; m <= 12; m++)
    for (let d = 1; d <= 28; d++) {
      const dt = new Date(2025, m - 1, d);
      if (dt.getDay() !== 0 && dt.getDay() !== 6)
        allDates.push(
          `2025-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
        );
    }
  const members = ["山田 太郎", "鈴木 花子", "佐藤 次郎"];
  const logs = [];
  members.forEach((member) => {
    const chosen = [...allDates]
      .sort(() => Math.random() - 0.5)
      .slice(0, 50)
      .sort();
    chosen.forEach((date) => {
      const nT = Math.floor(Math.random() * 3) + 1;
      let sh = 9,
        sm = [0, 15, 30][Math.floor(Math.random() * 3)];
      for (let t = 0; t < nT; t++) {
        const rnd = Math.random() * 100;
        let acc = 0,
          cat = "A";
        for (let i = 0; i < cats.length; i++) {
          acc += weights[i];
          if (rnd < acc) {
            cat = cats[i];
            break;
          }
        }
        const td =
          taskDetails[cat][Math.floor(Math.random() * taskDetails[cat].length)];
        const dur = [30, 45, 60, 90, 120][Math.floor(Math.random() * 5)];
        let eh = sh + Math.floor((sm + dur) / 60),
          em = (sm + dur) % 60;
        if (eh >= 18) break;
        logs.push({
          id: logs.length + 1,
          date,
          task: td.task,
          detail: td.detail,
          start: `${String(sh).padStart(2, "0")}:${String(sm).padStart(2, "0")}`,
          end: `${String(eh).padStart(2, "0")}:${String(em).padStart(2, "0")}`,
          minutes: dur,
          cat,
          user: member,
          managerComment:
            Math.random() < 0.25
              ? mgComments[Math.floor(Math.random() * mgComments.length)]
              : "",
          managerDayComment: "",
          dayComment: "",
        });
        sm = em + [30, 45, 60][Math.floor(Math.random() * 3)];
        sh = eh + Math.floor(sm / 60);
        sm = sm % 60;
        if (sh >= 17) break;
      }
    });
  });
  return logs;
}
const INITIAL_LOGS = generateLogs();

function initBoards() {
  const b = {};
  const dc = [
    { id: "todo", name: "未着手" },
    { id: "prog", name: "進行中" },
    { id: "done", name: "完了" },
  ];
  const sc = {
    1: [
      {
        id: 101,
        col: "todo",
        title: "Q3提案資料の作成",
        desc: "A社・B社向け提案スライドを準備",
        prio: "high",
        due: addDays(5),
        comments: [],
      },
      {
        id: 102,
        col: "todo",
        title: "新規リスト整理",
        desc: "今月の新規候補先をリスト化",
        prio: "mid",
        due: addDays(10),
        comments: [],
      },
      {
        id: 103,
        col: "prog",
        title: "C社フォローアップ",
        desc: "先月ヒアリング後のネクストアクション",
        prio: "high",
        due: addDays(2),
        comments: [],
      },
      {
        id: 104,
        col: "prog",
        title: "D社見積書作成",
        desc: "価格表をベースに作成",
        prio: "high",
        due: addDays(-1),
        comments: [
          {
            id: 1,
            author: "田中 上司",
            text: "期日が過ぎています！今日中に完成させてください。",
            at: "2025-04-22",
          },
        ],
      },
      {
        id: 105,
        col: "done",
        title: "E社年次更新",
        desc: "完了済み",
        prio: "low",
        due: addDays(-5),
        comments: [],
      },
    ],
    2: [
      {
        id: 201,
        col: "todo",
        title: "F社ヒアリング準備",
        desc: "課題ヒアリングのアジェンダ作成",
        prio: "mid",
        due: addDays(7),
        comments: [],
      },
      {
        id: 202,
        col: "prog",
        title: "月次報告書作成",
        desc: "4月分の数字まとめ",
        prio: "mid",
        due: addDays(3),
        comments: [],
      },
      {
        id: 203,
        col: "done",
        title: "G社紹介訪問",
        desc: "挨拶訪問完了",
        prio: "low",
        due: addDays(-3),
        comments: [],
      },
    ],
    3: [
      {
        id: 301,
        col: "todo",
        title: "H社提案書作成",
        desc: "新規サービスの提案内容を整理",
        prio: "high",
        due: addDays(4),
        comments: [],
      },
      {
        id: 302,
        col: "prog",
        title: "I社集金訪問",
        desc: "今月末の集金対応",
        prio: "mid",
        due: addDays(8),
        comments: [],
      },
    ],
    4: [
      {
        id: 401,
        col: "todo",
        title: "チームMTG準備",
        desc: "月次MTGのアジェンダ作成",
        prio: "mid",
        due: addDays(3),
        comments: [],
      },
      {
        id: 402,
        col: "prog",
        title: "新人育成計画策定",
        desc: "来月入社の新人向けOJT計画",
        prio: "high",
        due: addDays(14),
        comments: [],
      },
      {
        id: 403,
        col: "done",
        title: "Q2目標設定完了",
        desc: "",
        prio: "low",
        due: addDays(-7),
        comments: [],
      },
    ],
    5: [
      {
        id: 501,
        col: "todo",
        title: "第2G月次目標確認",
        desc: "各メンバーの進捗確認",
        prio: "mid",
        due: addDays(6),
        comments: [],
      },
      {
        id: 502,
        col: "prog",
        title: "新規開拓エリア選定",
        desc: "来月のルート案を作成",
        prio: "high",
        due: addDays(2),
        comments: [],
      },
    ],
  };
  INIT_USERS.filter((u) => u.role !== "superadmin").forEach((u) => {
    b[u.id] = {
      cols: [...dc.map((c) => ({ ...c }))],
      cards: [...(sc[u.id] || [])],
    };
  });
  return b;
}

export { INIT_USERS };
