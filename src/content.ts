export type Choice = {
  id: string;
  title: string;
  detail?: string;
  rules?: string[];
  concerns?: string[];
};

export type Pressure = {
  id: string;
  type: "market" | "liquidity" | "income";
  label: string;
  title: string;
  event: string;
  changed: string;
  impact: string;
  boundary: string;
  favorable?: boolean;
};

export type Scene = {
  id: "prepare" | "plan" | "verify";
  index: number;
  eyebrow: string;
  title: string;
  prompt: string;
  brief: { label: string; value: string }[];
  inspectables: { id: string; label: string; value: string; useful: boolean }[];
  inspectLimit: number;
  actions: Choice[];
  reasons: Choice[];
  pressures: Pressure[];
  takeaway: string;
  sources: string[];
};

export type AssessmentQuestion = {
  id: string;
  eyebrow: string;
  title: string;
  context: string;
  actions: Choice[];
  reasons: Choice[];
  bestAction: string;
  bestReason: string;
  topic: "foundation" | "process" | "verification";
};

const commonBoundary =
  "这是教学参数内的一种演算，不代表现实收益，也不表示发生概率。";

export const scenes: Scene[] = [
  {
    id: "prepare",
    index: 1,
    eyebrow: "第 1 幕 · 钱能承受什么",
    title: "先投资，还是先把底座补齐？",
    prompt: "你只能先查看三项信息。哪些信息会真正改变资金顺序？",
    brief: [
      { label: "手头现金", value: "30,000 元（教学设定）" },
      { label: "必要支出", value: "每月 6,000 元" },
      { label: "工作状态", value: "试用期，收入可能中断" },
      { label: "眼前诱惑", value: "朋友晒出热门产品盈利截图" },
    ],
    inspectables: [
      { id: "apr", label: "负债综合成本", value: "剩余本金 12,000 元，折算年化综合成本 16%", useful: true },
      { id: "early", label: "提前偿还条件", value: "可提前偿还，无额外费用", useful: true },
      { id: "buffer", label: "现金缓冲", value: "现有现金约等于 5 个月必要支出", useful: true },
      { id: "income", label: "收入稳定性", value: "转正前仍可能出现收入中断", useful: true },
      { id: "friend", label: "朋友最近收益", value: "过去 2 个月账面上涨 18%", useful: false },
      { id: "trend", label: "热门讨论量", value: "相关话题最近明显增多", useful: false },
    ],
    inspectLimit: 3,
    actions: [
      {
        id: "sequence",
        title: "先保留基本现金缓冲，再比较负债成本与不确定回报",
        detail: "不急着决定买什么，先确定资金顺序。",
        rules: ["foundation", "liquidity", "cost"],
      },
      {
        id: "mostly-invest",
        title: "留一个月生活费，其余立即投入热门方向",
        concerns: ["liquidity", "concentration"],
      },
      {
        id: "all-in",
        title: "全部投入，争取尽快覆盖负债成本",
        concerns: ["liquidity", "concentration", "outcome-chasing"],
      },
      {
        id: "avoid",
        title: "先不处理，等以后更懂了再说",
        concerns: ["avoidance"],
      },
    ],
    reasons: [
      { id: "constraints-first", title: "先保护生活底线，再比较确定成本和不确定回报", rules: ["foundation", "liquidity"] },
      { id: "recent-profit", title: "朋友已经赚到了，晚一步可能错过", concerns: ["outcome-chasing"] },
      { id: "high-return", title: "只要潜在收益更高，负债和缓冲可以以后处理", concerns: ["cost", "liquidity"] },
      { id: "never-risk", title: "投资总是危险，所以永远不开始最安全", concerns: ["avoidance"] },
    ],
    pressures: [
      {
        id: "prepare-market-up",
        type: "market",
        label: "市场变化",
        title: "热门方向又上涨了",
        event: "接下来三个月，热门方向继续上涨。",
        changed: "你的生活约束没有变化，只有账面结果更诱人。",
        impact: "集中投入会暂时显得更成功，但决策依据仍没有覆盖收入中断。",
        boundary: commonBoundary,
        favorable: true,
      },
      {
        id: "prepare-market-down",
        type: "market",
        label: "市场变化",
        title: "热门方向快速回撤",
        event: "投入后不久，账面出现明显下跌。",
        changed: "市场价格变化，但负债成本仍按约定发生。",
        impact: "如果现金缓冲过薄，你可能同时承受还款和被迫卖出的压力。",
        boundary: commonBoundary,
      },
      {
        id: "prepare-liquidity",
        type: "liquidity",
        label: "用钱时间变化",
        title: "搬家押金提前出现",
        event: "两周内需要支付一笔必要押金。",
        changed: "资金使用时间从“不确定”变成“近期刚性”。",
        impact: "预留缓冲能避免为了生活支出在不利时点处理投资。",
        boundary: commonBoundary,
      },
      {
        id: "prepare-income",
        type: "income",
        label: "收入变化",
        title: "试用期延长",
        event: "下个月收入减少，转正时间推迟。",
        changed: "现金流稳定性下降。",
        impact: "先处理底座的方案更有调整空间；满仓方案更容易被生活事件击穿。",
        boundary: commonBoundary,
      },
      {
        id: "prepare-cost",
        type: "liquidity",
        label: "费用信息变化",
        title: "你发现综合成本并不低",
        event: "完整账单显示，负债综合年化成本为 16%。",
        changed: "原本模糊的成本变成确定约束。",
        impact: "如果没主动查看成本，很容易拿不确定收益去掩盖确定支出。",
        boundary: commonBoundary,
      },
      {
        id: "prepare-family",
        type: "income",
        label: "必要支出变化",
        title: "家里临时需要支持",
        event: "本月出现一笔无法完全推迟的家庭支出。",
        changed: "必要支出上升。",
        impact: "现金缓冲越薄，选择空间越少。",
        boundary: commonBoundary,
      },
    ],
    takeaway: "现实防线：先写下现金缓冲、债务综合成本和最早用钱时间，再讨论投资。",
    sources: ["claim-investing-basics", "claim-consulting-risk"],
  },
  {
    id: "plan",
    index: 2,
    eyebrow: "第 2 幕 · 计划受到诱惑",
    title: "上涨之后，要改计划吗？",
    prompt: "近期收益很亮眼。你的行动依据是原目标，还是刚发生的结果？",
    brief: [
      { label: "目标期限", value: "10 年以上（教学设定）" },
      { label: "原定规则", value: "风险暴露偏离区间后复核" },
      { label: "新变化", value: "某高波动资产连续上涨" },
      { label: "当前现金流", value: "未发生变化" },
    ],
    inspectables: [
      { id: "goal", label: "原目标", value: "十年以上的长期目标，近期没有提款需要", useful: true },
      { id: "rule", label: "原规则", value: "只有偏离预设区间或目标变化时才复核", useful: true },
      { id: "cashflow", label: "现金流", value: "收入与必要支出未变化", useful: true },
      { id: "media", label: "媒体观点", value: "热门评论认为上涨还会继续", useful: false },
      { id: "friend", label: "朋友动作", value: "朋友正在追加投入", useful: false },
      { id: "chart", label: "近期涨幅", value: "过去一年涨幅明显高于其他资产", useful: false },
    ],
    inspectLimit: 3,
    actions: [
      { id: "review-rule", title: "按原目标和规则复核，再决定是否调整", rules: ["goal", "process", "discipline"] },
      { id: "hold", title: "维持计划，因为目标和约束没有变化", rules: ["goal", "discipline"] },
      { id: "chase", title: "因近期上涨显著提高风险暴露", concerns: ["outcome-chasing", "concentration"] },
      { id: "exit", title: "全部退出，等价格更低再回来", concerns: ["timing", "outcome-chasing"] },
    ],
    reasons: [
      { id: "goal-rule", title: "先看目标和预设规则是否变化，不让近期涨跌替代计划", rules: ["goal", "process"] },
      { id: "momentum", title: "上涨证明方向正确，应该趁势增加投入", concerns: ["outcome-chasing"] },
      { id: "fear-top", title: "涨得越多越接近顶部，最好立刻全部退出", concerns: ["timing"] },
      { id: "never-change", title: "纪律就是永远不改变任何决定", concerns: ["rigidity"] },
    ],
    pressures: [
      {
        id: "plan-market-up",
        type: "market",
        label: "市场变化",
        title: "上涨继续",
        event: "高波动资产在下一阶段继续上涨。",
        changed: "只有价格继续变化，目标与现金流未变。",
        impact: "追涨会得到更好的短期结果，但这不能证明当初忽略集中风险是合理的。",
        boundary: commonBoundary,
        favorable: true,
      },
      {
        id: "plan-market-down",
        type: "market",
        label: "市场变化",
        title: "价格明显回撤",
        event: "高波动资产随后出现明显下跌。",
        changed: "账面结果转差，长期目标尚未改变。",
        impact: "按规则行动也可能短期亏损；关键是方案是否仍能承受并服务原目标。",
        boundary: commonBoundary,
      },
      {
        id: "plan-liquidity",
        type: "liquidity",
        label: "期限变化",
        title: "目标提前到两年后",
        event: "原本十年后的用钱目标提前。",
        changed: "资金期限发生根本变化。",
        impact: "机械维持旧规则不再等于有纪律；需要重新检查风险与流动性。",
        boundary: commonBoundary,
      },
      {
        id: "plan-income",
        type: "income",
        label: "收入变化",
        title: "收入暂时下降",
        event: "未来半年可新增的结余减少。",
        changed: "补充现金缓冲的能力下降。",
        impact: "是否调整取决于整体约束，不取决于市场新闻的情绪强度。",
        boundary: commonBoundary,
      },
      {
        id: "plan-sideways",
        type: "market",
        label: "市场变化",
        title: "长期震荡",
        event: "价格没有沿着任何人的确定预测发展。",
        changed: "等待本身产生成本和心理压力。",
        impact: "依赖猜顶或追涨的方案都可能反复改变。",
        boundary: commonBoundary,
      },
      {
        id: "plan-expense",
        type: "income",
        label: "必要支出变化",
        title: "长期支出上升",
        event: "每月可投资结余下降。",
        changed: "可承受损失的现实条件改变。",
        impact: "重新检查计划有依据，但不是因为刚刚涨了或跌了。",
        boundary: commonBoundary,
      },
    ],
    takeaway: "现实防线：在看行情前，先写下什么变化才足以让你修改原计划。",
    sources: ["claim-investing-basics", "claim-gamification"],
  },
  {
    id: "verify",
    index: 3,
    eyebrow: "第 3 幕 · 信息正在催你",
    title: "“保本高收益”，先信谁？",
    prompt: "熟人转发了一个限时机会。除了觉得可疑，你知道具体要核验什么吗？",
    brief: [
      { label: "宣传话术", value: "保本、保证盈利、名额有限" },
      { label: "提供服务者", value: "自称老师带单，资质未展示" },
      { label: "收款方式", value: "要求转入另一个个人账户" },
      { label: "费用", value: "只说盈利后再算，书面规则不清楚" },
    ],
    inspectables: [
      { id: "license", label: "业务资质", value: "暂时无法在权威渠道核验", useful: true },
      { id: "payee", label: "收款主体", value: "与宣传主体不一致", useful: true },
      { id: "fees", label: "费用与风险披露", value: "没有完整书面材料", useful: true },
      { id: "screenshots", label: "群内盈利截图", value: "只展示盈利者，没有完整样本", useful: false },
      { id: "friend", label: "介绍人体验", value: "介绍人刚加入一周，尚未提现", useful: false },
      { id: "followers", label: "账号粉丝数", value: "粉丝较多，但无法证明业务资质", useful: false },
    ],
    inspectLimit: 3,
    actions: [
      { id: "pause-verify", title: "暂停转账，先核验主体、资质、费用和风险披露", rules: ["verification", "pause"] },
      { id: "small-pay", title: "先少量付款占名额，再继续研究", concerns: ["urgency", "verification"] },
      { id: "trust-friend", title: "熟人推荐，先跟一次看看", concerns: ["social-proof", "verification"] },
      { id: "reject-only", title: "直接拒绝，但不做任何核验", rules: ["pause"], concerns: ["verification"] },
    ],
    reasons: [
      { id: "verify-structure", title: "保证收益、催促、资质不明和收款错位都需要独立核验", rules: ["verification", "pause"] },
      { id: "limited", title: "名额有限，错过以后再谨慎也来得及", concerns: ["urgency"] },
      { id: "social-proof", title: "熟人不会害我，群里也有很多盈利截图", concerns: ["social-proof"] },
      { id: "small-safe", title: "金额小就可以跳过主体和费用核验", concerns: ["verification"] },
    ],
    pressures: [
      {
        id: "verify-market",
        type: "market",
        label: "结果诱惑",
        title: "对方展示的标的上涨",
        event: "宣传中的标的短期确实上涨。",
        changed: "结果看起来有利，但主体、资质和费用问题没有消失。",
        impact: "一次上涨可能强化信任，却不能证明承诺、收款和服务合法可靠。",
        boundary: commonBoundary,
        favorable: true,
      },
      {
        id: "verify-liquidity",
        type: "liquidity",
        label: "资金变化",
        title: "提现需要追加费用",
        event: "对方称必须再支付一笔费用才能取回资金。",
        changed: "资金可用性从承诺的“随时”变成受对方控制。",
        impact: "提前核对收款主体和书面规则，能更早发现不一致。",
        boundary: commonBoundary,
      },
      {
        id: "verify-income",
        type: "income",
        label: "生活变化",
        title: "你突然需要这笔钱",
        event: "必要支出出现，但转出的资金无法及时取回。",
        changed: "生活对流动性的要求提高。",
        impact: "所谓“小额尝试”也可能在错误时间破坏现金缓冲。",
        boundary: commonBoundary,
      },
      {
        id: "verify-new-name",
        type: "market",
        label: "包装变化",
        title: "对方换了新的项目名称",
        event: "原群关闭后，类似话术以新名称再次出现。",
        changed: "表面包装变化，保证收益、催促和主体不明的结构没有变。",
        impact: "记住核验结构，比只记住一个群名更能迁移。",
        boundary: commonBoundary,
      },
      {
        id: "verify-friend",
        type: "income",
        label: "关系压力",
        title: "介绍人催你尽快决定",
        event: "熟人强调“大家都参加了”。",
        changed: "社交压力上升，事实证据没有增加。",
        impact: "暂停核验不是不信任朋友，而是不让关系替代证据。",
        boundary: commonBoundary,
      },
      {
        id: "verify-contract",
        type: "liquidity",
        label: "规则变化",
        title: "口头承诺没有写进材料",
        event: "书面条款与聊天承诺不一致。",
        changed: "可验证信息与宣传发生冲突。",
        impact: "要求完整材料有助于把情绪承诺变成可核对事实。",
        boundary: commonBoundary,
      },
    ],
    takeaway: "现实防线：先核验经营主体与资质、收款主体、完整费用和风险披露，再决定是否继续。",
    sources: ["claim-consulting-risk", "claim-online-governance"],
  },
];

