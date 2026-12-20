import { createAudioEngine } from '../engine/core/AudioEngine'
import { HudController } from '../ui/hudController'
import { mountPhone } from '../ui/phone'
import { ensureSocialDb } from '../ui/phone/types'
import {
  type MarketTabId,
  renderStartup,
  updateMarketPreview,
  updateModelPreview,
  type View,
} from '../ui/startupView'
import { createCityMap } from './harbor/cityMap'
import {
  availableComputeGw,
  availableTalent,
  type CompanyCultureId,
  type CompanyStrategyId,
  canStartModelTraining,
  canStartResearch,
  companyCultures,
  companyStrategies,
  defaultModelConfig,
  dollars,
  FORCED_REORG_COST,
  FORCED_REORG_SENTIMENT,
  formatEventText,
  formatGw,
  foundCompany,
  hireTalent,
  hireTalentCost,
  MODEL_TIER_SPECS,
  type ModelTrainingConfig,
  modelRank,
  releaseModel,
  resolveEvent,
  setCompanyCulture,
  setCompanyStrategy,
  setModelOnline,
  setModelPrice,
  startModelTraining,
  startResearch,
  techTree,
  tickStartup,
} from './simulation/startup'

export interface GameAppHandle {
  dispose(): void
}

export async function startGameApp(company: string): Promise<GameAppHandle> {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
  const canvas = $<HTMLCanvasElement>('world')
  const nav = $('hud')
  const pane = $('surface')
  const notice = $('notice')
  const boot = $('boot')

  canvas.hidden = true

  const audio = createAudioEngine()
  const hud = new HudController(nav, company)
  const state = foundCompany(company)
  const social = ensureSocialDb()

  let unmountPhone: (() => void) | null = null
  let view: View | 'phone' | null = null
  let selectedTechId: string | null = null
  let modelDraft: ModelTrainingConfig | null = null
  let marketTab: MarketTabId = 'overview'
  let lastSpeed: 1 | 2 = 1
  let noticeTimer: number | undefined
  let rafId = 0
  let lastTime = performance.now()

  function hint(text: string, ms = 2400): void {
    clearTimeout(noticeTimer)
    notice.textContent = text
    noticeTimer = window.setTimeout(() => {
      notice.textContent = ''
    }, ms)
  }

  function close(): void {
    if (view === 'release' || view === 'event' || view === 'outcome') return
    unmountPhone?.()
    unmountPhone = null
    view = null
    pane.hidden = true
    pane.replaceChildren()
    pane.className = ''
    hud.update(state, false, '')
  }

  function updateView(): void {
    if (view !== 'phone') {
      unmountPhone?.()
      unmountPhone = null
    }
    if (!view) {
      pane.hidden = true
      pane.replaceChildren()
      pane.className = ''
      hud.update(state, false, '')
      return
    }
    if (view === 'phone') {
      pane.hidden = false
      pane.className = 'phone-view'
      pane.replaceChildren()
      unmountPhone = mountPhone(pane, {
        s: state,
        db: social,
        open: () => {},
        close,
        sound: (name) => audio.play(name),
      })
    } else {
      renderStartup(pane, state, view, '', false, selectedTechId, modelDraft, marketTab)
    }
    hud.update(state, false, view)
  }

  function select(key?: string): void {
    if (!key) return
    audio.unlock()
    if (view === 'outcome' || state.outcome) {
      if (key === 'restart') location.reload()
      return
    }
    audio.play('tap')
    if (key === 'close') {
      close()
      return
    }
    if (key === 'phone') {
      view = view === 'phone' ? null : 'phone'
      updateView()
      return
    }
    if (key === 'tech') {
      view = view === 'tech' ? null : 'tech'
      updateView()
      return
    }
    if (key === 'market') {
      view = view === 'market' ? null : 'market'
      updateView()
      return
    }
    if (key.startsWith('mkt-tab-')) {
      marketTab = key.slice(8) as MarketTabId
      updateMarketPreview(pane, state, marketTab)
      return
    }
    if (key === 'company') {
      view = view === 'company' ? null : 'company'
      updateView()
      return
    }
    if (key.startsWith('strategy-')) {
      const id = key.slice(9) as CompanyStrategyId
      const res = setCompanyStrategy(state, id)
      if (res.ok) {
        const policy = companyStrategies.find((s) => s.id === id)
        updateView()
        if (policy) {
          hint(
            res.forced
              ? `已强行改组战略：${policy.name}（-${dollars(FORCED_REORG_COST)} · 舆论 -${FORCED_REORG_SENTIMENT}）`
              : `已切换公司战略：${policy.name}（冷却 30 天）`,
            3200,
          )
        }
      } else if (res.reason) {
        hint(res.reason)
      }
      return
    }
    if (key.startsWith('culture-')) {
      const id = key.slice(8) as CompanyCultureId
      const res = setCompanyCulture(state, id)
      if (res.ok) {
        const policy = companyCultures.find((c) => c.id === id)
        updateView()
        if (policy) {
          hint(
            res.forced
              ? `已强行改组文化：${policy.name}（-${dollars(FORCED_REORG_COST)} · 舆论 -${FORCED_REORG_SENTIMENT}）`
              : `已切换企业文化：${policy.name}（冷却 30 天）`,
            3200,
          )
        }
      } else if (res.reason) {
        hint(res.reason)
      }
      return
    }
    if (key === 'hire-talent') {
      const price = hireTalentCost(state)
      if (hireTalent(state)) {
        updateView()
        hint(`成功招聘 1 名核心研究员（消耗 ${dollars(price)} · 当前总人才 ${state.talent} 人）`)
      } else {
        hint(`现金不足（当前招聘需 ${dollars(price)}）`)
      }
      return
    }
    if (key.startsWith('tech-select-')) {
      selectedTechId = key.slice(12)
      updateView()
      return
    }
    if (key.startsWith('research-')) {
      const id = key.slice(9)
      selectedTechId = id
      const check = canStartResearch(state, id)
      if (check.ok && startResearch(state, id)) {
        const node = techTree.find((t) => t.id === id)!
        updateView()
        hint(
          `已立项科研：${node.code} ${node.name}（占用 ${formatGw(node.gw)} · ${node.talent} 人）`,
        )
      } else {
        hint(check.reason ?? '暂时无法启动该科研')
      }
      return
    }
    if (key === 'new-model') {
      if (state.training) {
        hint(`正在训练 ${state.training.name}，请等待完成`)
        return
      }
      modelDraft = defaultModelConfig(state)
      view = 'new-model'
      updateView()
      return
    }
    if (key.startsWith('model-tech-')) {
      const id = key.slice(11)
      if (!modelDraft) modelDraft = defaultModelConfig(state)
      const exists = modelDraft.techIds.includes(id)
      modelDraft = {
        ...modelDraft,
        techIds: exists ? modelDraft.techIds.filter((t) => t !== id) : [...modelDraft.techIds, id],
      }
      updateView()
      return
    }
    if (key === 'train-start') {
      const config = modelDraft ?? defaultModelConfig(state)
      const check = canStartModelTraining(state, config)
      if (check.ok && startModelTraining(state, config)) {
        view = null
        modelDraft = null
        if (state.speed === 0) state.speed = lastSpeed
        updateView()
        const t = state.training!
        hint(
          `已启动训练：${t.name}（${formatGw(t.gw)} · ${t.talent}人 · ${dollars(t.dailyCost)}/天）`,
          3400,
        )
      } else {
        hint(check.reason ?? '当前资源不足以启动训练')
      }
      return
    }
    if (key.startsWith('speed-')) {
      const next = Number(key.slice(6)) as 0 | 1 | 2
      state.speed = next
      if (next !== 0) lastSpeed = next
      hud.update(state, false, view ?? '')
      return
    }
    if (key.startsWith('event-')) {
      const choiceId = key.slice(6)
      const picked = resolveEvent(state, choiceId)
      if (picked) {
        audio.play('rank')
        if (state.outcome) {
          view = 'outcome'
        } else {
          view = null
          state.speed = lastSpeed
          hint(formatEventText(picked.outcomeHint, state.company), 3600)
        }
        updateView()
      }
      return
    }
    if (key === 'release-open' || key === 'release-closed') {
      const mode = key === 'release-open' ? 'open' : 'closed'
      const rel = state.pendingRelease
      if (rel && releaseModel(state, mode)) {
        audio.play('rank')
        if (state.outcome) {
          view = 'outcome'
        } else {
          view = null
          state.speed = lastSpeed
          hint(
            mode === 'open'
              ? `${rel.name} 已开源！双轨生态上线 · 当前榜 #${modelRank(state)} · 市占 ${state.share}%`
              : `${rel.name} 闭源上线！默认 $${MODEL_TIER_SPECS[rel.tier].defaultPricePerM}/M 持续收割 API 营收 · 当前榜 #${modelRank(state)}`,
            3200,
          )
        }
        updateView()
      }
      return
    }
  }

  const city = createCityMap(
    state,
    () => {
      select('company')
    },
    true,
    (msg) => {
      hud.update(state, false, view ?? '')
      hint(msg, 3200)
    },
  )
  city.open()

  const onNavClick = (e: MouseEvent) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-id]')
    if (btn?.dataset.id) select(btn.dataset.id)
  }
  const onPaneClick = (e: MouseEvent) => {
    const btn = (e.target as Element).closest<HTMLElement>('[data-office]')
    if (btn?.dataset.office) select(btn.dataset.office)
  }
  const onPaneInput = (e: Event) => {
    const target = e.target as Element
    const priceSlider = target.closest<HTMLInputElement>('[data-price-slider]')
    if (priceSlider && view === 'market') {
      const modelId = priceSlider.dataset.priceSlider!
      setModelPrice(state, modelId, Number(priceSlider.value))
      updateMarketPreview(pane, state, marketTab)
      return
    }
    const input = target.closest<HTMLInputElement>('[data-model-slider]')
    if (!input || view !== 'new-model') return
    if (!modelDraft) modelDraft = defaultModelConfig(state)
    const field = input.dataset.modelSlider as 'gw' | 'talent' | 'dailyCost'
    const raw = Number(input.value)
    if (field === 'gw') {
      modelDraft = { ...modelDraft, gw: Math.min(availableComputeGw(state), raw) }
    } else if (field === 'talent') {
      modelDraft = { ...modelDraft, talent: Math.min(availableTalent(state), Math.round(raw)) }
    } else if (field === 'dailyCost') {
      modelDraft = { ...modelDraft, dailyCost: Math.round(raw) }
    }
    updateModelPreview(pane, state, modelDraft)
  }
  const onPaneChange = (e: Event) => {
    const toggle = (e.target as Element).closest<HTMLInputElement>('[data-model-online]')
    if (!toggle || view !== 'market') return
    const modelId = toggle.dataset.modelOnline!
    if (setModelOnline(state, modelId, toggle.checked)) {
      const model = state.models.find((m) => m.id === modelId)
      updateMarketPreview(pane, state, marketTab)
      if (model) {
        hint(
          toggle.checked
            ? `${model.name} 官方 API 已恢复上架`
            : model.releaseMode === 'open'
              ? `${model.name} 官方 API 已下架（社区自部署生态仍自然存活）`
              : `${model.name} 官方 API 已停服下架`,
        )
      }
    }
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
    if (e.key === 'Escape' && view) {
      close()
    } else if (
      e.key.toLowerCase() === 'f' &&
      !state.outcome &&
      view !== 'release' &&
      view !== 'event'
    ) {
      select('phone')
    } else if (
      e.key.toLowerCase() === 't' &&
      !state.outcome &&
      view !== 'release' &&
      view !== 'event'
    ) {
      select('tech')
    } else if (
      e.key.toLowerCase() === 'm' &&
      !state.outcome &&
      view !== 'release' &&
      view !== 'event'
    ) {
      select('market')
    } else if (
      e.key.toLowerCase() === 'q' &&
      !state.outcome &&
      view !== 'release' &&
      view !== 'event'
    ) {
      select('company')
    } else if ((e.code === 'Space' || e.key === ' ') && !view && !state.outcome) {
      e.preventDefault()
      e.stopPropagation()
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
      if (e.repeat) return
      select(state.speed === 0 ? `speed-${lastSpeed}` : 'speed-0')
    }
  }

  nav.addEventListener('click', onNavClick)
  pane.addEventListener('click', onPaneClick)
  pane.addEventListener('input', onPaneInput)
  pane.addEventListener('change', onPaneChange)
  window.addEventListener('keydown', onKeyDown, true)

  hud.update(state, false, '')
  boot.hidden = true
  if (state.pendingEvent) {
    view = 'event'
    updateView()
  } else {
    hint(`${company} 已入榜前十！目标：2026-12-20 前拿下双第一`, 3600)
  }

  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - lastTime) / 1000)
    lastTime = now
    if (!view && !state.outcome) {
      const changed = tickStartup(state, dt)
      if (state.justCompletedResearch.length > 0) {
        const doneIds = state.justCompletedResearch.splice(0)
        const names = doneIds
          .map((id) => {
            const node = techTree.find((t) => t.id === id)
            return node ? `${node.code} ${node.name}` : id
          })
          .join('、')
        audio.play('rank')
        hint(`科研完成：${names}（算力与人才已释放）`, 3600)
      }
      if (state.latestMarketHeadline) {
        const news = state.latestMarketHeadline
        state.latestMarketHeadline = null
        hint(`市场动态：${news}`, 4200)
      }
      if (state.outcome) {
        view = 'outcome'
        updateView()
      } else if (state.pendingRelease) {
        audio.play('rank')
        view = 'release'
        updateView()
      } else if (state.pendingEvent) {
        audio.play('rank')
        view = 'event'
        updateView()
      } else if (changed) {
        hud.update(state, false, '')
      }
    }
    rafId = requestAnimationFrame(frame)
  }
  rafId = requestAnimationFrame(frame)

  return {
    dispose() {
      cancelAnimationFrame(rafId)
      clearTimeout(noticeTimer)
      nav.removeEventListener('click', onNavClick)
      pane.removeEventListener('click', onPaneClick)
      pane.removeEventListener('input', onPaneInput)
      pane.removeEventListener('change', onPaneChange)
      window.removeEventListener('keydown', onKeyDown, true)
      unmountPhone?.()
      pane.replaceChildren()
      city.dispose()
      hud.dispose()
      audio.dispose()
      canvas.hidden = false
    },
  }
}
