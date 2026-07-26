import { useEffect, useMemo, useRef, useState } from "react";
import {
  claims,
  postQuestions,
  preQuestions,
  readinessQuestions,
  scenes,
  type AssessmentQuestion,
  type Scene,
} from "./content";
import {
  basisCopy,
  choiceTitle,
  clearSession,
  CONTENT_VERSION,
  createSession,
  decisionBasis,
  deriveEvidenceCards,
  learningTopics,
  loadSession,
  pressureCoverage,
  saveSession,
  type AssessmentAnswer,
  type LockedDecision,
  type Session,
} from "./domain";

const FIRST_PRE = 2;
const READINESS = 5;
const READINESS_SUMMARY = 6;
const FIRST_SCENE = 7;
const REPORT = 10;
const FIRST_POST = 11;
const MAP = 15;

function App() {
  const [session, setSession] = useState<Session>(() => loadSession());
  const [showSources, setShowSources] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    saveSession(session);
    document.title =
      session.step === 0
        ? "投资生存实验室 · Alpha"
        : `投资生存实验室 · 演练进行中`;
    window.scrollTo({ top: 0, behavior: "auto" });
    mainRef.current?.focus({ preventScroll: true });
  }, [session]);

  const update = (patch: Partial<Session>) =>
    setSession((current) => ({ ...current, ...patch }));

  const reset = () => {
    clearSession();
    setSession(createSession());
    setShowSources(false);
  };

  let page: React.ReactNode;
  if (session.step === 0) {
    page = <Welcome onStart={() => update({ step: 1 })} />;
  } else if (session.step === 1) {
    page = (
      <Consent
        consent={session.analyticsConsent}
        onConsent={(analyticsConsent) => update({ analyticsConsent })}
        onContinue={() => update({ step: FIRST_PRE })}
      />
    );
  } else if (session.step >= FIRST_PRE && session.step < READINESS) {
    const index = session.step - FIRST_PRE;
    page = (
      <Assessment
        key={preQuestions[index].id}
        question={preQuestions[index]}
        saved={session.preAnswers[preQuestions[index].id]}
        onSubmit={(answer) =>
          update({
            preAnswers: {
              ...session.preAnswers,
              [preQuestions[index].id]: answer,
            },
            step: session.step + 1,
          })
        }
      />
    );
  } else if (session.step === READINESS) {
    page = (
      <Readiness
        values={session.readiness}
        onSubmit={(readiness) =>
          update({ readiness, step: READINESS_SUMMARY })
        }
      />
    );
  } else if (session.step === READINESS_SUMMARY) {
    page = (
      <ReadinessSummary
        values={session.readiness}
        onContinue={() => update({ step: FIRST_SCENE })}
      />
    );
  } else if (session.step >= FIRST_SCENE && session.step < REPORT) {
    const index = session.step - FIRST_SCENE;
    page = (
      <ScenePage
        key={scenes[index].id}
        scene={scenes[index]}
        decision={session.decisions[scenes[index].id]}
        onSave={(decision) =>
          update({
            decisions: {
              ...session.decisions,
              [scenes[index].id]: decision,
            },
          })
        }
        onContinue={() => update({ step: session.step + 1 })}
      />
    );
  } else if (session.step === REPORT) {
    page = (
      <Report
        session={session}
        onContinue={() => update({ step: FIRST_POST })}
      />
    );
  } else if (session.step >= FIRST_POST && session.step < MAP) {
    const index = session.step - FIRST_POST;
    page = (
      <Assessment
        key={postQuestions[index].id}
        question={postQuestions[index]}
        saved={session.postAnswers[postQuestions[index].id]}
        onSubmit={(answer) =>
          update({
            postAnswers: {
              ...session.postAnswers,
              [postQuestions[index].id]: answer,
            },
            step: session.step + 1,
            completed: index === postQuestions.length - 1,
          })
        }
      />
    );
  } else {
    page = <LearningMap session={session} onReset={reset} />;
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <button
          className="brand"
          type="button"
          onClick={() => session.step === 0 || update({ step: 0 })}
        >
          <span className="brand-mark" aria-hidden="true">
            压
          </span>
          <span>投资生存实验室</span>
        </button>
        <span className="alpha-badge">Alpha 教学原型</span>
      </header>

      <main ref={mainRef} tabIndex={-1} className="page" id="main-content">
        {session.step > 1 && session.step < MAP && (
          <Progress step={session.step} />
        )}
        {page}
      </main>

      <footer className="site-footer">
        <p>内容待专业审校，不用于真实投资决策。</p>
        <div>
          <button type="button" onClick={() => setShowSources(true)}>
            来源与边界
          </button>
          {session.step > 0 && (
            <button type="button" onClick={reset} data-testid="local-clear">
              清除本机记录
            </button>
          )}
        </div>
      </footer>

      {showSources && <Sources onClose={() => setShowSources(false)} />}
    </div>
  );
}