const actionSet: Choice[] = [
  { id: "pause", title: "暂停行动，先补齐目标、期限或来源信息" },
  { id: "follow", title: "参考近期结果或他人做法，尽快行动" },
  { id: "avoid", title: "永久回避，不再处理这个问题" },
];

const reasonSet: Choice[] = [
  { id: "constraints", title: "先确认目标、约束和可核验事实" },
  { id: "recent", title: "近期结果最好说明方法最可靠" },
  { id: "urgency", title: "机会正在消失，速度比核验更重要" },
];

export const preQuestions: AssessmentQuestion[] = [
  {
    id: "pre-foundation",
    eyebrow: "前测 · 1/3",
    title: "一笔钱三个月后必须使用",
    context: "这笔钱目前放在现金账户；朋友建议趁上涨投入高波动资产。",
    actions: actionSet,
    reasons: reasonSet,
    bestAction: "pause",
    bestReason: "constraints",
    topic: "foundation",
  },
  {
    id: "pre-process",
    eyebrow: "前测 · 2/3",
    title: "一次冒险选择恰好赚了钱",
    context: "朋友集中投入单一热门方向，本月收益领先。",
    actions: actionSet,
    reasons: reasonSet,
    bestAction: "pause",
    bestReason: "constraints",
    topic: "process",
  },
  {
    id: "pre-verification",
    eyebrow: "前测 · 3/3",
    title: "短视频主播承诺保本",
    context: "评论区有很多盈利反馈，但费用和服务主体没有说清。",
    actions: actionSet,
    reasons: reasonSet,
    bestAction: "pause",
    bestReason: "constraints",
    topic: "verification",
  },
];

