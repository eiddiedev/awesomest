import {
  availableComputeGw,
  availableTalent,
  burn,
  type CompanyCultureId,
  type CompanyStrategyId,
  type CustomerSegmentId,
  canPickEventChoice,
  canStartModelTraining,
  canStartResearch,
  companyCultures,
  companyModifiers,
  companyStrategies,
  computeLease,
  customerSegments,
  dateLabel,
  daysLeft,
  deadline,
  defaultModelConfig,
  dollars,
  effectiveTechCost,
  effectiveTechDays,
  evaluateCurrentMarket,
  FORCED_REORG_COST,
  FORCED_REORG_SENTIMENT,
  formatEventText,
  formatGw,
  getSentimentTier,
  hireTalentCost,
  inferenceComputeGw,
  inferenceDiscountRatio,
  inferenceTechDiscounts,
  isInferenceOverloaded,
  type MarketSnapshot,
  MODEL_TIER_SPECS,
  type ModelTrainingConfig,
  marketRank,
  modelRank,
  monthLabel,
  monthlyCosts,
  monthlyRevenue,
  PRICE_MAX,
  PRICE_MIN,
  PRICE_STEP,
  researchStatus,
  runway,
  type Startup,
  summarizeModifiers,
  type TechTrack,
  TRAINING_LIMITS,
  techTrainingBonuses,
  techTree,
} from '../game/simulation/startup'
import { papers } from '../game/world/papers'
import { silk } from './displays'
import { esc, icon } from './interface'
import { officeApps } from './officeApps'
import { research } from './research'
import './styles/startup.css'

export type MarketTabId = 'overview' | CustomerSegmentId

export type View =
  | 'new-model'
  | 'release'
  | 'tech'
  | 'market'
  | 'company'
  | 'event'
  | 'outcome'
  | 'desktop'
  | 'papers'
  | 'bankrupt'

const closeButton = `<button class="dismiss" aria-label="关闭" data-office="close">${icon('close')}</button>`
const row = (label: string, value: string) =>
  `<div class="ledger-line"><span>${label}</span><b>${value}</b></div>`

function finance(state: Startup) {
  const compute = state.compute === 'none' ? 0 : computeLease.price
  return `<small>剩余现金 · 美元</small>
    <strong class="balance">$${state.cash.toLocaleString('en-US')}</strong>
    <p>按固定开支，还能维持 ${runway(state)} 个月。</p>
    ${row('每月营收', dollars(monthlyRevenue(state)))}
    ${row('每月房租', dollars(monthlyCosts.rent))}
    ${row('人员开支', dollars(monthlyCosts.payroll))}
    ${row(compute ? '算力支出（已付）' : '算力支出', dollars(compute))}
    ${row('本月固定支出', dollars(burn + compute))}`
}

function desktop(state: Startup, app: string, achievement: boolean) {
  const name = officeApps.find(([id]) => id === app)?.[1]
  const icons = officeApps
    .map(
      ([id, title, color, path]) => `
    <button data-office="${id}"><span style="--tint:${color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg></span>${title}</button>`,
    )
    .join('')
  const content =
    app === 'finance'
      ? finance(state)
      : app === 'mail'
        ? `<small>中关谷物业　·　${monthLabel(state.date)}</small><h3>本月租金通知</h3>
   <p>${esc(state.company)}，您好！</p><p>本月办公室租金为 10 万美元，按日从公司账户扣除。请留足余额。</p>`
        : ''
  return `<section class="workstation" aria-label="电脑桌面">
    <header><b>${esc(state.company)}</b><time>${monthLabel(state.date)}</time>${closeButton}</header>
    <main>${app === 'research' ? research(state, achievement) : name ? `<article class="app-window"><header><h2>${name}</h2><button data-office="home">返回桌面</button></header>${content}</article>` : `<div class="launchers">${icons}</div>`}</main>
  </section>`
}

function renderModelPreviewHtml(state: Startup, config: ModelTrainingConfig) {
  const check = canStartModelTraining(state, config)
  const est = check.estimate
  const nextScore = state.score + est.scoreGain
  const nextRank =
    state.market.competitors.filter((r) => r.id !== 'others' && r.score >= nextScore).length + 1
  const rankDelta = modelRank(state) - nextRank
  const rankHint =
    rankDelta > 0 ? `预计升至 #${nextRank}（+${rankDelta}位）` : `预计保持 #${nextRank}`

  const spec = MODEL_TIER_SPECS[est.tier]
  return `<div class="train-preview-head">
      <span class="train-scale-tag">${est.tag}</span>
      <strong>${esc(state.company)} v${state.version + 1}</strong>
    </div>
    <div class="train-score-hero">
      <small>Scaling Law 预期评测涨幅</small>
      <div class="train-score-val"><b>+${est.scoreGain} 分</b><span>${state.score} → ${nextScore} 分 · ${rankHint}</span></div>
    </div>
    <div class="train-metrics">
      <div><small>训练周期</small><strong>${est.totalDays} 天</strong></div>
      <div><small>每日烧钱</small><strong class="warn">${dollars(est.dailyCost)} / 天</strong></div>
      <div><small>预计总耗资</small><strong>${dollars(est.totalCost)}</strong></div>
      <div><small>占用资源</small><strong>${formatGw(est.gw)} · ${est.talent} 人</strong></div>
    </div>
    <div class="train-release-preview">
      <div><span>推理能耗</span><b>${spec.inferenceGwPerBToken} GW / B Token</b></div>
      <div><span>开源双轨</span><b class="pos">舆论 +10 · 社区自部署 + 官方 API</b></div>
      <div><span>闭源独占</span><b class="gold">默认 $${spec.defaultPricePerM}/M · 100% API 持续营收</b></div>
    </div>
    <p class="train-note">发布后将作为新成员加入市场多模型产品线（不覆盖旧模型），可在市场面板独立调价与上下架。</p>
    <button class="tech-start train-launch-btn" data-office="train-start" ${check.ok ? '' : 'disabled'}>
      ${check.ok ? `启动训练 · ${esc(state.company)} v${state.version + 1}` : check.reason}
    </button>`
}

export function updateModelPreview(host: HTMLElement, state: Startup, config: ModelTrainingConfig) {
  const preview = host.querySelector<HTMLElement>('.train-preview')
  if (preview) preview.innerHTML = renderModelPreviewHtml(state, config)
  const gwVal = host.querySelector<HTMLElement>('[data-slider-val="gw"]')
  if (gwVal) gwVal.textContent = formatGw(config.gw)
  const talentVal = host.querySelector<HTMLElement>('[data-slider-val="talent"]')
  if (talentVal) talentVal.textContent = `${config.talent} 人`
  const costVal = host.querySelector<HTMLElement>('[data-slider-val="dailyCost"]')
  if (costVal) costVal.textContent = `${dollars(config.dailyCost)} / 天`
}

