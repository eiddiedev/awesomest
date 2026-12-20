import {
  availableComputeGw,
  availableTalent,
  dateLabel,
  daysLeft,
  dollars,
  formatGw,
  marketRank,
  modelRank,
  type Startup,
} from '../game/simulation/startup'
import { esc, icon } from './interface'

export class HudController {
  private readonly dateEl: HTMLElement
  private readonly countdownEl: HTMLElement
  private readonly rankEl: HTMLElement
  private readonly cashEl: HTMLElement
  private readonly gpuEl: HTMLElement
  private readonly talentEl: HTMLElement
  private readonly marketBtn: HTMLButtonElement
  private readonly techBtn: HTMLButtonElement
  private readonly actionBtn: HTMLButtonElement
  private readonly progressWrap: HTMLElement
  private readonly progressLabel: HTMLElement
  private readonly progressBar: HTMLElement
  private readonly speedBtns: NodeListOf<HTMLButtonElement>

  constructor(
    private readonly nav: HTMLElement,
    company: string,
  ) {
    nav.innerHTML = `
      <header>
        <div class="office-date">
          ${icon('calendar')}<time></time><em class="hud-countdown"></em>
          <button class="hud-rank" data-id="company" title="${esc(company)} · 点击打开公司面板 (Q)"></button>
        </div>
        <div class="hud-tools">
          <div class="hud-speed" role="group" aria-label="时间流速">
            <button data-id="speed-0" aria-label="暂停" title="暂停">⏸</button>
            <button data-id="speed-1" aria-label="正常速度" title="正常速度">1×</button>
            <button data-id="speed-2" aria-label="两倍速" title="两倍速">2×</button>
          </div>
          <button data-id="phone" aria-label="打开手机" aria-keyshortcuts="F" title="打开手机 (F)">${icon('phone')}</button>
        </div>
      </header>
      <footer>
        <div class="hud-resources" aria-label="核心资源">
          <div class="hud-res">
            <small>现金</small>
            <strong class="hud-cash"></strong>
          </div>
          <div class="hud-res" title="可用算力 / 总算力">
            <small>算力（可用 / 总）</small>
            <strong class="hud-gpu"></strong>
          </div>
          <div class="hud-res" title="可用人才 / 总人才">
            <small>人才（可用 / 总）</small>
            <strong class="hud-talent"></strong>
          </div>
        </div>
        <div class="hud-actions">
          <button class="hud-tech-btn" data-id="market" title="全球市场 (M)">市场</button>
          <button class="hud-tech-btn" data-id="tech" title="科技树 (T)">科技树</button>
          <div class="hud-training" hidden>
            <span class="hud-training-label"></span>
            <div class="hud-training-track"><div class="hud-training-fill"></div></div>
          </div>
          <button class="active" data-id="new-model">新建模型 ${icon('arrow')}</button>
        </div>
      </footer>`
    this.dateEl = nav.querySelector('time')!
    this.countdownEl = nav.querySelector('.hud-countdown')!
    this.rankEl = nav.querySelector('.hud-rank')!
    this.cashEl = nav.querySelector('.hud-cash')!
    this.gpuEl = nav.querySelector('.hud-gpu')!
    this.talentEl = nav.querySelector('.hud-talent')!
    this.marketBtn = nav.querySelector('[data-id="market"]')!
    this.techBtn = nav.querySelector('[data-id="tech"]')!
    this.actionBtn = nav.querySelector('[data-id="new-model"]')!
    this.progressWrap = nav.querySelector('.hud-training')!
    this.progressLabel = nav.querySelector('.hud-training-label')!
    this.progressBar = nav.querySelector('.hud-training-fill')!
    this.speedBtns = nav.querySelectorAll('.hud-speed button')
  }

  update(state: Startup, _seated: boolean, overlay: string) {
    this.dateEl.textContent = dateLabel(state.date)
    this.dateEl.setAttribute('datetime', state.date)
    this.countdownEl.textContent = `剩 ${daysLeft(state)} 天`
    this.rankEl.textContent = `榜 #${modelRank(state)} · 市占 ${state.share}% (#${marketRank(state)})`

    this.cashEl.textContent = dollars(state.cash)
    this.gpuEl.textContent = `${formatGw(availableComputeGw(state))} / ${formatGw(state.computeGw)}`
    this.talentEl.textContent = `${availableTalent(state)} / ${state.talent} 人`

    const activeCount = state.activeResearch.length
    this.marketBtn.hidden = Boolean(state.outcome || state.pendingRelease)
    this.techBtn.textContent = activeCount > 0 ? `科技树 (${activeCount})` : '科技树'
    this.techBtn.classList.toggle('has-active', activeCount > 0)
    this.techBtn.hidden = Boolean(state.outcome || state.pendingRelease)

    for (const btn of this.speedBtns) {
      const s = Number(btn.dataset.id?.slice(6))
      btn.classList.toggle('active', state.speed === s)
    }

    if (state.training) {
      const pct = Math.min(
        100,
        Math.round((state.training.elapsedDays / state.training.totalDays) * 100),
      )
      this.progressWrap.hidden = false
      this.actionBtn.hidden = true
      this.progressLabel.textContent = `训练 ${state.training.name} · ${pct}% · -${dollars(state.training.dailyCost)}/天`
      this.progressBar.style.width = `${pct}%`
    } else {
      this.progressWrap.hidden = true
      this.actionBtn.hidden = Boolean(state.outcome || state.pendingRelease)
    }

    this.nav.hidden = Boolean(overlay)
    document.body.dataset.mode = overlay || 'map'
  }

  dispose() {
    this.nav.replaceChildren()
  }
}
