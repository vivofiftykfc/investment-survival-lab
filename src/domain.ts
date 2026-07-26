import type { Choice, Pressure, Scene } from "./content";

export const STORAGE_KEY = "investment-survival-lab:session:v1";
export const CONTENT_VERSION = "alpha-2026.07.26";

export type AssessmentAnswer = {
  actionId: string;
  reasonId: string;
  confidence: number;
};

export type LockedDecision = {
  sceneId: Scene["id"];
  actionId: string;
  reasonId: string;
  inspectedIds: string[];
  revealedPressureIds: string[];
};

export type Session = {
  schemaVersion: 1;
  contentVersion: string;
  step: number;
  analyticsConsent: boolean;
  readiness: Record<string, string>;
  preAnswers: Record<string, AssessmentAnswer>;
  postAnswers: Record<string, AssessmentAnswer>;
  decisions: Record<string, LockedDecision>;
  completed: boolean;
};

export type EvidenceCard = {
  id: string;
  title: string;
  evidence: string[];
  counterEvidence: string[];
  consequence: string;
  nextCheck: string;
};

export const createSession = (): Session => ({
  schemaVersion: 1,
  contentVersion: CONTENT_VERSION,
  step: 0,
  analyticsConsent: false,
  readiness: {},
  preAnswers: {},
  postAnswers: {},
  decisions: {},
  completed: false,
});

export function loadSession(): Session {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSession();
    const parsed = JSON.parse(raw) as Session;
    if (
      parsed.schemaVersion !== 1 ||
      parsed.contentVersion !== CONTENT_VERSION ||
      typeof parsed.step !== "number"
    ) {
      return createSession();
    }
    return parsed;
  } catch {
    return createSession();
  }
}

export function saveSession(session: Session) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

export function pressureCoverage(
  chosenId: string,
  pressures: Pressure[],
): Pressure[] {
  const chosen = pressures.find((pressure) => pressure.id === chosenId);
  if (!chosen) return [];
  const selected = [chosen];
  const required: Pressure["type"][] = ["market", "liquidity", "income"];

  for (const type of required) {
    if (selected.some((pressure) => pressure.type === type)) continue;
    const candidate = pressures.find(
      (pressure) =>
        pressure.type === type &&
        !selected.some((item) => item.id === pressure.id),
    );
    if (candidate) selected.push(candidate);
  }

  if (!selected.some((pressure) => pressure.favorable)) {
    const favorable = pressures.find(
      (pressure) =>
        pressure.favorable &&
        !selected.some((item) => item.id === pressure.id),
    );
    if (favorable) {
      const duplicateTypeIndex = selected.findIndex(
        (item, index) =>
          index > 0 &&
          selected.filter((other) => other.type === item.type).length > 1,
      );
      if (duplicateTypeIndex >= 0) selected[duplicateTypeIndex] = favorable;
    }
  }

  return selected.slice(0, 3);
}

function getChoice(scene: Scene, kind: "action" | "reason", id: string) {
  const list = kind === "action" ? scene.actions : scene.reasons;
  return list.find((choice) => choice.id === id);
}

export function decisionBasis(
  scene: Scene,
  decision: LockedDecision,
): {
  sound: string[];
  gaps: string[];
  quality: "supported" | "mixed" | "fragile";
} {
  const action = getChoice(scene, "action", decision.actionId);
  const reason = getChoice(scene, "reason", decision.reasonId);
  const usefulInspected = decision.inspectedIds.filter((id) =>
    scene.inspectables.find((item) => item.id === id && item.useful),
  );
  const sound = new Set<string>([
    ...(action?.rules ?? []),
    ...(reason?.rules ?? []),
  ]);
  const gaps = new Set<string>([
    ...(action?.concerns ?? []),
    ...(reason?.concerns ?? []),
  ]);

  if (usefulInspected.length >= Math.min(2, scene.inspectLimit)) {
    sound.add("checked-evidence");
  } else {
    gaps.add("missing-information");
  }

  const quality =
    gaps.size === 0 && sound.size >= 2
      ? "supported"
      : gaps.size >= sound.size
        ? "fragile"
        : "mixed";

  return {
    sound: [...sound],
    gaps: [...gaps],
    quality,
  };
}

const ruleLabels: Record<string, string> = {
  foundation: "先检查生活底座",
  liquidity: "看见了流动性约束",
  cost: "主动比较确定成本",
  goal: "回到了原定目标",
  process: "依据事先规则复核",
  discipline: "没有让近期涨跌替代计划",
  verification: "核验主体、费用和事实",
  pause: "在信息不足时暂停",
  "checked-evidence": "主动查看了关键证据",
};