function newModelCard(state: Startup, draft?: ModelTrainingConfig | null) {
  const config = draft ?? defaultModelConfig(state)
  const nextVer = state.version + 1
  const availGw = availableComputeGw(state)
  const availTalent = availableTalent(state)
  const maxGw = Math.max(TRAINING_LIMITS.minGw, availGw)
  const maxTalent = Math.max(TRAINING_LIMITS.minTalent, availTalent)

  const masteredTechs = techTree.filter((t) => state.completedResearch.includes(t.id))
  const techListHtml = masteredTechs.length
    ? masteredTechs
        .map((node) => {
          const equipped = config.techIds.includes(node.id)
          const bonus = techTrainingBonuses[node.id]?.summary ?? ''
          return `<button class="train-tech-chip ${equipped ? 'equipped' : ''}" data-office="model-tech-${node.id}" aria-pressed="${equipped}">
            <div class="train-tech-top">
              <span class="train-tech-check">${equipped ? '✓' : '+'}</span>
              <strong>${node.code} ${node.name}</strong>
            </div>
            <small>${bonus}</small>
          </button>`
        })
        .join('')
    : `<div class="train-tech-empty">
        <span>尚未掌握前沿科技 — 科技树技术可大幅提升评测分或缩减耗时</span>
        <button class="train-go-tech" data-office="tech">前往科技树</button>
      </div>`

  return `<section class="slice-modal slice-train" role="dialog" aria-label="新建模型">
    <header>
      <div>
        <small>Scaling Law 自由配比 · 现金 ${dollars(state.cash)} · 可用算力 ${formatGw(availGw)} · 可用人才 ${availTalent} 人</small>
        <h2>研发 ${esc(state.company)} v${nextVer}</h2>
      </div>
      ${closeButton}
    </header>
    <div class="train-layout">
      <div class="train-controls">
        <div class="train-sliders">
          <label class="train-slider-row">
            <div class="train-slider-head">
              <span>投入算力（训练期间占用）</span>
              <b data-slider-val="gw">${formatGw(config.gw)}</b>
            </div>
            <input type="range" data-model-slider="gw" min="${TRAINING_LIMITS.minGw}" max="${maxGw}" step="${TRAINING_LIMITS.stepGw}" value="${Math.min(config.gw, maxGw)}" ${availGw < TRAINING_LIMITS.minGw ? 'disabled' : ''}>
            <div class="train-slider-bounds"><span>${formatGw(TRAINING_LIMITS.minGw)}</span><span>可用上限 ${formatGw(availGw)}</span></div>
          </label>
          <label class="train-slider-row">
            <div class="train-slider-head">
              <span>投入核心人才（训练期间占用）</span>
              <b data-slider-val="talent">${config.talent} 人</b>
            </div>
            <input type="range" data-model-slider="talent" min="${TRAINING_LIMITS.minTalent}" max="${maxTalent}" step="1" value="${Math.min(config.talent, maxTalent)}" ${availTalent < TRAINING_LIMITS.minTalent ? 'disabled' : ''}>
            <div class="train-slider-bounds"><span>1 人</span><span>可用上限 ${availTalent} 人</span></div>
          </label>
          <label class="train-slider-row">
            <div class="train-slider-head">
              <span>每日烧钱预算（按日扣除）</span>
              <b data-slider-val="dailyCost">${dollars(config.dailyCost)} / 天</b>
            </div>
            <input type="range" data-model-slider="dailyCost" min="${TRAINING_LIMITS.minDailyCost}" max="${TRAINING_LIMITS.maxDailyCost}" step="${TRAINING_LIMITS.stepDailyCost}" value="${config.dailyCost}">
            <div class="train-slider-bounds"><span>${dollars(TRAINING_LIMITS.minDailyCost)} / 天</span><span>${dollars(TRAINING_LIMITS.maxDailyCost)} / 天</span></div>
          </label>
        </div>
        <div class="train-tech-section">
          <div class="train-tech-head">
            <h3>搭载前沿科技（已掌握 ${masteredTechs.length} 项）</h3>
            <span>已选 ${config.techIds.filter((id) => state.completedResearch.includes(id)).length} 项</span>
          </div>
          <div class="train-tech-grid">${techListHtml}</div>
        </div>
      </div>
      <aside class="train-preview">${renderModelPreviewHtml(state, config)}</aside>
    </div>
  </section>`
}

function releaseCard(state: Startup) {
  const rel = state.pendingRelease
  if (!rel) return ''
  const rankDelta = rel.prevRank - rel.nextRank
  const rankNote =
    rankDelta > 0
      ? `第 ${rel.prevRank} 名 → 第 ${rel.nextRank} 名（上升 ${rankDelta} 位）`
      : `保持第 ${rel.nextRank} 名`
  const equippedTags = rel.techIds.length
    ? `<div class="release-techs"><span>搭载技术</span>${rel.techIds
        .map((id) => {
          const t = techTree.find((n) => n.id === id)
          return `<em>${t ? `${t.code} ${t.name}` : id}</em>`
        })
        .join('')}</div>`
    : ''
  const spec = MODEL_TIER_SPECS[rel.tier]
  return `<section class="slice-modal slice-release" role="dialog" aria-label="发布模型">
    <header>
      <div>
        <small>训练完成 · ${dateLabel(state.date)} · 算力与人才已释放</small>
        <h2>${esc(rel.name)}（${rel.tag}）准备发布</h2>
      </div>
    </header>
    ${equippedTags}
    <div class="slice-score-row">
      <div><small>模型评测</small><strong>${rel.prevScore} → ${rel.nextScore} 分</strong></div>
      <div><small>全球榜单</small><strong>${rankNote}</strong></div>
      <div><small>推理能耗</small><strong>${spec.inferenceGwPerBToken} GW / B</strong></div>
    </div>
    <p class="slice-prompt">选择本次发布路线（发布后不可逆，将新增至公司模型产品线）：</p>
    <div class="slice-choices">
      <button class="slice-choice open" data-office="release-open">
        <strong>开源权重</strong>
        <p>向全网公开模型权重，形成社区自部署生态（计入市占 · 不耗算力），同时开放官方托管 API 自由定价。</p>
        <b>舆论 +10（热搜 20 天）· 自部署转化上限 ${Math.round(spec.selfHostCap * 100)}%</b>
      </button>
      <button class="slice-choice closed" data-office="release-closed">
        <strong>闭源独占 API</strong>
        <p>独家运营官方 API，100% 流量由我方承接并持续变现（允许拉至 $0/M 免费暴力拉流）。</p>
        <b>默认定价 $${spec.defaultPricePerM}/M · 舆论 +4（首发热度）</b>
      </button>
    </div>
  </section>`
}

const techGlyphs: Record<string, string> = {
  nsa: 'M2 12q10-8 20 0-10 8-20 0ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  moba: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6ZM10 7h4M10 17h4',
  mhc: 'M4 6c5 0 5 12 10 12s5-12 6-12M4 18c5 0 5-12 10-12s5 12 6 12',
  engram: 'M4 5h16v14H4ZM4 10h16M10 5v14M14 14h3',
  dapo: 'M4 19h16M6 15l4-5 4 3 4-7M15 6h3v3',
  ttrl: 'M20 11a8 8 0 1 0-2 6m2-12v6h-6M12 8v4l2.5 1.5',
  titans: 'M3 12h4l2.5-6 4 12 2.5-6H21',
  llada: 'M12 3v18M3 12h18M6 6l12 12M18 6 6 18',
  huginn: 'M7 12a3.5 3.5 0 1 1 5 3.1A3.5 3.5 0 1 1 17 12a3.5 3.5 0 1 1-5-3.1A3.5 3.5 0 1 1 7 12Z',
  rlm: 'M10 3h4v4h-4ZM12 7v3M12 10 6 15M12 10l6 5M4 15h4v4H4ZM16 15h4v4h-4Z',
}

const trackMeta: Record<TechTrack, { label: string; short: string }> = {
  architecture: { label: '底层架构与稀疏化', short: '架构稀疏' },
  rl: { label: '强化学习与后训练', short: '强化学习' },
  paradigm: { label: '推理、记忆与生成范式', short: '新范式' },
}