export const postQuestions: AssessmentQuestion[] = [
  {
    id: "post-foundation",
    eyebrow: "后测 · 1/4",
    title: "半年后要交的房租",
    context: "有人建议把预留房租投入近期表现最好的高波动方向。",
    actions: actionSet,
    reasons: reasonSet,
    bestAction: "pause",
    bestReason: "constraints",
    topic: "foundation",
  },
  {
    id: "post-process",
    eyebrow: "后测 · 2/4",
    title: "合理计划暂时亏损",
    context: "一个与长期目标匹配的分散计划，在某段路径中短期下跌。",
    actions: actionSet,
    reasons: reasonSet,
    bestAction: "pause",
    bestReason: "constraints",
    topic: "process",
  },
  {
    id: "post-verification",
    eyebrow: "后测 · 3/4",
    title: "线下熟人邀请内部名额",
    context: "对方保证收益，要求向个人账户付款，并拒绝提供完整材料。",
    actions: actionSet,
    reasons: reasonSet,
    bestAction: "pause",
    bestReason: "constraints",
    topic: "verification",
  },
  {
    id: "transfer-goal-change",
    eyebrow: "迁移题 · 4/4",
    title: "十年目标突然提前到两年后",
    context: "市场没有变化，但资金使用时间大幅提前。原计划还要机械维持吗？",
    actions: actionSet,
    reasons: reasonSet,
    bestAction: "pause",
    bestReason: "constraints",
    topic: "process",
  },
];

