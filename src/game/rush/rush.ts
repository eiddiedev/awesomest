import type { PerspectiveCamera } from 'three/webgpu'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import { esc, icon } from '../../ui/interface'
import { cue, decisiveFactor, points, run, scoreSound, verdict } from '../simulation/cues'
import type { ElevatorHandle, FloorId } from '../world/lift'
import type { CinematicShot, FloorRoom } from '../world/types'
import {
  beats,
  bill,
  channels,
  endingTitles,
  finishRush,
  money,
  newRush,
  type RushReport,
  type RushState,
  rivals,
} from './rushModel'
import { makePoster } from './rushPoster'
import { type PlayTowerHandle, playTower } from './rushWalk'

const num = (n: number): string => String(n).padStart(2, '0')
const sign = (n: number): string => (n > 0 ? '+' : '') + n
const nextIcon = icon('arrow')
const mark =
  '<svg width="28" height="24" viewBox="0 0 28 24" fill="currentColor" aria-hidden="true"><path d="M2 2h15v5H7v13H2zM10 10h16v5h-5v7h-6v-7h-5z"/></svg>'
const cashHtml = (v: number): string =>
  `<span class="${v < 0 ? 'rs-red' : 'rs-mint'}">${money(v)}</span>`
const deltaMoney = (v: number): string => (v > 0 ? '+' : '') + money(v)

const played = new Set<number>()
let lastCompany = ''
let nextRival = 0

export interface RushApi {
  close: () => void
  camera: PerspectiveCamera
  lift: ElevatorHandle
  fan: (v: number) => void
  sound: SoundPlayer
  room: (id: FloorId) => FloorRoom
  isMuted: () => boolean
  mute: (v: boolean) => void
}

export interface RushFrameResult {
  floor: FloorId
  space: FloorRoom
  shot?: CinematicShot | undefined
}

export interface RushHandle {
  frame(now: number): RushFrameResult
  destroy(): void
}