function techIcon(id: string) {
  const path = techGlyphs[id] ?? techGlyphs.nsa
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`
}

function techTreeCard(state: Startup, selectedTechId?: string | null) {
  const NODE_W = 276
  const NODE_H = 78
  const COL_GAP = 76
  const ROW_GAP = 11
  const PAD_X = 20
  const PAD_TOP = 42
  const PAD_BOTTOM = 12

  const colX = (col: number) => PAD_X + col * (NODE_W + COL_GAP)
  const rowY = (row: number) => PAD_TOP + row * (NODE_H + ROW_GAP)
  const canvasW = PAD_X * 2 + 3 * NODE_W + 2 * COL_GAP
  const canvasH = PAD_TOP + 5 * NODE_H + 4 * ROW_GAP + PAD_BOTTOM

  const eras = [
    { col: 0, tag: '时代 I · 2025 上半', title: '基础突破' },
    { col: 1, tag: '时代 II · 2025 下半', title: '深度演进' },
    { col: 2, tag: '时代 III · 2026 前沿', title: '终极范式' },
  ] as const

  const nodeById = (id: string) => techTree.find((t) => t.id === id)
  const selected =
    (selectedTechId ? nodeById(selectedTechId) : undefined) ??
    (state.activeResearch[0] ? nodeById(state.activeResearch[0].id) : undefined) ??
    techTree.find((t) => researchStatus(state, t.id) === 'available') ??
    techTree[0]!

  const completedCount = state.completedResearch.length
  const activeCount = state.activeResearch.length

  const eraBands = eras
    .map((era) => {
      const left = colX(era.col) - (era.col === 0 ? PAD_X : COL_GAP / 2)
      const width =
        era.col === 0
          ? NODE_W + PAD_X + COL_GAP / 2
          : era.col === 2
            ? NODE_W + PAD_X + COL_GAP / 2
            : NODE_W + COL_GAP
      return `<div class="civ-era" style="left:${left}px;width:${width}px">
        <div class="civ-era-head"><span>${era.tag}</span><b>${era.title}</b></div>
      </div>`
    })
    .join('')

  const edgePaths: string[] = []
  const edgePorts: string[] = []
  for (const dst of techTree) {
    for (const reqId of dst.requires) {
      const src = nodeById(reqId)
      if (!src) continue
      const x1 = colX(src.col) + NODE_W
      const y1 = rowY(src.row) + NODE_H / 2
      const x2 = colX(dst.col)
      const y2 = rowY(dst.row) + NODE_H / 2

      let d: string
      if (Math.abs(y1 - y2) < 1) {
        d = `M${x1} ${y1}H${x2}`
      } else {
        const turnX = x2 - COL_GAP * 0.45
        const r = Math.min(12, Math.abs(y2 - y1) / 2)
        const dir = y2 > y1 ? 1 : -1
        d = `M${x1} ${y1}H${turnX - r}Q${turnX} ${y1} ${turnX} ${y1 + dir * r}V${y2 - dir * r}Q${turnX} ${y2} ${turnX + r} ${y2}H${x2}`
      }

      const srcDone = state.completedResearch.includes(src.id)
      const dstDone = state.completedResearch.includes(dst.id)
      const dstActive = state.activeResearch.some((r) => r.id === dst.id)
      const focus = selected.id === src.id || selected.id === dst.id
      const cls = [
        'civ-edge',
        dstDone ? 'done' : srcDone && dstActive ? 'active' : srcDone ? 'lit' : 'locked',
        focus ? 'focus' : '',
      ]
        .filter(Boolean)
        .join(' ')

      edgePaths.push(`<path class="${cls}" d="${d}"/>`)
      edgePorts.push(
        `<circle class="${cls}" cx="${x1}" cy="${y1}" r="3.2"/><circle class="${cls}" cx="${x2}" cy="${y2}" r="3.2"/>`,
      )
    }
  }

  const nodes = techTree
    .map((node) => {
      const status = researchStatus(state, node.id)
      const active = state.activeResearch.find((r) => r.id === node.id)
      const check = canStartResearch(state, node.id)
      const effCost = effectiveTechCost(state, node)
      const effDays = effectiveTechDays(state, node)
      const isSelected = selected.id === node.id
      const pct = active
        ? Math.min(100, Math.round((active.elapsedDays / active.totalDays) * 100))
        : 0
      const leftDays = active ? Math.max(0, active.totalDays - active.elapsedDays) : effDays

      const rightBadge =
        status === 'completed'
          ? '<span class="civ-pill done">✓ 已掌握</span>'
          : status === 'active'
            ? `<span class="civ-pill active">${pct}% · ${leftDays}天</span>`
            : status === 'available'
              ? `<span class="civ-pill ready">${effDays} 天</span>`
              : `<span class="civ-pill locked">${effDays} 天</span>`

      const bottomRight =
        status === 'available'
          ? `<button class="civ-quick-start" data-office="research-${node.id}" ${check.ok ? '' : 'disabled'}>${check.ok ? '立项' : check.reason}</button>`
          : status === 'active'
            ? `<span class="civ-inline-stat active">科研中</span>`
            : status === 'completed'
              ? `<span class="civ-inline-stat done">已解锁</span>`
              : `<span class="civ-inline-stat locked">未解锁</span>`

      return `<div class="civ-node ${status} ${isSelected ? 'selected' : ''}" data-track="${node.track}" data-office="tech-select-${node.id}" role="button" tabindex="0" aria-pressed="${isSelected}" style="left:${colX(node.col)}px;top:${rowY(node.row)}px;width:${NODE_W}px;height:${NODE_H}px">
        <div class="civ-medallion">${techIcon(node.id)}</div>
        <div class="civ-node-body">
          <div class="civ-node-top">
            <span class="civ-code">${node.code}</span>
            <strong>${node.name}</strong>
            ${rightBadge}
          </div>
          <div class="civ-node-sub">
            <span>${node.origin}</span>
            <em>${trackMeta[node.track].short}</em>
          </div>
          <div class="civ-node-bottom">
            <span class="civ-cost-line">${dollars(effCost)} · ${formatGw(node.gw)} · ${node.talent}人</span>
            ${bottomRight}
          </div>
        </div>
        ${status === 'active' ? `<div class="civ-node-bar"><div style="width:${pct}%"></div></div>` : ''}
      </div>`
    })
    .join('')

  const selStatus = researchStatus(state, selected.id)
  const selActive = state.activeResearch.find((r) => r.id === selected.id)
  const selCheck = canStartResearch(state, selected.id)
  const selEffCost = effectiveTechCost(state, selected)
  const selEffDays = effectiveTechDays(state, selected)
  const selPct = selActive
    ? Math.min(100, Math.round((selActive.elapsedDays / selActive.totalDays) * 100))
    : 0
  const selLeftDays = selActive
    ? Math.max(0, selActive.totalDays - selActive.elapsedDays)
    : selEffDays

  const selPrereqs = selected.requires.length
    ? selected.requires
        .map((reqId) => {
          const req = nodeById(reqId)
          const met = state.completedResearch.includes(reqId)
          return `<em class="${met ? 'met' : 'unmet'}">${met ? '✓' : '○'} ${req ? `${req.code} ${req.name}` : reqId}</em>`
        })
        .join('')
    : '<em class="met">起点技术 · 无需前置</em>'

  let inspectorAction = ''
  if (selStatus === 'completed') {
    inspectorAction = '<div class="civ-inspector-state done">✓ 技术已掌握 · 算力与人才已释放</div>'
  } else if (selStatus === 'active') {
    inspectorAction = `<div class="civ-inspector-progress">
      <div class="tech-progress"><div style="width:${selPct}%"></div></div>
      <span>科研中 ${selPct}% · 占用 ${formatGw(selected.gw)} · ${selected.talent} 人 · 剩 ${selLeftDays} 天</span>
    </div>`
  } else if (selStatus === 'locked') {
    inspectorAction = '<div class="civ-inspector-state locked">需先完成左侧前置技术以解锁</div>'
  } else {
    inspectorAction = `<button class="tech-start civ-inspector-btn" data-office="research-${selected.id}" ${selCheck.ok ? '' : 'disabled'}>
      ${selCheck.ok ? `启动科研 · ${selected.code}` : selCheck.reason}
    </button>`
  }

  return `<section class="slice-modal slice-tech civ-tech-modal" role="dialog" aria-label="前沿科技树">
    <header>
      <div>
        <small>2025–2026 前沿科技树 · 从左至右沿时代与前置依赖推进，研发期间占用算力与人才</small>
        <div class="tech-title-row">
          <h2>前沿科技树</h2>
          <span class="tech-summary-pill">已掌握 ${completedCount} / ${techTree.length}${activeCount > 0 ? ` · 科研中 ${activeCount}` : ''}</span>
        </div>
      </div>
      ${closeButton}
    </header>
    <div class="tech-pool">
      <span>现金 <b class="hud-cash">${dollars(state.cash)}</b></span>
      <span>可用算力 <b class="hud-gpu">${formatGw(availableComputeGw(state))} / ${formatGw(state.computeGw)}</b></span>
      <span>在线推理占 <b class="${isInferenceOverloaded(state) ? 'warn' : ''}">${formatGw(inferenceComputeGw(state))}${inferenceDiscountRatio(state) > 0 ? ` (-${Math.round(inferenceDiscountRatio(state) * 100)}%)` : ''}</b></span>
      <span>可用人才 <b class="hud-talent">${availableTalent(state)} / ${state.talent} 人</b></span>
      <div class="civ-legend" aria-label="技术路线图例">
        <span data-track="architecture"><i></i>${trackMeta.architecture.label}</span>
        <span data-track="rl"><i></i>${trackMeta.rl.label}</span>
        <span data-track="paradigm"><i></i>${trackMeta.paradigm.label}</span>
      </div>
    </div>
    <div class="civ-canvas-wrap">
      <div class="civ-canvas" style="width:${canvasW}px;height:${canvasH}px">
        ${eraBands}
        <svg class="civ-wires" viewBox="0 0 ${canvasW} ${canvasH}" aria-hidden="true">
          ${edgePaths.join('')}
          ${edgePorts.join('')}
        </svg>
        ${nodes}
      </div>
    </div>
    <footer class="civ-inspector" data-track="${selected.track}">
      <div class="civ-inspector-main">
        <div class="civ-medallion lg">${techIcon(selected.id)}</div>
        <div class="civ-inspector-text">
          <div class="civ-inspector-head">
            <span class="civ-code">${selected.code}</span>
            <strong>${selected.name}</strong>
            <span class="civ-inspector-meta">${selected.origin} · ${selected.category}</span>
          </div>
          <p>${selected.summary}${inferenceTechDiscounts[selected.id] ? `（掌握后永久降低在线推理算力占用 ${Math.round(inferenceTechDiscounts[selected.id]! * 100)}%）` : ''}</p>
          <div class="civ-inspector-prereqs"><span>前置</span>${selPrereqs}</div>
        </div>
      </div>
      <div class="civ-inspector-side">
        <div class="civ-inspector-costs">
          <span>${dollars(selEffCost)}</span>
          <span>占 ${formatGw(selected.gw)}</span>
          <span>占 ${selected.talent} 人</span>
          <span>${selEffDays} 天</span>
        </div>
        ${inspectorAction}
      </div>
    </footer>
  </section>`
}

const strategyEmblems: Record<CompanyStrategyId, string> = {
  open_ecosystem: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="3.2" fill="currentColor" fill-opacity="0.24"/>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.9 2.9M15.5 15.5l2.9 2.9M18.4 5.6l-2.9 2.9M8.5 15.5l-2.9 2.9"/>
    <circle cx="12" cy="2.6" r="1.3" fill="currentColor"/><circle cx="12" cy="21.4" r="1.3" fill="currentColor"/>
    <circle cx="2.6" cy="12" r="1.3" fill="currentColor"/><circle cx="21.4" cy="12" r="1.3" fill="currentColor"/>
  </svg>`,
  closed_frontier: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 2.5 20 6v5.8c0 5-3.4 8.5-8 10.2-4.6-1.7-8-5.2-8-10.2V6l8-3.5Z" fill="currentColor" fill-opacity="0.16"/>
    <path d="M12 7.2 14.4 11h-1.6v4.6h-1.6V11H9.6L12 7.2Z" fill="currentColor"/>
    <path d="M8.5 16.4h7"/>
  </svg>`,
  research_first: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <ellipse cx="12" cy="12" rx="9" ry="3.8"/>
    <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)"/>
    <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-60 12 12)"/>
    <polygon points="12,9.4 14.6,12 12,14.6 9.4,12" fill="currentColor"/>
  </svg>`,
  blitz_scale: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M13.5 2.5 5.5 13h5.2L9.5 21.5l9-11h-5.4l.4-8Z" fill="currentColor" fill-opacity="0.28"/>
    <path d="M4.2 6.8h3.3M3 10.2h2.2M18.6 14.2H21M17 17.6h2.8"/>
  </svg>`,
}

const cultureEmblems: Record<CompanyCultureId, string> = {
  hacker_flat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 2.5 20 7v10l-8 4.5L4 17V7l8-4.5Z" fill="currentColor" fill-opacity="0.14"/>
    <path d="m8 9.2 3.2 2.8L8 14.8M12.6 15h3.8"/>
  </svg>`,
  military_sprint: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M5 10.2 12 5l7 5.2M5 15l7-5.2L19 15M5 19.6 12 14.4l7 5.2"/>
    <polygon points="12,1.9 12.9,3.9 15,4.2 13.4,5.7 13.8,7.8 12,6.7 10.2,7.8 10.6,5.7 9,4.2 11.1,3.9" fill="currentColor" stroke="none"/>
  </svg>`,
  academic_open: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 7c-2.6-2-6-2.4-9-1v11.6c3-1.4 6.4-1 9 1 2.6-2 6-2.4 9-1V6c-3-1.4-6.4-1-9 1Z" fill="currentColor" fill-opacity="0.16"/>
    <path d="M12 7v11.6"/>
    <path d="M5.5 9.8h4M14.5 9.8h4M5.5 13h3.2M15.3 13h3.2"/>
  </svg>`,
  commercial_discipline: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 4v15.5M7 19.5h10M5.5 7.5h13"/>
    <path d="M5.5 7.5 3.2 13h4.6L5.5 7.5ZM18.5 7.5 16.2 13h4.6l-2.3-5.5Z" fill="currentColor" fill-opacity="0.22"/>
    <circle cx="12" cy="4" r="1.4" fill="currentColor"/>
  </svg>`,
}

const hoiFocusIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="12" cy="12" r="3.4" fill="currentColor" fill-opacity="0.28"/>
  <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/>
  <circle cx="12" cy="12" r="6.8" stroke-dasharray="2.4 2.4"/>
</svg>`

const hoiPortraitIcon = `<svg viewBox="0 0 48 56" fill="none" aria-hidden="true">
  <defs>
    <linearGradient id="hoi-bust" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#e6c882"/>
      <stop offset="100%" stop-color="#8b6b33"/>
    </linearGradient>
    <linearGradient id="hoi-coat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#3a4550"/>
      <stop offset="100%" stop-color="#171d23"/>
    </linearGradient>
  </defs>
  <rect width="48" height="56" fill="#182028"/>
  <path d="M0 44L24 30L48 44V56H0V44Z" fill="#12181f"/>
  <circle cx="24" cy="21" r="14" stroke="#c8a65c" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="2 3"/>
  <path d="M7 56c1.5-10 7.6-15.5 17-15.5S39.5 46 41 56H7Z" fill="url(#hoi-coat)" stroke="#5b6875" stroke-width="1"/>
  <path d="M20.5 40.8 24 48l3.5-7.2L24 42l-3.5-1.2Z" fill="#c8a65c"/>
  <circle cx="24" cy="23.5" r="8.2" fill="url(#hoi-bust)" stroke="#f0daa4" stroke-width="0.9"/>
  <path d="M16.5 21.5c1.5-4.8 13.5-4.8 15 0-2.4-2.2-12.6-2.2-15 0Z" fill="#232c35" opacity="0.68"/>
  <path d="M24 9 25.3 12h3.1l-2.5 1.8 1 3-2.9-1.9-2.9 1.9 1-3-2.5-1.8h3.1L24 9Z" fill="#e6c882" opacity="0.9"/>
</svg>`

const strategyShortNames: Record<CompanyStrategyId, string> = {
  open_ecosystem: '开源生态',
  closed_frontier: '闭源旗舰',
  research_first: '底层科研',
  blitz_scale: '闪电扩张',
}

const cultureShortNames: Record<CompanyCultureId, string> = {
  hacker_flat: '极客扁平',
  military_sprint: '战时冲刺',
  academic_open: '学术自由',
  commercial_discipline: '商业铁律',
}

function companyCard(state: Startup) {
  const activeStrategy = companyStrategies.find((s) => s.id === state.strategy)
  const activeCulture = companyCultures.find((c) => c.id === state.culture)
  const { positives, negatives } = summarizeModifiers(companyModifiers(state))
  const monogram = esc(state.company.trim().slice(0, 2).toUpperCase() || 'AI')

  // Market share ideology pie math from live market competitors
  const closeAi = state.market.competitors.find((c) => c.id === 'closeai')
  const gemini = state.market.competitors.find((c) => c.id === 'gemini')
  const antiHuman = state.market.competitors.find((c) => c.id === 'antihuman')
  const pShare = Math.round(state.share * 10) / 10
  const cShare = Math.round((closeAi?.share ?? 0) * 10) / 10
  const gShare = Math.round((gemini?.share ?? 0) * 10) / 10
  const aShare = Math.round((antiHuman?.share ?? 0) * 10) / 10
  const oShare = Math.max(0, Math.round((100 - pShare - cShare - gShare - aShare) * 10) / 10)
  const stop1 = pShare
  const stop2 = Math.round((stop1 + cShare) * 10) / 10
  const stop3 = Math.round((stop2 + gShare) * 10) / 10
  const stop4 = Math.round((stop3 + aShare) * 10) / 10
  const pieGradient = `conic-gradient(#d8b25a 0% ${stop1}%, #bd4d48 ${stop1}% ${stop2}%, #4a82b0 ${stop2}% ${stop3}%, #c98a4b ${stop3}% ${stop4}%, #465058 ${stop4}% 100%)`

  // National Focus bar (active research or call to action)
  const primaryResearch = state.activeResearch[0]
  const primaryNode = primaryResearch
    ? techTree.find((t) => t.id === primaryResearch.id)
    : undefined
  const focusPct = primaryResearch
    ? Math.min(100, Math.round((primaryResearch.elapsedDays / primaryResearch.totalDays) * 100))
    : 0
  const focusLeft = primaryResearch
    ? Math.max(0, primaryResearch.totalDays - primaryResearch.elapsedDays)
    : 0
  const extraResearch = Math.max(0, state.activeResearch.length - 1)

  const focusHtml =
    primaryResearch && primaryNode
      ? `<button class="hoi-focus-bar active" data-office="tech" aria-label="查看当前科研焦点">
          <div class="hoi-focus-emblem">${hoiFocusIcon}</div>
          <div class="hoi-focus-body">
            <div class="hoi-focus-top">
              <small>当前科研焦点${extraResearch > 0 ? ` · +${extraResearch} 项并行` : ''}</small>
              <span>${focusPct}% · 剩 ${focusLeft} 天</span>
            </div>
            <strong>${primaryNode.code} · ${primaryNode.name}</strong>
            <div class="hoi-focus-track"><div style="width:${focusPct}%"></div></div>
          </div>
        </button>`
      : `<button class="hoi-focus-bar empty" data-office="tech" aria-label="选择科研焦点">
          <div class="hoi-focus-emblem">${hoiFocusIcon}</div>
          <div class="hoi-focus-body">
            <div class="hoi-focus-top">
              <small>当前科研焦点 · 空缺</small>
              <span>已掌握 ${state.completedResearch.length}/${techTree.length}</span>
            </div>
            <strong>选择科研焦点 → 前往科技树</strong>
            <div class="hoi-focus-track"><div style="width:0%"></div></div>
          </div>
        </button>`

  // National Spirits slots (strategy, culture, mastered techs)
  const spiritSlots: string[] = []
  spiritSlots.push(
    activeStrategy
      ? `<div class="hoi-spirit-tile filled" title="战略：${activeStrategy.name}"><div class="hoi-spirit-ico">${strategyEmblems[activeStrategy.id]}</div><span>${strategyShortNames[activeStrategy.id]}</span></div>`
      : '<div class="hoi-spirit-tile empty" title="未任命公司战略"><span class="hoi-spirit-q">战略</span></div>',
  )
  spiritSlots.push(
    activeCulture
      ? `<div class="hoi-spirit-tile filled" title="文化：${activeCulture.name}"><div class="hoi-spirit-ico">${cultureEmblems[activeCulture.id]}</div><span>${cultureShortNames[activeCulture.id]}</span></div>`
      : '<div class="hoi-spirit-tile empty" title="未任命企业文化"><span class="hoi-spirit-q">文化</span></div>',
  )
  const mastered = state.completedResearch
    .map((id) => techTree.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
  const visibleTechs = mastered.slice(0, 3)
  for (const node of visibleTechs) {
    spiritSlots.push(
      `<div class="hoi-spirit-tile tech" title="已掌握科技：${node.code} ${node.name}"><div class="hoi-spirit-ico">${techIcon(node.id)}</div><span>${node.code}</span></div>`,
    )
  }
  const extraTechCount = mastered.length - visibleTechs.length
  if (extraTechCount > 0) {
    spiritSlots.push(
      `<div class="hoi-spirit-tile tech more" title="另有 ${extraTechCount} 项已掌握科技"><b>+${extraTechCount}</b><span>已掌握</span></div>`,
    )
  } else {
    while (spiritSlots.length < 5) {
      spiritSlots.push(
        '<div class="hoi-spirit-tile empty tech-slot" title="科技精神槽位"><span class="hoi-spirit-q">科技</span></div>',
      )
    }
  }

  const doctrineText =
    activeStrategy && activeCulture
      ? `${activeStrategy.name} · ${activeCulture.name}`
      : activeStrategy
        ? `${activeStrategy.name} · 文化未定`
        : activeCulture
          ? `战略未定 · ${activeCulture.name}`
          : '待确立执政纲领'

  const hirePrice = hireTalentCost(state)
  const sentTier = getSentimentTier(state.market.sentiment)
  const canHire = state.cash >= hirePrice

  const renderPolicyList = <T extends string>(
    list: readonly {
      id: T
      name: string
      tagline: string
      desc: string
      lines: readonly { text: string; positive: boolean }[]
    }[],
    selectedId: T | null,
    prefix: 'strategy' | 'culture',
    emblems: Record<T, string>,
    cooldownDays: number,
  ) =>
    list
      .map((item) => {
        const picked = selectedId === item.id
        const forced = !picked && cooldownDays > 0
        const disabled = forced && state.cash < FORCED_REORG_COST
        const tags = item.lines
          .map((l) => `<span class="hoi-mod-chip ${l.positive ? 'pos' : 'neg'}">${l.text}</span>`)
          .join('')
        return `<button class="hoi-policy ${picked ? 'selected' : ''}" data-office="${prefix}-${item.id}" aria-pressed="${picked}" ${disabled ? 'disabled' : ''}>
          <div class="hoi-policy-head">
            <div class="hoi-medallion">${emblems[item.id]}</div>
            <div class="hoi-policy-titles">
              <strong>${item.name}</strong>
              <small>${item.tagline}</small>
            </div>
            ${picked ? '<span class="hoi-active-stamp">已任命</span>' : forced ? `<span class="hoi-force-stamp" title="强行改组：-${dollars(FORCED_REORG_COST)} · 舆论 -${FORCED_REORG_SENTIMENT}">强行改组</span>` : ''}
          </div>
          <p>${item.desc}</p>
          <div class="hoi-policy-mods">${tags}</div>
        </button>`
      })
      .join('')

  const posHtml = positives.length
    ? positives
        .map(
          (m) =>
            `<div class="hoi-effect-row pos"><span>${m.label}</span><b>${m.valueText}</b></div>`,
        )
        .join('')
    : '<div class="hoi-empty">尚未生效任何正面修正（请在上方任命战略与文化）</div>'

  const negHtml = negatives.length
    ? negatives
        .map(
          (m) =>
            `<div class="hoi-effect-row neg"><span>${m.label}</span><b>${m.valueText}</b></div>`,
        )
        .join('')
    : '<div class="hoi-empty">当前无负面修正</div>'

  return `<section class="slice-modal slice-company" role="dialog" aria-label="公司面板">
    <header class="hoi-banner">
      <div class="hoi-identity">
        <div class="hoi-flag" aria-hidden="true">
          <div class="hoi-flag-inner">
            <span class="hoi-flag-bar top"></span>
            <b>${monogram}</b>
            <span class="hoi-flag-bar bottom"></span>
          </div>
        </div>
        <div class="hoi-portrait" aria-hidden="true">${hoiPortraitIcon}</div>
        <div class="hoi-title-block">
          <small>国家总部概览 · 中关谷 · ${dateLabel(state.date)}</small>
          <h2>${esc(state.company)}</h2>
          <div class="hoi-doctrine"><span>执政路线</span><b>${doctrineText}</b></div>
        </div>
      </div>
      <button class="hoi-close" aria-label="关闭" data-office="close">${icon('close')}</button>
    </header>

    <div class="hoi-overview-row">
      <div class="hoi-overview-left">
        <div class="hoi-pie-panel">
          <div class="hoi-pie-ring">
            <div class="hoi-pie" style="background:${pieGradient}" role="img" aria-label="市场占有率分布"></div>
          </div>
          <div class="hoi-pie-legend">
            <div class="hoi-legend-title">市场占有率格局</div>
            <div class="hoi-legend-row"><i style="background:#d8b25a"></i><span>${esc(state.company)}</span><b>${pShare}%</b></div>
            <div class="hoi-legend-row"><i style="background:#bd4d48"></i><span>CloseAI</span><b>${cShare}%</b></div>
            <div class="hoi-legend-row"><i style="background:#4a82b0"></i><span>双子座</span><b>${gShare}%</b></div>
            <div class="hoi-legend-row"><i style="background:#c98a4b"></i><span>AntiHuman</span><b>${aShare}%</b></div>
            <div class="hoi-legend-row"><i style="background:#465058"></i><span>其他</span><b>${oShare}%</b></div>
          </div>
        </div>
        <div class="hoi-kpi-strip">
          <div class="hoi-kpi"><small>模型榜</small><strong>#${modelRank(state)} · ${state.score}分</strong></div>
          <div class="hoi-kpi"><small>市占率</small><strong>${state.share}% (#${marketRank(state)})</strong></div>
          <div class="hoi-kpi"><small>现金</small><strong class="hud-cash">${dollars(state.cash)}</strong></div>
          <div class="hoi-kpi"><small>算力</small><strong class="hud-gpu">${formatGw(availableComputeGw(state))}/${formatGw(state.computeGw)}</strong></div>
          <div class="hoi-kpi"><small>人才</small><strong class="hud-talent">${availableTalent(state)}/${state.talent}人</strong></div>
          <div class="hoi-kpi"><small>倒计时</small><strong>${daysLeft(state)}天</strong></div>
        </div>
      </div>

      <div class="hoi-overview-right">
        ${focusHtml}
        <div class="hoi-spirits-panel">
          <div class="hoi-sub-label">公司精神 <span>已激活 ${Number(Boolean(activeStrategy)) + Number(Boolean(activeCulture)) + mastered.length} 项</span></div>
          <div class="hoi-spirits-row">${spiritSlots.join('')}</div>
        </div>
      </div>
    </div>

    <div class="hoi-laws-grid">
      <section class="hoi-section">
        <div class="hoi-section-head">
          <h3><span class="hoi-head-pip"></span>公司战略 · 纲领法案</h3>
          <span>${state.strategyCooldownDays > 0 ? `冷却剩 ${state.strategyCooldownDays} 天 · 强行改组 ${dollars(FORCED_REORG_COST)} / -${FORCED_REORG_SENTIMENT}舆论` : activeStrategy ? `当前：${activeStrategy.name} · 可免费切换` : '未任命 · 首次免费'}</span>
        </div>
        <div class="hoi-policy-grid">${renderPolicyList(companyStrategies, state.strategy, 'strategy', strategyEmblems, state.strategyCooldownDays)}</div>
      </section>
      <section class="hoi-section">
        <div class="hoi-section-head">
          <h3><span class="hoi-head-pip"></span>企业文化 · 组织体制</h3>
          <span>${state.cultureCooldownDays > 0 ? `冷却剩 ${state.cultureCooldownDays} 天 · 强行改组 ${dollars(FORCED_REORG_COST)} / -${FORCED_REORG_SENTIMENT}舆论` : activeCulture ? `当前：${activeCulture.name} · 可免费切换` : '未任命 · 首次免费'}</span>
        </div>
        <div class="hoi-policy-grid">${renderPolicyList(companyCultures, state.culture, 'culture', cultureEmblems, state.cultureCooldownDays)}</div>
      </section>
    </div>

    <footer class="hoi-bottom-bar">
      <div class="hoi-ledger-box pos">
        <h4><i class="hoi-dot pos"></i>正面效果总览 <span>${positives.length}</span></h4>
        <div class="hoi-effects-list">${posHtml}</div>
      </div>
      <div class="hoi-ledger-box neg">
        <h4><i class="hoi-dot neg"></i>负面效果总览 <span>${negatives.length}</span></h4>
        <div class="hoi-effects-list">${negHtml}</div>
      </div>
      <div class="hoi-command-actions">
        <button class="hoi-action-btn" data-office="hire-talent" ${canHire ? '' : 'disabled'} title="当前口碑：${sentTier.label}（${sentTier.hireNote}）">
          <span>招聘人才 +1</span>
          <small>${dollars(hirePrice)} · ${sentTier.hireNote}</small>
        </button>
        <button class="hoi-action-btn primary" data-office="new-model">
          <span>新建模型</span>
          <small>v${state.version + 1} 立项</small>
        </button>
      </div>
    </footer>
  </section>`
}

const formatTokensB = (b: number) => `${b >= 10 ? b.toFixed(1) : b.toFixed(2)} B`
const formatPrice = (p: number) =>
  p <= 0 ? '$0/M · 免费' : `$${Number.isInteger(p) ? p : p.toFixed(1)}/M`

function renderMarketDelta(d: number) {
  if (d > 0.05) return `<em class="mkt-delta up">▲ +${d.toFixed(1)}%</em>`
  if (d < -0.05) return `<em class="mkt-delta down">▼ ${d.toFixed(1)}%</em>`
  return `<em class="mkt-delta flat">― 持平</em>`
}

function renderMarketDashboardHtml(state: Startup, snap: MarketSnapshot) {
  const sentTier = getSentimentTier(state.market.sentiment)
  const loadPct = Math.round(snap.loadRatio * 100)
  const barPct = Math.min(100, Math.round(snap.loadRatio * 100))
  const waveTags = snap.activeWaves.length
    ? snap.activeWaves.map((w) => `<span class="mkt-wave-chip">${esc(w.label)}</span>`).join('')
    : '<span class="mkt-wave-chip muted">基准爬坡期</span>'
  const jevonsBadge =
    snap.jevonsMultiplier > 1.02
      ? `<span class="mkt-jevons-chip">杰文斯扩容 ×${snap.jevonsMultiplier.toFixed(2)}</span>`
      : ''

  const buzzChips: string[] = []
  if (snap.loadStatus.buzzLabel) {
    buzzChips.push(
      `<span class="mkt-buzz neg">⚠ ${esc(snap.loadStatus.buzzLabel)} (${snap.loadStatus.sentimentPerDay}/天)</span>`,
    )
  }
  if (snap.freePricingActive) {
    buzzChips.push('<span class="mkt-buzz pos">免费公测引流 (+0.08/天)</span>')
  }
  for (const b of state.market.buzzwords) {
    if (b.id === 'server_overload') continue
    buzzChips.push(
      `<span class="mkt-buzz ${b.positive ? 'pos' : 'neg'}">${esc(b.label)} (${b.daysLeft}天)</span>`,
    )
  }

  const netCls = snap.dailyMarketNet >= 0 ? 'pos' : 'neg'
  const netPrefix = snap.dailyMarketNet >= 0 ? '+' : ''
  const throttleNote =
    snap.fulfillmentRatio < 0.999
      ? `<span class="mkt-throttle-warn">429 限流 · 满足率 ${Math.round(snap.fulfillmentRatio * 100)}%</span>`
      : `<span>${snap.loadStatus.note}</span>`

  return `
    <div class="mkt-dash-card">
      <div class="mkt-dash-label">全球日总 Token 需求</div>
      <div class="mkt-dash-hero">
        <strong>${formatTokensB(snap.totalDemandB)}</strong>
        <small>较开局 ×${snap.baseGrowthMultiplier.toFixed(2)}</small>
      </div>
      <div class="mkt-wave-row">${waveTags}${jevonsBadge}</div>
    </div>
    <div class="mkt-dash-card mkt-load-card" data-tone="${snap.loadStatus.tone}">
      <div class="mkt-dash-label">
        <span>在线推理算力负载</span>
        <b class="mkt-load-badge" data-tone="${snap.loadStatus.tone}">${snap.loadStatus.label} · ${loadPct}%</b>
      </div>
      <div class="mkt-load-nums">
        <strong>${formatGw(snap.requiredInferenceGw)}</strong>
        <span>/ 可用推理池 ${formatGw(snap.availableInferenceGw)}</span>
      </div>
      <div class="mkt-load-track" role="progressbar" aria-label="在线推理算力负载率" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${barPct}">
        <div class="mkt-load-fill" data-tone="${snap.loadStatus.tone}" style="width:${barPct}%"></div>
      </div>
      <div class="mkt-load-foot">${throttleNote}</div>
    </div>
    <div class="mkt-dash-card">
      <div class="mkt-dash-label">
        <span>日收支与口碑</span>
        <b class="mkt-tier-${sentTier.id}">${sentTier.label}（${Math.round(state.market.sentiment)}）</b>
      </div>
      <div class="mkt-fin-grid">
        <div><small>API 营收</small><b class="pos">${dollars(snap.dailyApiRevenue)}</b></div>
        <div><small>机房运维</small><b class="warn">-${dollars(snap.datacenterOpex)}</b></div>
        <div><small>日净利</small><b class="${netCls}">${netPrefix}${dollars(snap.dailyMarketNet)}</b></div>
      </div>
      <div class="mkt-buzz-row">${buzzChips.length ? buzzChips.join('') : '<span class="mkt-buzz flat">暂无特殊热搜词条</span>'}</div>
    </div>
  `
}

function renderMarketHeaderPill(state: Startup, snap: MarketSnapshot) {
  const sentTier = getSentimentTier(state.market.sentiment)
  return `市占第 #${marketRank(state)}（${snap.playerShare.toFixed(1)}%） · 榜 #${modelRank(state)}（${state.score}分） · ${sentTier.label} · 日 API ${dollars(snap.dailyApiRevenue)}`
}

function renderMarketModelPredictions(state: Startup, snap: MarketSnapshot, modelId: string) {
  const model = state.models.find((m) => m.id === modelId)
  const ms = snap.models.find((x) => x.modelId === modelId)
  if (!model || !ms) return ''
  const discountPct = Math.round(inferenceDiscountRatio(state) * 100)
  const throttled = ms.online && ms.droppedApiTokensB > 0.01
  const tokenHtml =
    ms.releaseMode === 'open'
      ? `<div class="mkt-pred-tok">
          <span>官方 ${ms.online ? formatTokensB(ms.servedApiTokensB) : '已下架'}</span>
          <small class="eco">自部署 ${formatTokensB(ms.selfHostTokensB)}</small>
        </div>`
      : `<div class="mkt-pred-tok">
          <span>${ms.online ? formatTokensB(ms.servedApiTokensB) : '已下架'}</span>
          ${throttled ? `<small class="warn">丢单 ${formatTokensB(ms.droppedApiTokensB)}</small>` : '<small>100% 官方 API</small>'}
        </div>`
  const revHtml = !ms.online
    ? '<span class="mkt-pred-muted">停服</span>'
    : ms.pricePerM <= 0
      ? '<span class="mkt-pred-free">免费引流</span>'
      : `<b>${dollars(ms.dailyRevenue)}</b>`
  const gwTitle = discountPct > 0 ? `稀疏科技已减负 -${discountPct}%` : '基础单位能耗'
  return `
    <div class="mkt-pred-cell">
      <small>预计日需求</small>
      ${tokenHtml}
    </div>
    <div class="mkt-pred-cell" title="${gwTitle}">
      <small>占推理算力</small>
      <b class="${throttled ? 'warn' : ''}">${ms.online ? formatGw(ms.requiredGw) : '0 GW'}</b>
    </div>
    <div class="mkt-pred-cell">
      <small>预计日营收</small>
      ${revHtml}
    </div>
  `
}

function renderMarketShareBarHtml(state: Startup, snap: MarketSnapshot, tab: MarketTabId) {
  const seg = tab === 'overview' ? null : snap.segments[tab]
  const rows = [
    {
      name: state.company,
      color: '#e6c882',
      share: seg ? seg.playerShare : snap.playerShare,
    },
    ...state.market.competitors.map((c) => ({
      name: c.name,
      color: c.color,
      share: seg ? seg.competitorShares[c.id] : snap.competitorShares[c.id],
    })),
  ].sort((a, b) => b.share - a.share)

  return rows
    .map(
      (r) =>
        `<div class="mkt-bar-seg" style="width:${r.share}%;background:${r.color}" title="${esc(r.name)} ${r.share.toFixed(1)}%">${r.share >= 9 ? `<span>${esc(r.name)} ${r.share.toFixed(1)}%</span>` : ''}</div>`,
    )
    .join('')
}

function renderMarketCompetitorTable(state: Startup, snap: MarketSnapshot, tab: MarketTabId) {
  const seg = tab === 'overview' ? null : snap.segments[tab]
  const segMeta = tab === 'overview' ? null : customerSegments.find((s) => s.id === tab)

  const playerTop = state.models.reduce(
    (best, m) => (m.score > best.score ? m : best),
    state.models[0]!,
  )
  const playerOnlineCount = state.models.filter((m) => m.online).length

  const playerRow = {
    id: 'player',
    name: state.company,
    alias: `${state.models.length} 款模型 · ${playerOnlineCount} 款在线`,
    color: '#e6c882',
    smallLine: state.models
      .filter((m) => m.tier !== 'flagship')
      .slice(0, 2)
      .map((m) => `${m.name} (${m.score}分 · ${m.online ? formatPrice(m.pricePerM) : '下架'})`)
      .join(' / '),
    flagshipLine:
      playerTop.tier === 'flagship'
        ? `${playerTop.name} (${playerTop.score}分 · ${playerTop.online ? formatPrice(playerTop.pricePerM) : '下架'})`
        : `${playerTop.name} (${playerTop.score}分 · 最高)`,
    score: state.score,
    sentiment: state.market.sentiment,
    share: seg ? seg.playerShare : snap.playerShare,
    dailyDelta: state.market.playerDailyDelta,
    cooldown: 0,
    isPlayer: true,
  }

  const allRows = [
    playerRow,
    ...state.market.competitors.map((c) => {
      const small = c.models.find((m) => m.tier === 'small')
      const flag = c.models.find((m) => m.tier === 'flagship')
      return {
        id: c.id,
        name: c.name,
        alias: c.alias,
        color: c.color,
        smallLine: small ? `${small.name} (${small.score}分 · $${small.pricePerM}/M)` : '—',
        flagshipLine: flag ? `${flag.name} (${flag.score}分 · $${flag.pricePerM}/M)` : '—',
        score: c.score,
        sentiment: c.sentiment,
        share: seg ? seg.competitorShares[c.id] : snap.competitorShares[c.id],
        dailyDelta: c.dailyDelta,
        cooldown: c.priceWarCooldown,
        isPlayer: false,
      }
    }),
  ].sort((a, b) => b.share - a.share)

  const tableRows = allRows
    .map(
      (r) => `<tr class="${r.isPlayer ? 'is-player' : ''}">
        <th scope="row">
          <div class="mkt-firm">
            <i style="background:${r.color}"></i>
            <div>
              <strong>${esc(r.name)}${r.isPlayer ? '<span class="mkt-you">我方</span>' : ''}${r.cooldown > 0 ? `<span class="mkt-cd">调价冷却 ${r.cooldown}d</span>` : ''}</strong>
              <small>${esc(r.alias)}</small>
            </div>
          </div>
        </th>
        <td><span class="mkt-model-line">${esc(r.smallLine || '—')}</span></td>
        <td><span class="mkt-model-line">${esc(r.flagshipLine)}</span></td>
        <td>
          <div class="mkt-meter">
            <b>${Math.round(r.sentiment)}</b>
            <div class="mkt-bar-mini"><div style="width:${Math.min(100, r.sentiment)}%;background:${r.sentiment >= 75 ? '#66e095' : r.sentiment >= 55 ? '#e6c882' : '#f06e6e'}"></div></div>
          </div>
        </td>
        <td>
          <div class="mkt-share-cell">
            <strong>${r.share.toFixed(1)}%</strong>
            ${tab === 'overview' ? renderMarketDelta(r.dailyDelta) : ''}
          </div>
        </td>
      </tr>`,
    )
    .join('')

  const segSummary =
    seg && segMeta
      ? `<div class="mkt-seg-meta">
          <strong>${segMeta.name}</strong>
          <span>${segMeta.desc}</span>
          <em>体量 ${formatTokensB(seg.totalDemandB)} · 浪潮 ×${seg.waveMultiplier.toFixed(2)} · 杰文斯 ×${seg.jevonsMultiplier.toFixed(2)} · 均价 $${seg.avgPrice.toFixed(2)}/M</em>
        </div>`
      : `<div class="mkt-seg-meta">
          <strong>全球总览</strong>
          <span>综合高频走量、主力商用、前沿旗舰三大客群层与开源自部署生态的真实 Token 分布</span>
          <em>总需求 ${formatTokensB(snap.totalDemandB)} · 榜首分数 ${snap.topScore} 分</em>
        </div>`

  return `${segSummary}
    <div tabindex="0" role="region" aria-labelledby="mkt-rivals-caption" class="mkt-table-wrap">
      <table class="mkt-table">
        <caption id="mkt-rivals-caption" class="sr-only">全球大模型厂商竞争矩阵</caption>
        <thead>
          <tr>
            <th scope="col">厂商</th>
            <th scope="col">轻量 / 主力代表</th>
            <th scope="col">旗舰代表</th>
            <th scope="col">口碑</th>
            <th scope="col">${seg ? '该层市占' : '总市占率'}</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    </div>`
}

export function updateMarketPreview(
  host: HTMLElement,
  state: Startup,
  tab: MarketTabId = 'overview',
) {
  const snap = evaluateCurrentMarket(state)
  const pill = host.querySelector<HTMLElement>('[data-mkt-slot="pill"]')
  if (pill) pill.innerHTML = renderMarketHeaderPill(state, snap)

  const dash = host.querySelector<HTMLElement>('[data-mkt-slot="dashboard"]')
  if (dash) dash.innerHTML = renderMarketDashboardHtml(state, snap)

  for (const m of state.models) {
    const priceLabel = host.querySelector<HTMLElement>(`[data-model-price="${m.id}"]`)
    if (priceLabel) priceLabel.textContent = formatPrice(m.pricePerM)
    const slider = host.querySelector<HTMLInputElement>(`[data-price-slider="${m.id}"]`)
    if (slider) {
      slider.disabled = !m.online
      slider.setAttribute('aria-valuetext', `${formatPrice(m.pricePerM)}`)
      slider.style.setProperty('--attr-min', String(PRICE_MIN))
      slider.style.setProperty('--attr-max', String(PRICE_MAX))
      slider.style.setProperty('--control-value', String(m.pricePerM))
    }
    const rowEl = host.querySelector<HTMLElement>(`[data-model-row="${m.id}"]`)
    if (rowEl) rowEl.classList.toggle('offline', !m.online)
    const pred = host.querySelector<HTMLElement>(`[data-model-pred="${m.id}"]`)
    if (pred) pred.innerHTML = renderMarketModelPredictions(state, snap, m.id)
  }

  const shareBar = host.querySelector<HTMLElement>('[data-mkt-slot="share-bar"]')
  if (shareBar) shareBar.innerHTML = renderMarketShareBarHtml(state, snap, tab)

  const tableHost = host.querySelector<HTMLElement>('[data-mkt-slot="rivals"]')
  if (tableHost) {
    tableHost.innerHTML = renderMarketCompetitorTable(state, snap, tab)
    tableHost.setAttribute('aria-labelledby', `mkt-tab-${tab}`)
  }

  const tabs = host.querySelectorAll<HTMLButtonElement>('[data-mkt-tab]')
  for (const btn of tabs) {
    const active = btn.dataset.mktTab === tab
    btn.setAttribute('aria-selected', String(active))
  }
}

function marketCard(state: Startup, tab: MarketTabId = 'overview') {
  const snap = evaluateCurrentMarket(state)
  const modelRows = state.models
    .slice()
    .sort((a, b) => b.score - a.score)
    .map((m) => {
      const spec = MODEL_TIER_SPECS[m.tier]
      const pct = ((m.pricePerM - PRICE_MIN) / (PRICE_MAX - PRICE_MIN)) * 100
      return `<div class="mkt-model-row ${m.online ? '' : 'offline'}" data-model-row="${m.id}">
        <div class="mkt-model-info">
          <div class="mkt-model-title">
            <strong>${esc(m.name)}</strong>
            <span class="mkt-tier-badge tier-${m.tier}">${spec.shortLabel}</span>
            <span class="mkt-mode-badge mode-${m.releaseMode}">${m.releaseMode === 'open' ? '开源' : '闭源'}</span>
          </div>
          <small>${m.score} 分 · ${m.inferenceGwPerBToken} GW/B Token · ${dateLabel(m.releasedDate)} 发布</small>
        </div>
        <div class="mkt-model-slider">
          <label class="mkt-slider-head" for="price-${m.id}">
            <span>API 定价</span>
            <b data-model-price="${m.id}">${formatPrice(m.pricePerM)}</b>
          </label>
          <input
            id="price-${m.id}"
            type="range"
            data-price-slider="${m.id}"
            min="${PRICE_MIN}"
            max="${PRICE_MAX}"
            step="${PRICE_STEP}"
            value="${m.pricePerM}"
            aria-valuetext="${formatPrice(m.pricePerM)}"
            style="--attr-min:${PRICE_MIN};--attr-max:${PRICE_MAX};--control-value:${m.pricePerM};--slider-progress:${pct}%"
            ${m.online ? '' : 'disabled'}
          >
          <div class="mkt-slider-bounds"><span>$0 免费</span><span>$15</span><span>$30/M</span></div>
        </div>
        <label class="mkt-online-toggle">
          <span>官方 API</span>
          <input type="checkbox" switch data-model-online="${m.id}" ${m.online ? 'checked' : ''} aria-label="${esc(m.name)} 官方 API 上架开关">
        </label>
        <div class="mkt-model-preds" data-model-pred="${m.id}">${renderMarketModelPredictions(state, snap, m.id)}</div>
      </div>`
    })
    .join('')

  const tabDefs: { id: MarketTabId; label: string }[] = [
    { id: 'overview', label: '总览' },
    { id: 'budget', label: '高频走量层' },
    { id: 'standard', label: '主力商用层' },
    { id: 'frontier', label: '前沿旗舰层' },
  ]
  const tabButtons = tabDefs
    .map(
      (t) =>
        `<button type="button" role="tab" id="mkt-tab-${t.id}" data-office="mkt-tab-${t.id}" data-mkt-tab="${t.id}" aria-selected="${tab === t.id}">${t.label}</button>`,
    )
    .join('')

  const feedItems = state.market.feed
    .slice(0, 8)
    .map((f) => `<li><time>${dateLabel(f.date)}</time><span>${esc(f.headline)}</span></li>`)
    .join('')

  return `<section class="slice-modal slice-market" role="dialog" aria-label="全球大模型市场">
    <header>
      <div>
        <small>全球 Token 市场 · 拖动价格滑块实时预览次日需求、算力负载与营收</small>
        <div class="tech-title-row">
          <h2>全球大模型市场</h2>
          <span class="tech-summary-pill" data-mkt-slot="pill">${renderMarketHeaderPill(state, snap)}</span>
        </div>
      </div>
      ${closeButton}
    </header>

    <div class="mkt-dashboard" data-mkt-slot="dashboard">${renderMarketDashboardHtml(state, snap)}</div>

    <section class="mkt-desk" aria-label="本公司模型定价台">
      <div class="mkt-subhead">
        <h3>本公司模型定价台</h3>
        <span>共 ${state.models.length} 款模型 · 闭源/开源均支持 $0–$30/M 滑块与随时上下架</span>
      </div>
      <div class="mkt-model-list">${modelRows}</div>
    </section>

    <div class="mkt-bottom-v2">
      <section class="mkt-landscape">
        <div class="mkt-share-bar" data-mkt-slot="share-bar" aria-label="全球市占率分布">${renderMarketShareBarHtml(state, snap, tab)}</div>
        <div class="mkt-tablist" role="tablist" aria-label="客群层切换">${tabButtons}</div>
        <div role="tabpanel" aria-labelledby="mkt-tab-${tab}" data-mkt-slot="rivals">${renderMarketCompetitorTable(state, snap, tab)}</div>
      </section>
      <aside class="mkt-feed">
        <div class="mkt-subhead">
          <h3>行业竞争动态</h3>
          <span>浪潮 · 发布 · 价格战</span>
        </div>
        <ul>${feedItems}</ul>
      </aside>
    </div>
  </section>`
}

function eventCard(state: Startup) {
  const ev = state.pendingEvent
  if (!ev) return ''
  const company = esc(state.company)
  const format = (text: string) => formatEventText(esc(text), company)
  const paragraphs = ev.body.map((p) => `<p>${format(p)}</p>`).join('')
  const choices = ev.choices
    .map((choice) => {
      const check = canPickEventChoice(state, choice)
      const tags = check.ok
        ? choice.effectTags
            .map(
              (t) =>
                `<span class="event-effect ${t.positive ? 'pos' : 'neg'}">${format(t.text)}</span>`,
            )
            .join('')
        : `<span class="event-effect blocked">${check.reason}</span>`
      return `<button class="event-choice" data-office="event-${choice.id}" ${check.ok ? '' : 'disabled'}>
        <div class="event-choice-head">
          <strong>${format(choice.label)}</strong>
          <div class="event-effects">${tags}</div>
        </div>
        <p>${format(choice.desc)}</p>
      </button>`
    })
    .join('')

  return `<section class="slice-modal slice-event" role="dialog" aria-label="${esc(ev.title)}">
    <header class="event-head">
      <div>
        <div class="event-meta">
          <time>${dateLabel(state.date)}</time>
          <span class="event-tag">${esc(ev.tag)}</span>
        </div>
        <h2>${esc(ev.title)}</h2>
        ${ev.subtitle ? `<p class="event-subtitle">${format(ev.subtitle)}</p>` : ''}
      </div>
    </header>
    <div class="event-body">${paragraphs}</div>
    <div class="event-choices-label">做出你的抉择</div>
    <div class="event-choices">${choices}</div>
  </section>`
}

function outcomeCard(state: Startup) {
  if (state.outcome === 'won') {
    return `<section class="insolvent" role="alert">
      <time>${dateLabel(state.date)} · 提前达成目标</time>
      <h2>${esc(state.company)} 登顶双第一！</h2>
      <p>模型排行榜第 1 名（${state.score} 分）· 市场占有率第 1 名（${state.share}%）· 账上余额 ${dollars(state.cash)}。</p>
      <button data-office="restart">再来一局</button>
    </section>`
  }
  if (state.outcome === 'timeout') {
    return `<section class="insolvent" role="alert">
      <time>${deadline} · 倒计时结束</time>
      <h2>未能拿下双第一</h2>
      <p>最终成绩：模型榜第 ${modelRank(state)} 名（${state.score} 分），市占率第 ${marketRank(state)} 名（${state.share}%）。</p>
      <button data-office="restart">重新开始</button>
    </section>`
  }
  return `<section class="insolvent" role="alert">
    <time>${dateLabel(state.date)}</time>
    <h2>${esc(state.company)} 破产了</h2>
    <p>账上的资金耗尽，未能撑到登顶那一天。</p>
    <button data-office="restart">重新开始</button>
  </section>`
}

export function renderStartup(
  host: HTMLElement,
  state: Startup,
  view: View,
  app: string,
  achievement = false,
  selectedTechId?: string | null,
  modelDraft?: ModelTrainingConfig | null,
  marketTab: MarketTabId = 'overview',
) {
  host.hidden = false
  host.className = `startup ${view}`
  if (view === 'new-model') {
    host.innerHTML = newModelCard(state, modelDraft)
  } else if (view === 'release') {
    host.innerHTML = releaseCard(state)
  } else if (view === 'tech') {
    host.innerHTML = techTreeCard(state, selectedTechId)
  } else if (view === 'market') {
    host.innerHTML = marketCard(state, marketTab)
  } else if (view === 'company') {
    host.innerHTML = companyCard(state)
  } else if (view === 'event') {
    host.innerHTML = eventCard(state)
  } else if (view === 'outcome' || view === 'bankrupt') {
    host.innerHTML = outcomeCard(state)
  } else if (view === 'desktop') {
    const wall = host.querySelector('canvas') ?? silk()
    host.innerHTML = desktop(state, app, achievement)
    host.querySelector('section')!.prepend(wall)
  } else if (view === 'papers') {
    host.innerHTML = `<section class="papers-list" aria-label="论文白板">
    <header><h2>Transformer　/　论文笔记</h2>${closeButton}</header>
    <div>${papers
      .map(
        ([
          id,
          title,
          authors,
          date,
          note,
        ]) => `<a href="https://arxiv.org/abs/${id}" rel="noopener noreferrer" target="_blank">
      <small>${date}　·　${esc(authors)} ↗</small><strong>${esc(title)}</strong><p>${note}</p></a>`,
      )
      .join('')}</div></section>`
  }
}
