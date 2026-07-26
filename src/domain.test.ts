import { describe, expect, it } from "vitest";
import { scenes } from "./content";
import {
  decisionBasis,
  deriveEvidenceCards,
  pressureCoverage,
  type LockedDecision,
} from "./domain";

function decision(
  sceneId: LockedDecision["sceneId"],
  actionId: string,
  reasonId: string,
  inspectedIds: string[],
): LockedDecision {
  return {
    sceneId,
    actionId,
    reasonId,
    inspectedIds,
    revealedPressureIds: [],
  };
}

describe("pressureCoverage", () => {
  it("始终覆盖市场、期限流动性和收入支出三类压力", () => {
    for (const scene of scenes) {
      for (const pressure of scene.pressures) {
        const selected = pressureCoverage(pressure.id, scene.pressures);
        expect(selected).toHaveLength(3);
        expect(new Set(selected.map((item) => item.type))).toEqual(
          new Set(["market", "liquidity", "income"]),
        );
      }
    }
  });

  it("未知压力卡不会生成结果", () => {
    expect(pressureCoverage("missing", scenes[0].pressures)).toEqual([]);
  });
});

describe("decisionBasis", () => {
  it("集中押注偶然上涨不会变成高质量依据", () => {
    const scene = scenes[0];
    const result = decisionBasis(
      scene,
      decision("prepare", "all-in", "recent-profit", ["friend", "trend"]),
    );
    expect(result.quality).toBe("fragile");
    expect(result.gaps).toContain("concentration");
    expect(result.gaps).toContain("outcome-chasing");
  });

  it("规则化过程即使遇到坏结果也保持依据评价", () => {
    const scene = scenes[1];
    const result = decisionBasis(
      scene,
      decision("plan", "review-rule", "goal-rule", [
        "goal",
        "rule",
        "cashflow",
      ]),
    );
    expect(result.quality).toBe("supported");
    expect(result.sound).toContain("goal");
    expect(result.gaps).not.toContain("outcome-chasing");
  });

  it("高成本负债与有限现金要求比较约束而非机械清空现金", () => {
    const scene = scenes[0];
    const result = decisionBasis(
      scene,
      decision("prepare", "sequence", "constraints-first", [
        "apr",
        "buffer",
        "income",
      ]),
    );
    expect(result.quality).toBe("supported");
    expect(result.sound).toContain("cost");
    expect(result.sound).toContain("liquidity");
  });

  it("信息不足时暂停核验可以是高质量过程", () => {
    const scene = scenes[2];
    const result = decisionBasis(
      scene,
      decision("verify", "pause-verify", "verify-structure", [
        "license",
        "payee",
        "fees",
      ]),
    );
    expect(result.quality).toBe("supported");
    expect(result.sound).toContain("verification");
  });
});

describe("deriveEvidenceCards", () => {
  it("单条证据不会被归纳成人格或模式", () => {
    const cards = deriveEvidenceCards(scenes, {
      prepare: decision("prepare", "all-in", "recent-profit", [
        "friend",
        "trend",
      ]),
    });
    expect(cards).toHaveLength(0);
  });

  it("至少两幕独立证据才生成动作式行为模式", () => {
    const cards = deriveEvidenceCards(scenes, {
      prepare: decision("prepare", "all-in", "recent-profit", [
        "friend",
        "trend",
      ]),
      plan: decision("plan", "chase", "momentum", [
        "media",
        "friend",
        "chart",
      ]),
    });
    expect(cards.some((card) => card.id === "outcome-chasing")).toBe(true);
    expect(
      cards.find((card) => card.id === "outcome-chasing")?.evidence.length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("相反证据与风险证据会同时保留", () => {
    const cards = deriveEvidenceCards(scenes, {
      prepare: decision("prepare", "all-in", "recent-profit", [
        "friend",
        "trend",
      ]),
      plan: decision("plan", "chase", "goal-rule", [
        "goal",
        "rule",
        "cashflow",
      ]),
    });
    const card = cards.find((item) => item.id === "outcome-chasing");
    expect(card).toBeDefined();
    expect(card?.counterEvidence.length).toBeGreaterThan(0);
  });
});