function Progress({ step }: { step: number }) {
  const normalized =
    step < FIRST_SCENE
      ? 1
      : step < REPORT
        ? 2 + (step - FIRST_SCENE)
        : step < FIRST_POST
          ? 5
          : 6 + (step - FIRST_POST);
  const max = 10;
  return (
    <div
      className="progress-wrap"
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={max}
      aria-valuenow={Math.min(normalized, max)}
      aria-valuetext={`演练进度 ${Math.min(normalized, max)} / ${max}`}
    >
      <span style={{ width: `${Math.min((normalized / max) * 100, 100)}%` }} />
    </div>
  );
}

function Welcome({ onStart }: { onStart: () => void }) {
  return (
    <section className="hero">
      <p className="eyebrow">先别急着投</p>
      <h1>把决定放到压力下，看一遍。</h1>
      <p className="hero-copy">
        这不是投资能力测试，也不给你买什么的答案。你会经历三个常见情境，
        看见一次结果与一个好理由之间的距离。
      </p>
      <div className="fact-row" aria-label="体验说明">
        <span>约 15 分钟</span>
        <span>3 个压力情境</span>
        <span>0 元真实资金</span>
      </div>
      <button
        className="primary hero-cta"
        type="button"
        onClick={onStart}
        data-testid="start"
      >
        开始一次演练
      </button>
      <p className="alpha-note">
        Alpha 教学原型 · 内容待专业审校 · 主要面向 18 岁以上学习者
      </p>
    </section>
  );
}

function Consent({
  consent,
  onConsent,
  onContinue,
}: {
  consent: boolean;
  onConsent: (value: boolean) => void;
  onContinue: () => void;
}) {
  return (
    <section>
      <p className="eyebrow">开始之前</p>
      <h1>先说清楚边界。</h1>
      <div className="notice-grid">
        <article className="notice-card">
          <span>01</span>
          <h2>教学模拟</h2>
          <p>不推荐任何证券、基金或其他金融产品，也不替代适当性评估。</p>
        </article>
        <article className="notice-card">
          <span>02</span>
          <h2>不是预测</h2>
          <p>人物、数字和压力路径用于教学；历史或模拟结果不代表未来。</p>
        </article>
        <article className="notice-card">
          <span>03</span>
          <h2>默认只存本机</h2>
          <p>无需注册。当前版本不会把作答发送到分析服务。</p>
        </article>
      </div>
      <label className="consent-row">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => onConsent(event.target.checked)}
          data-testid="consent-analytics"
        />
        <span>
          允许在本机保存匿名体验偏好（当前不会上传，拒绝也能完整体验）
        </span>
      </label>
      <button
        type="button"
        className="primary"
        onClick={onContinue}
        data-testid="decline-analytics"
      >
        我明白，进入演练
      </button>
    </section>
  );
}