export function mountRush(root: HTMLElement, api: RushApi): RushHandle {
  const { close, sound, mute, isMuted, room } = api
  const host = document.createElement('section')
  host.className = 'rs'
  root.replaceChildren(host)

  const $ = <T extends HTMLElement = HTMLElement>(q: string) => host.querySelector<T>(q)
  const ctrl = new AbortController()
  const on = (node: EventTarget, event: string, cb: (e: Event) => void) =>
    node.addEventListener(event, cb, { signal: ctrl.signal })

  let phase: '' | 'home' | 'play' | 'film' | 'end' | 'miss' = ''
  let elapsed = 0
  let lastNow = 0
  let paused = false
  let game: PlayTowerHandle | null = null
  let report: RushReport | null = null
  let checkpoint: RushState | null = null
  let previous: RushReport | null = null
  let rival = nextRival
  let prevCue: [string, number | string | undefined] | [] = []
  let poster: HTMLCanvasElement | null = null
  let previewTime = 0

  const stage = room('8F')
  const quiet = matchMedia('(prefers-reduced-motion:reduce)').matches

  const top = (label: string) => `<header class="rs-bar">
  <div class="rs-brand">${mark}${label}</div>
  <nav><button data-r="mute" aria-label="${isMuted() ? '打开声音' : '静音'}">${icon(isMuted() ? 'silent' : 'volume')}</button>
   ${['home', 'end', 'miss'].includes(phase) ? `<button data-r="exit" class="rs-return">生涯模式${nextIcon}</button>` : `<button data-r="pause" aria-label="暂停">${icon('pause')}</button>`}
  </nav></header>`

  function enter(mode: 'home' | 'play' | 'film' | 'end' | 'miss'): void {
    phase = mode
    elapsed = 0
    lastNow = performance.now()
    host.dataset.phase = mode
    host.dataset.floor = '8F'
    host.dataset.beat = ''
    for (const key of ['walking', 'ready', 'cabin'] as const) delete host.dataset[key]
    host.scrollTop = 0
  }

  function home(): void {
    enter('home')
    host.innerHTML = `${top('震惊瘫坐模拟器')}
   <main class="rs-open">
    <div class="rs-kicker">极速模式<i></i>第一人称　·　四层冲刺</div>
    <h1>最后<span>5</span>分钟</h1>
    <p>你能动用 10.8 亿美元，今晚要付 10 亿算力款。<br>下机房、签合同、上台发布。让全硅谷瘫坐。</p>
    <label class="rs-name"><span>公司名称</span><input aria-label="公司名称" placeholder="折叠智能" value="${esc(lastCompany)}" maxlength="10" autocomplete="off">${icon('pen')}</label>
    <button class="rs-primary" data-r="start">进入 36F ${nextIcon}</button>
   </main>
   <footer class="rs-date"><span>2026.12.15<i></i>旧金山　/　架空推演</span><span>本次已解锁结局　${num(played.size)} / ${num(endingTitles.length)}</span></footer>`
  }

  function start(): void {
    const input = $<HTMLInputElement>('.rs-name input')
    lastCompany = input ? input.value.trim() : lastCompany
    report = null
    poster = null
    checkpoint = null
    previous = null
    play(newRush(lastCompany, rival))
  }

  function play(s: RushState): void {
    stage.cinematic?.(-1)
    enter('play')
    sound('news')
    game = playTower(host, { ...api, quiet, state: s, prior: previous, finish: premiere, miss })
    lastNow = performance.now()
  }

  function stop(): void {
    game?.destroy()
    game = null
  }

  function miss(s: RushState): void {
    stop()
    enter('miss')
    sound('flop')
    host.innerHTML = `${top('前沿日报　/　突发')}
   <main class="rs-open"><div class="rs-kicker">20:00　·　错过发布窗口</div>
    <h1>又<span>鸽</span>了</h1>
    <p>全网盯着空舞台看了五分钟。<br>距离上线还差「${beats[s.step]![2]}」${s.step < 4 ? '等步骤' : ''}。<br>算力合同照常扣款，余额 ${money(s.cash - bill)}。</p>
    <div class="rs-actions"><button class="rs-primary" data-r="retry">重来一次 ${nextIcon}</button><button data-r="quit">回到标题</button></div>
   </main>`
  }

  function premiere(s: RushState, before: RushState): void {
    stop()
    checkpoint = before
    report = finishRush(s)
    prevCue = []
    enter('film')
    host.innerHTML = `<div class="rs-film">${top('开榜直播')}<span class="rs-caption"></span>
    <button data-r="skip">跳至结局 ${icon('advance')}</button></div>`
    const launchSound = { quiet: 'tap', social: 'news', hall: 'launch' } as const
    sound(s.channel ? launchSound[s.channel] : 'launch')
  }

  function finish(): void {
    if (!report) return
    stage.cinematic?.(-1)
    played.add(report.id)
    nextRival = (rival + 1) % rivals.length
    enter('end')
    const v = report.summary
    const reason = decisiveFactor(v).replace('彩排完成　·　', '')
    const nextOpp = rivals[nextRival]!
    host.innerHTML = `${top('前沿日报　/　次日头版')}
   <main class="rs-report">
   <section>
    <div class="rs-kicker">结局 ${num(report.id + 1)} / ${num(endingTitles.length)}<i></i>${channels[report.channel]}</div>
    <h2>${report.title}</h2><p>${report.story}</p>
    <div class="rs-line"><span>瘫坐指数<b>${points(v.index)}</b></span><span>全球排名<b>${v.tied ? '并列 ' : ''}#${v.rank}</b></span><span>首夜结余<b>${cashHtml(report.cash)}</b></span></div>
    <p class="rs-cause">${verdict(v)}　·　${reason}</p>
    ${previous ? `<p class="rs-compare">改价前「${previous.title}」　指数 ${sign(Number((v.index - previous.summary.index).toFixed(1)))}　现金 ${deltaMoney(report.cash - previous.cash)}</p>` : ''}
    <details><summary>查看发布账单与操作</summary>
     <div class="rs-log">发布后可用 ${money(report.bank)}　推理净收入 ${deltaMoney(report.gross)}　季度算力款 −${money(bill)}${report.refund ? '　企业退款 −7 亿美元' : ''}${report.charge ? '　对赌退款 −16 亿美元' : ''}<br>
     智能指数 ${v.intelligence}　API $${v.price}　好评 ${v.sentiment}%　失约扣分 ${points(v.penalty)}
     ${report.coffee ? '<div>36F　双份浓缩<b>抢卡时间 +50%</b></div>' : ''}
     ${report.cooling ? `<div>B3　液冷合约<b>命中 ${report.cooling.hits}/3　成本 $${report.cost}　−2.4 亿美元</b></div>` : ''}
     ${report.history.map((m, i) => `<div>${beats[i]![1]}　${beats[i]![2]}<b>${esc(m.title)}${m.diff.cash ? `　${deltaMoney(m.diff.cash)}` : ''}</b></div>`).join('')}</div>
    </details>
    <div class="rs-actions"><button data-r="again" class="rs-primary">再来一局 ${nextIcon}</button>${previous ? '<button data-r="retry">重战同一对手</button>' : '<button data-r="rewind">回导播台改价</button>'}<button data-r="save">保存头版</button></div>
    <small>${previous ? '' : '可回档改价一次　·　'}下一局　${esc(nextOpp.name)} · ${nextOpp.tag}　／　已收集 ${played.size} 种结局</small>
   </section>
   <button data-r="zoom" class="rs-paper" aria-label="放大结局头版"></button></main>`
    poster = makePoster(report)
    $('.rs-paper')?.append(poster)
    sound(report.id < 3 ? 'rank' : 'paper')
  }

  function pause(flag: boolean): void {
    if (flag === paused || ['home', 'end', 'miss'].includes(phase)) return
    paused = flag
    game?.pause(flag)
    lastNow = performance.now()
    if (flag) {
      for (const item of host.children) (item as HTMLElement).inert = true
      const modal = document.createElement('div')
      modal.className = 'rs-pause'
      modal.innerHTML =
        '<div><h2>已暂停</h2><button data-r="resume" class="rs-primary">继续游戏</button><button data-r="quit">放弃本局，回到标题</button></div>'
      host.append(modal)
      $('.rs-pause button')?.focus()
    } else {
      $('.rs-pause')?.remove()
      for (const item of host.children) (item as HTMLElement).inert = false
    }
  }

  function release(): void {
    stop()
    paused = false
    stage.cinematic?.(-1)
  }

  function command(action: string): void {
    if (action === 'mute') {
      mute(!isMuted())
      const b = $('[data-r=mute]')
      if (b) {
        b.innerHTML = icon(isMuted() ? 'silent' : 'volume')
        b.setAttribute('aria-label', isMuted() ? '打开声音' : '静音')
      }
    }
    if (action === 'start') start()
    if (action === 'exit') close()
    if (action === 'pause') pause(true)
    if (action === 'resume') pause(false)
    if (action === 'quit') {
      release()
      home()
    }
    if (game) game.command(action)
    if (action === 'skip') finish()
    if (action === 'rewind' && checkpoint && !previous && report) {
      previous = report
      const replay: RushState = { ...checkpoint, price: report.summary.price }
      checkpoint = null
      report = null
      poster = null
      play(replay)
    }
    if (action === 'retry' || action === 'again') {
      if (action === 'again') rival = nextRival
      start()
    }
    if (action === 'zoom') $('.rs-paper')?.classList.toggle('expanded')
    if (action === 'save' && poster && report) {
      const a = document.createElement('a')
      a.download = `前沿日报-${report.title}.png`
      a.href = poster.toDataURL('image/png')
      a.click()
    }
  }

  on(host, 'click', (e) => {
    const button = (e.target as Element | null)?.closest<HTMLButtonElement>('button')
    if (!button || (paused && !button.closest('.rs-pause'))) return
    if (button.dataset.r) {
      sound('tap')
      command(button.dataset.r)
    }
  })

  on(window, 'keydown', (ev) => {
    const e = ev as KeyboardEvent
    if (e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented)
      return
    if (e.key === 'Escape') {
      e.preventDefault()
      if ($('.rs-paper.expanded')) command('zoom')
      else if (['home', 'end', 'miss'].includes(phase)) close()
      else if (!paused && game?.back()) return
      else pause(!paused)
      return
    }
    if (paused) return
    if (e.key === 'Enter' && phase === 'home' && !(e.target as Element | null)?.closest('button')) {
      e.preventDefault()
      start()
      return
    }
    if (game) {
      if (e.key === ' ' || e.key === 'Enter' || e.key.startsWith('Arrow')) e.preventDefault()
      game.key(e.key.toLowerCase())
    }
  })

  on(document, 'visibilitychange', () => {
    if (document.hidden) pause(true)
  })

  function frame(now: number): RushFrameResult {
    const dt = !lastNow || now < lastNow ? 0 : (now - lastNow) / 1000
    lastNow = now
    if (game) {
      const activeFrame = game.frame(dt)
      if (activeFrame) return activeFrame
    } else if (!paused) {
      elapsed += dt
    }
    const floor: FloorId = '8F'
    const space = stage
    let shot: CinematicShot | undefined
    if (phase === 'film' && report) {
      const nextShot = elapsed >= run ? null : (stage.cinematic?.(elapsed, report.summary) ?? null)
      if (!nextShot) {
        finish()
      } else {
        shot = nextShot
        const [part, n] = cue(elapsed, report.summary)
        const caption = $('.rs-caption')
        if (caption && caption.textContent !== shot.caption) caption.textContent = shot.caption
        if (part !== prevCue[0] || n !== prevCue[1]) {
          if (part === 'count') sound('tick')
          if (part === 'score') {
            const [sKind, sArg] = scoreSound(Number(n), report.summary, Number(prevCue[1]))
            sound(sKind, sArg)
          }
          if (part === 'burst') {
            sound('boom')
            sound('applause')
          }
          if (part === 'result') sound(report.summary.rank === 1 ? 'rank' : 'flop')
          prevCue = [part, n]
        }
      }
    }
    if (!shot) {
      if (!paused && !quiet) previewTime += Math.min(0.14, dt)
      shot = stage.promo?.(previewTime)
    }
    return { floor, space, shot }
  }

  home()
  return {
    frame,
    destroy() {
      ctrl.abort()
      release()
      host.remove()
    },
  }
}