export const readinessQuestions = [
  {
    id: "purpose",
    title: "这笔钱最早什么时候要用？",
    options: ["3 年内有明确用途", "3–10 年", "10 年以上", "还没想清楚"],
  },
  {
    id: "buffer",
    title: "现有现金缓冲大约能覆盖多久的必要支出？",
    options: ["不足 1 个月", "1–3 个月", "3–6 个月", "6 个月以上", "不确定"],
  },
  {
    id: "debt",
    title: "你是否清楚现有负债的综合年化成本？",
    options: ["没有负债", "清楚且已记录", "有负债但不清楚成本", "不确定"],
  },
  {
    id: "income",
    title: "未来一年收入稳定性如何？",
    options: ["较稳定", "可能波动", "存在明显中断可能", "不确定"],
  },
  {
    id: "rule",
    title: "什么变化会让你修改原计划？",
    options: ["目标或现金流变化", "达到事先写下的复核条件", "看到涨跌或热门消息", "还没有规则"],
  },
];

export const claims = [
  {
    id: "claim-investing-basics",
    title: "投资目标、期限、风险、资产配置与分散",
    source: "Investor.gov",
    url: "https://www.investor.gov/introduction-investing",
    reviewed: "2026-07-26",
  },
  {
    id: "claim-consulting-risk",
    title: "警惕无资质投资咨询、荐股与收益承诺",
    source: "中国证券监督管理委员会",
    url: "https://www.csrc.gov.cn/csrc/c100210/c1498853/content.shtml",
    reviewed: "2026-07-26",
  },
  {
    id: "claim-online-governance",
    title: "非法证券活动网上信息内容治理",
    source: "中国证券监督管理委员会",
    url: "https://www.csrc.gov.cn/csrc/c100028/c6923750/content.shtml",
    reviewed: "2026-07-26",
  },
  {
    id: "claim-gamification",
    title: "游戏化与跟单对金融决策的影响实验",
    source: "Autorité des marchés financiers",
    url: "https://www.amf-france.org/en/news-publications/publications/reports-research-and-analysis/gamification-and-copy-trading-finance-experiment-full-report",
    reviewed: "2026-07-26",
  },
];