const gapLabels: Record<string, string> = {
  liquidity: "现金缓冲可能不足",
  concentration: "风险暴露过于集中",
  "outcome-chasing": "近期结果替代了原约束",
  avoidance: "暂缓变成了长期逃避",
  timing: "行动依赖猜测价格时点",
  rigidity: "把纪律误解成永不调整",
  urgency: "催促压过了核验",
  verification: "主体、费用或资质尚未核验",
  "social-proof": "熟人或群体替代了证据",
  cost: "没有比较确定成本",
  "missing-information": "关键条件查看不足",
};

export function basisCopy(basis: ReturnType<typeof decisionBasis>) {
  return {
    sound: basis.sound.map((item) => ruleLabels[item] ?? item),
    gaps: basis.gaps.map((item) => gapLabels[item] ?? item),
    heading:
      basis.quality === "supported"
        ? "依据覆盖了主要约束"
        : basis.quality === "mixed"
          ? "依据中有支点，也有缺口"
          : "这次结果可能顺利，依据仍然脆弱",
  };
}

type EvidenceUnit = {
  sceneId: string;
  label: string;
  concern?: string;
  strength?: string;
};

function collectEvidence(
  scenes: Scene[],
  decisions: Record<string, LockedDecision>,
): EvidenceUnit[] {
  const units: EvidenceUnit[] = [];
  for (const scene of scenes) {
    const decision = decisions[scene.id];
    if (!decision) continue;
    const action = getChoice(scene, "action", decision.actionId);
    const reason = getChoice(scene, "reason", decision.reasonId);
    for (const concern of [
      ...(action?.concerns ?? []),
      ...(reason?.concerns ?? []),
    ]) {
      units.push({
        sceneId: scene.id,
        label: `${scene.title}：${action?.title ?? "未选择"}`,
        concern,
      });
    }
    for (const strength of [
      ...(action?.rules ?? []),
      ...(reason?.rules ?? []),
    ]) {
      units.push({
        sceneId: scene.id,
        label: `${scene.title}：${action?.title ?? "未选择"}`,
        strength,
      });
    }
  }
  return units;
}

const patternDefinitions = [
  {
    key: "outcome-chasing",
    title: "本局中，你不止一次让近期结果替代原有约束",
    consequence: "如果市场路径暂时有利，这种依据尤其容易被误认为能力。",
    nextCheck: "行动前先写下：目标或现金流究竟发生了什么变化？",
    counter: "goal",
  },
  {
    key: "liquidity",
    title: "本局中，你不止一次低估了近期用钱压力",
    consequence: "生活事件可能迫使你在不利时点处理资金。",
    nextCheck: "先圈出三年内刚性支出和最低现金缓冲。",
    counter: "foundation",
  },
  {
    key: "verification",
    title: "本局中，主体或费用核验不止一次被跳过",
    consequence: "好的故事和短期结果都不能替代可核验的主体与书面信息。",
    nextCheck: "查询业务资质，核对收款主体，并索取完整费用与风险披露。",
    counter: "pause",
  },
];

export function deriveEvidenceCards(
  scenes: Scene[],
  decisions: Record<string, LockedDecision>,
): EvidenceCard[] {
  const units = collectEvidence(scenes, decisions);

  return patternDefinitions.flatMap((definition) => {
    const concernEvidence = units.filter(
      (unit) => unit.concern === definition.key,
    );
    const independentScenes = new Set(
      concernEvidence.map((unit) => unit.sceneId),
    );
    if (independentScenes.size < 2) return [];
    const counterEvidence = units
      .filter((unit) => unit.strength === definition.counter)
      .map((unit) => unit.label);
    return [
      {
        id: definition.key,
        title: definition.title,
        evidence: concernEvidence.map((unit) => unit.label),
        counterEvidence,
        consequence: definition.consequence,
        nextCheck: definition.nextCheck,
      },
    ];
  });
}

export function learningTopics(
  scenes: Scene[],
  decisions: Record<string, LockedDecision>,
) {
  const gaps = new Set<string>();
  for (const scene of scenes) {
    const decision = decisions[scene.id];
    if (!decision) continue;
    decisionBasis(scene, decision).gaps.forEach((gap) => gaps.add(gap));
  }

  return [
    {
      id: "foundation",
      title: "现金流、负债与应急储备",
      status:
        gaps.has("liquidity") || gaps.has("cost")
          ? "需要复习"
          : "已能使用",
    },
    {
      id: "goal",
      title: "目标、期限与流动性",
      status:
        gaps.has("outcome-chasing") || gaps.has("rigidity")
          ? "需要复习"
          : "已能使用",
    },
    {
      id: "risk",
      title: "风险、分散与波动",
      status: gaps.has("concentration") ? "需要复习" : "尚未测出",
    },
    {
      id: "verification",
      title: "主体、费用与信息核验",
      status:
        gaps.has("verification") ||
        gaps.has("urgency") ||
        gaps.has("social-proof")
          ? "需要复习"
          : "已能使用",
    },
  ];
}

export function choiceTitle(choices: Choice[], id: string) {
  return choices.find((choice) => choice.id === id)?.title ?? id;
}