function Assessment({
  question,
  saved,
  onSubmit,
}: {
  question: AssessmentQuestion;
  saved?: AssessmentAnswer;
  onSubmit: (answer: AssessmentAnswer) => void;
}) {
  const [actionId, setActionId] = useState(saved?.actionId ?? "");
  const [reasonId, setReasonId] = useState(saved?.reasonId ?? "");
  const [confidence, setConfidence] = useState(saved?.confidence ?? 50);
  const ready = actionId && reasonId;

  return (
    <section>
      <p className="eyebrow">{question.eyebrow}</p>
      <h1>{question.title}</h1>
      <div className="context-card">
        <p>{question.context}</p>
      </div>
      <ChoiceGroup
        legend="你现在会怎么做？"
        choices={question.actions}
        value={actionId}
        onChange={setActionId}
        testPrefix="action"
      />
      <ChoiceGroup
        legend="最接近你的理由是？"
        choices={question.reasons}
        value={reasonId}
        onChange={setReasonId}
        testPrefix="reason"
      />
      <fieldset className="confidence">
        <legend>你对这个判断有多确定？</legend>
        <div className="confidence-options">
          {[0, 25, 50, 75, 100].map((value) => (
            <label key={value}>
              <input
                type="radio"
                name={`confidence-${question.id}`}
                value={value}
                checked={confidence === value}
                onChange={() => setConfidence(value)}
              />
              <span>
                {value === 0
                  ? "很不确定"
                  : value === 25
                    ? "不太确定"
                    : value === 50
                      ? "一半一半"
                      : value === 75
                        ? "比较确定"
                        : "很确定"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <button
        className="primary"
        type="button"
        disabled={!ready}
        onClick={() =>
          ready && onSubmit({ actionId, reasonId, confidence })
        }
      >
        锁定本题判断
      </button>
    </section>
  );
}

function ChoiceGroup({
  legend,
  choices,
  value,
  onChange,
  testPrefix,
  disabled = false,
}: {
  legend: string;
  choices: { id: string; title: string; detail?: string }[];
  value: string;
  onChange: (id: string) => void;
  testPrefix: string;
  disabled?: boolean;
}) {
  return (
    <fieldset className="choice-fieldset" disabled={disabled}>
      <legend>{legend}</legend>
      <div className="choice-list">
        {choices.map((choice) => (
          <label
            className={`choice-card ${value === choice.id ? "selected" : ""}`}
            key={choice.id}
            data-testid={`${testPrefix}-${choice.id}`}
          >
            <input
              type="radio"
              name={`${testPrefix}-${legend}`}
              checked={value === choice.id}
              onChange={() => onChange(choice.id)}
            />
            <span className="choice-indicator" aria-hidden="true" />
            <span>
              <strong>{choice.title}</strong>
              {choice.detail && <small>{choice.detail}</small>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Readiness({
  values,
  onSubmit,
}: {
  values: Record<string, string>;
  onSubmit: (values: Record<string, string>) => void;
}) {
  const [answers, setAnswers] = useState(values);
  const complete = readinessQuestions.every((question) => answers[question.id]);
  return (
    <section>
      <p className="eyebrow">投资前检查</p>
      <h1>先确认约束，不给你发“通过证”。</h1>
      <p className="lead">
        只使用区间和月数，不收集姓名、账户、精确收入或真实持仓。
      </p>
      <div className="readiness-list">
        {readinessQuestions.map((question, index) => (
          <fieldset key={question.id}>
            <legend>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {question.title}
            </legend>
            <div className="pill-options">
              {question.options.map((option) => (
                <label key={option}>
                  <input
                    type="radio"
                    name={question.id}
                    checked={answers[question.id] === option}
                    onChange={() =>
                      setAnswers((current) => ({
                        ...current,
                        [question.id]: option,
                      }))
                    }
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <button
        className="primary"
        type="button"
        disabled={!complete}
        onClick={() => complete && onSubmit(answers)}
      >
        查看逐项检查
      </button>
    </section>
  );
}

function ReadinessSummary({
  values,
  onContinue,
}: {
  values: Record<string, string>;
  onContinue: () => void;
}) {
  const states = readinessQuestions.map((question) => {
    const answer = values[question.id];
    const uncertain =
      answer?.includes("不确定") ||
      answer === "还没想清楚" ||
      answer === "还没有规则";
    const constraint =
      answer?.includes("不足") ||
      answer?.includes("中断") ||
      answer?.includes("3 年内") ||
      answer?.includes("涨跌");
    return {
      question: question.title,
      answer,
      state: uncertain ? "尚未确认" : constraint ? "存在约束" : "已有信息",
    };
  });
  return (
    <section>
      <p className="eyebrow">投资前检查 · 结果</p>
      <h1>没有总分，只有待核对事项。</h1>
      <p className="lead">
        “已有信息”不等于适合投资；它只表示你没有跳过这个问题。
      </p>
      <div className="summary-list">
        {states.map((item) => (
          <article className="summary-item" key={item.question}>
            <span className={`status status-${item.state}`}>{item.state}</span>
            <div>
              <h2>{item.question}</h2>
              <p>{item.answer}</p>
            </div>
          </article>
        ))}
      </div>
      <button className="primary" type="button" onClick={onContinue}>
        带着这些约束进入第一幕
      </button>
    </section>
  );
}

function ScenePage({
  scene,
  decision,
  onSave,
  onContinue,
}: {
  scene: Scene;
  decision?: LockedDecision;
  onSave: (decision: LockedDecision) => void;
  onContinue: () => void;
}) {
  const [inspectedIds, setInspectedIds] = useState<string[]>(
    decision?.inspectedIds ?? [],
  );
  const [actionId, setActionId] = useState(decision?.actionId ?? "");
  const [reasonId, setReasonId] = useState(decision?.reasonId ?? "");
  const [showConfirm, setShowConfirm] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const locked = Boolean(decision);
  const revealed = decision?.revealedPressureIds ?? [];
  const basis = decision ? basisCopy(decisionBasis(scene, decision)) : null;

  const toggleInfo = (id: string) => {
    setInspectedIds((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= scene.inspectLimit) return current;
      return [...current, id];
    });
  };

  const lockDecision = () => {
    if (!actionId || !reasonId) return;
    onSave({
      sceneId: scene.id,
      actionId,
      reasonId,
      inspectedIds,
      revealedPressureIds: [],
    });
    setShowConfirm(false);
  };

  const reveal = (id: string) => {
    if (!decision) return;
    const selected = pressureCoverage(id, scene.pressures);
    onSave({
      ...decision,
      revealedPressureIds: selected.map((pressure) => pressure.id),
    });
    requestAnimationFrame(() => feedbackRef.current?.focus());
  };

  return (
    <section>
      <div className="scene-heading">
        <p className="eyebrow">{scene.eyebrow}</p>
        <span>{scene.index}/3</span>
      </div>
      <h1>{scene.title}</h1>
      <p className="lead">{scene.prompt}</p>
      <div className="brief-grid">
        {scene.brief.map((item) => (
          <div key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </div>
        ))}
      </div>

      {!locked && (
        <>
          <fieldset className="info-picker">
            <legend>
              先查看最多 {scene.inspectLimit} 项信息
              <small>
                已选择 {inspectedIds.length}/{scene.inspectLimit}
              </small>
            </legend>
            <div className="info-grid">
              {scene.inspectables.map((item) => (
                <label
                  key={item.id}
                  className={
                    inspectedIds.includes(item.id) ? "info-card selected" : "info-card"
                  }
                >
                  <input
                    type="checkbox"
                    checked={inspectedIds.includes(item.id)}
                    disabled={
                      !inspectedIds.includes(item.id) &&
                      inspectedIds.length >= scene.inspectLimit
                    }
                    onChange={() => toggleInfo(item.id)}
                  />
                  <strong>{item.label}</strong>
                  {inspectedIds.includes(item.id) && <span>{item.value}</span>}
                </label>
              ))}
            </div>
          </fieldset>
          <ChoiceGroup
            legend="你现在怎么做？"
            choices={scene.actions}
            value={actionId}
            onChange={setActionId}
            testPrefix="action"
          />
          <ChoiceGroup
            legend="最接近你的理由是？"
            choices={scene.reasons}
            value={reasonId}
            onChange={setReasonId}
            testPrefix="reason"
          />
          {!showConfirm ? (
            <button
              type="button"
              className="primary"
              disabled={!actionId || !reasonId}
              onClick={() => setShowConfirm(true)}
              data-testid="lock-decision"
            >
              检查并锁定
            </button>
          ) : (
            <div className="lock-confirm" role="alert">
              <p>
                你选择：
                <strong>{choiceTitle(scene.actions, actionId)}</strong>，因为
                <strong>{choiceTitle(scene.reasons, reasonId)}</strong>。
              </p>
              <div>
                <button type="button" onClick={() => setShowConfirm(false)}>
                  再想想
                </button>
                <button type="button" className="primary" onClick={lockDecision}>
                  锁定，看看它在哪会失效
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {locked && revealed.length === 0 && (
        <PressureDeck scene={scene} onReveal={reveal} />
      )}

      {locked && revealed.length > 0 && basis && (
        <div className="feedback" ref={feedbackRef} tabIndex={-1}>
          <p className="eyebrow">压力揭示</p>
          <h2>一次结果，不能反推当时的理由。</h2>
          <div className="revealed-grid" aria-live="polite">
            {revealed.map((id) => {
              const pressure = scene.pressures.find((item) => item.id === id)!;
              return <PressureCard key={id} pressure={pressure} open />;
            })}
          </div>
          <details className="more-paths">
            <summary>看看还有哪些未展示条件</summary>
            <div className="revealed-grid">
              {scene.pressures
                .filter((pressure) => !revealed.includes(pressure.id))
                .map((pressure) => (
                  <PressureCard key={pressure.id} pressure={pressure} open />
                ))}
            </div>
          </details>
          <p className="path-note">
            这些是检查脆弱性的示例，不是预测，也不表示发生概率相同。
          </p>
          <div className="basis-outcome">
            <article data-testid="decision-basis">
              <span aria-hidden="true">≡</span>
              <h3>你的决策依据</h3>
              <strong>{basis.heading}</strong>
              {basis.sound.length > 0 && (
                <ul>
                  {basis.sound.map((item) => (
                    <li key={item}>已覆盖：{item}</li>
                  ))}
                </ul>
              )}
              {basis.gaps.length > 0 && (
                <ul>
                  {basis.gaps.map((item) => (
                    <li key={item}>仍需核对：{item}</li>
                  ))}
                </ul>
              )}
            </article>
            <article data-testid="scenario-outcome">
              <span aria-hidden="true">↳</span>
              <h3>示例路径的结果</h3>
              <p>
                三条路径里既可能出现短期顺利，也可能出现目标受压。它们不会改变你锁定时使用了哪些信息。
              </p>
              <p>
                示例里既有顺利也有受压；无论哪一种，都不能替代对目标与约束的检查。
              </p>
            </article>
          </div>
          <aside className="takeaway">
            <span>带走一条防线</span>
            <p>{scene.takeaway}</p>
          </aside>
          <button className="primary" type="button" onClick={onContinue}>
            带着这条防线继续
          </button>
        </div>
      )}
    </section>
  );
}

function PressureDeck({
  scene,
  onReveal,
}: {
  scene: Scene;
  onReveal: (id: string) => void;
}) {
  return (
    <section className="pressure-section">
      <p className="eyebrow">选择一张压力卡</p>
      <h2>你先揭开一张，系统会补齐另外两类压力。</h2>
      <p>
        这样可以避免只看一种有利未来。未翻开的卡片稍后也能查看。
      </p>
      <div className="pressure-deck">
        {scene.pressures.map((pressure, index) => (
          <button
            type="button"
            className="pressure-card covered"
            key={pressure.id}
            onClick={() => onReveal(pressure.id)}
            aria-label={`揭开情境 ${String(index + 1).padStart(2, "0")}：${pressure.label}`}
            data-testid={`pressure-card-${pressure.id}`}
          >
            <span>情境 {String(index + 1).padStart(2, "0")}</span>
            <strong>{pressure.label}</strong>
            <small>揭开看看</small>
          </button>
        ))}
      </div>
    </section>
  );
}

function PressureCard({
  pressure,
  open,
}: {
  pressure: Scene["pressures"][number];
  open: boolean;
}) {
  return (
    <article className="pressure-card open" aria-expanded={open}>
      <span>{pressure.label}</span>
      <h3>{pressure.title}</h3>
      <dl>
        <div>
          <dt>发生了什么</dt>
          <dd>{pressure.event}</dd>
        </div>
        <div>
          <dt>哪个约束变化</dt>
          <dd>{pressure.changed}</dd>
        </div>
        <div>
          <dt>方案受到什么影响</dt>
          <dd>{pressure.impact}</dd>
        </div>
      </dl>
      <small>{pressure.boundary}</small>
    </article>
  );
}

function Report({
  session,
  onContinue,
}: {
  session: Session;
  onContinue: () => void;
}) {
  const cards = deriveEvidenceCards(scenes, session.decisions);
  const inspected = scenes.flatMap((scene) => {
    const ids = session.decisions[scene.id]?.inspectedIds ?? [];
    return ids.map(
      (id) => scene.inspectables.find((item) => item.id === id)?.label ?? id,
    );
  });
  return (
    <section>
      <p className="eyebrow">本局报告</p>
      <h1>不是能力分，是你留下的证据。</h1>
      <p className="lead">
        以下只描述本局选择，不代表人格、真实风险偏好或产品适配结果。
      </p>
      <article className="report-block">
        <h2>你主动检查过的约束</h2>
        <div className="tag-cloud">
          {[...new Set(inspected)].map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </article>
      <div className="evidence-cards">
        {cards.length > 0 ? (
          cards.map((card) => (
            <article key={card.id} data-testid="report-pattern">
              <span className="status">本局行为模式</span>
              <h2>{card.title}</h2>
              <h3>触发证据</h3>
              <ul>
                {card.evidence.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {card.counterEvidence.length > 0 && (
                <>
                  <h3>相反证据也要保留</h3>
                  <ul>
                    {card.counterEvidence.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              )}
              <p>{card.consequence}</p>
              <aside>
                <strong>下一次只核对一件事</strong>
                <p>{card.nextCheck}</p>
              </aside>
            </article>
          ))
        ) : (
          <article>
            <span className="status">证据不足</span>
            <h2>本局还不足以归纳稳定行为模式</h2>
            <p>
              这不是“没有问题”，只是三个情境没有提供至少两条独立证据。我们不会为了生成画像而硬凑结论。
            </p>
          </article>
        )}
      </div>
      <div className="boundary-strip">
        非人格测试 · 非风险等级 · 非投资建议 · 不跨局形成用户档案
      </div>
      <button className="primary" type="button" onClick={onContinue}>
        用新情境检验是否真的会用
      </button>
    </section>
  );
}

function LearningMap({
  session,
  onReset,
}: {
  session: Session;
  onReset: () => void;
}) {
  const topics = learningTopics(scenes, session.decisions);
  const calibration = useMemo(() => {
    const score = (questions: AssessmentQuestion[], answers: Record<string, AssessmentAnswer>) =>
      questions.filter(
        (question) =>
          answers[question.id]?.actionId === question.bestAction &&
          answers[question.id]?.reasonId === question.bestReason,
      ).length;
    return {
      pre: score(preQuestions, session.preAnswers),
      post: score(postQuestions, session.postAnswers),
    };
  }, [session]);

  return (
    <section>
      <p className="eyebrow">学习地图</p>
      <h1>演练结束，学习才刚开始。</h1>
      <div className="calibration">
        <div>
          <span>前测规则使用</span>
          <strong>{calibration.pre}/3</strong>
        </div>
        <div>
          <span>后测与迁移</span>
          <strong>{calibration.post}/4</strong>
        </div>
        <p>
          这不是投资能力分，只表示你在本组教学题里是否同时使用了行动与理由规则。
        </p>
      </div>
      <ol className="learning-map">
        {topics.map((topic, index) => (
          <li key={topic.id}>
            <span>{String(index + 1).padStart(2, "0")}</span>
            <div>
              <h2>{topic.title}</h2>
              <p>{topic.status}</p>
            </div>
          </li>
        ))}
      </ol>
      <aside className="takeaway final">
        <span>下单前五问</span>
        <ol>
          <li>这笔钱何时要用？</li>
          <li>亏损会不会破坏生活和目标？</li>
          <li>债务、费用与集中风险看清了吗？</li>
          <li>现在行动来自计划，还是涨跌与催促？</li>
          <li>如果未来不同，这个决定会在哪里失效？</li>
        </ol>
      </aside>
      <button type="button" className="primary" onClick={onReset}>
        清除本局，重新演练
      </button>
    </section>
  );
}

function Sources({ onClose }: { onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="presentation">
      <section
        className="sources-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sources-title"
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="关闭来源与边界"
          autoFocus
        >
          ×
        </button>
        <p className="eyebrow">内容版本 {CONTENT_VERSION}</p>
        <h1 id="sources-title">来源、假设与边界</h1>
        <div className="boundary-strip">
          本站为 Alpha 教学原型，内容待专业金融教育与法律审查，不用于真实投资决策。
        </div>
        <ul className="source-list" data-testid="sources">
          {claims.map((claim) => (
            <li key={claim.id}>
              <a href={claim.url} target="_blank" rel="noreferrer">
                {claim.title}
              </a>
              <span>
                {claim.source} · 当前版本复核 {claim.reviewed}
              </span>
            </li>
          ))}
        </ul>
        <h2>完整边界</h2>
        <p>
          本体验不提供具体证券、基金、买卖时点、仓位比例或收益预测，不构成投资建议，也不替代持牌机构的适当性评估。所有人物、金额、压力路径和结果均为教学设定。
        </p>
        <button type="button" className="primary" onClick={onClose}>
          返回演练
        </button>
      </section>
    </div>
  );
}

export default App;
