import type { SoundPlayer } from '../engine/core/AudioEngine'
import {
  cue,
  decisiveFactor,
  goldMargin,
  margin,
  peak,
  points,
  scoreSound,
  verdict,
} from '../game/simulation/cues'
import {
  type FactorKey,
  originalTrial,
  type RehearsalInput,
  type RehearsalSummary,
  referencePrice,
  rehearsal,
  type TrialParams,
  weights,
} from '../game/simulation/impact'
import { esc, icon } from './interface'

type TrialKey = keyof TrialParams

export interface ImpactViewState extends RehearsalInput {
  trial?: Partial<TrialParams> | undefined
}

export interface ImpactViewOptions {
  state?: ImpactViewState | undefined
  stage?: boolean | undefined
  close?: (() => void) | undefined
  apply?: (() => void) | undefined
  sound?: SoundPlayer | undefined
}

const presets: readonly (readonly [string, Partial<TrialParams>])[] = [
  ['原方案', {}],
  ['半价突袭', { price: 4 }],
  ['价格翻倍', { price: 16 }],
  ['舆论反噬', { sentiment: 24, heat: 98 }],
  ['高分翻车', { intelligence: 72, price: 24, sentiment: 32, heat: 92, pledge: 75 }],
]

const knobs: readonly (readonly [TrialKey, string, number, number, number])[] = [
  ['intelligence', '智能指数', 0, 100, 0.1],
  ['price', 'API 价格', 0, 30, 0.1],
  ['sentiment', '正面舆情', 0, 100, 1],
  ['heat', '讨论热度', 0, 100, 1],
  ['users', '用户满意度', 0, 100, 1],
  ['trust', '公司公信力', 0, 100, 1],
  ['pledge', '承诺智能指数', 0, 100, 0.1],
]

const labels: Record<FactorKey, string> = {
  intelligence: '智能',
  affordability: '价格',
  opinion: '舆论',
  users: '满意度',
  trust: '公信力',
}

const fmt = (key: TrialKey, v: number): string =>
  key === 'price'
    ? '$' + v
    : key === 'sentiment'
      ? v + '%'
      : key === 'pledge' && !v
        ? '未承诺'
        : key === 'intelligence' || key === 'pledge'
          ? points(v)
          : String(v)

function reason(s: RehearsalSummary): string {
  if (s.penalty) {
    return (
      '智能指数比承诺低 ' +
      points(s.pledge - s.intelligence) +
      '，失约扣 ' +
      points(s.penalty) +
      ' 分。'
    )
  }
  if (s.sentiment < 50) return '差评占多数。热度越高，舆论项失分越多。'
  if (s.sentiment === 50) return '好坏各半，再多热搜也无法抬高舆论项。'
  if (s.price > referencePrice && s.gap < 0) {
    return '涨价让价格项少了 ' + points(weights.affordability / 2 - s.parts.affordability) + ' 分。'
  }
  if (s.price < referencePrice) {
    return (
      '比定价 $8 时多拿 ' +
      points(s.parts.affordability - weights.affordability / 2) +
      ' 分。别忘了算一算电费。'
    )
  }
  return decisiveFactor(s).replace(/^彩排完成　·　/, '') + '。'
}

// A live waveform around the readout. The peaks draw higher as the index rises.
function spectrum(canvas: HTMLCanvasElement): {
  paint: (level?: number, tint?: string) => void
  dispose: () => void
} {
  const ctx = canvas.getContext('2d')!
  let value = 0
  let color = ''
  function paint(level = value, tint = color): void {
    value = level
    color = tint
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.min(devicePixelRatio || 1, 2)
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    ctx.setTransform((ratio * w) / 570, 0, 0, (ratio * h) / 250, 0, 0)
    ctx.clearRect(0, 0, 570, 250)
    const glow = ctx.createRadialGradient(285, 119, 5, 285, 119, 315)
    glow.addColorStop(0, tint + '05')
    glow.addColorStop(0.62, tint + '0b')
    glow.addColorStop(1, tint + '00')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, 570, 250)
    ctx.globalCompositeOperation = 'lighter'
    const k = level / 100
    for (const side of [-1, 1]) {
      ctx.save()
      ctx.translate(285, 129)
      ctx.scale(side, 1)
      const light = ctx.createRadialGradient(243, -2, 0, 243, -2, 111)
      light.addColorStop(0, tint + '34')
      light.addColorStop(0.48, tint + '0f')
      light.addColorStop(1, tint + '00')
      ctx.fillStyle = light
      ctx.fillRect(132, -113, 220, 222)
      for (let i = 0; i < 41; i++) {
        const a = (i - 20) / 20
        ctx.beginPath()
        for (let j = 0; j <= 99; j++) {
          const x = 102 + 1.92 * j
          const t = j / 99
          const y =
            Math.sin(t * 6.8 - 1.9 * a + 0.4 + side * 0.33) *
              Math.sin(t * 4.85 + 0.5 + a * 0.88) *
              t *
              (42 + 90 * k) +
            a * t * 23 +
            7 * Math.sin(5 * t) +
            3 * Math.cos(26 * t) * k
          ctx.lineTo(x, y)
        }
        ctx.lineWidth = i % 10 === 0 ? 1 : 0.56
        ctx.strokeStyle = tint + (i % 10 === 0 ? '7a' : '3c')
        ctx.stroke()
      }
      for (let j = 0; j < 320; j++) {
        const x = 115 + 173 * ((j * 1.61803399) % 1)
        const a = Math.sin(145.23 * j + side * 2)
        const y = (x - 110) * a * (0.28 + k * 0.46) * Math.cos(j * 32)
        const size = 0.52 + 1.2 * Math.abs(Math.sin(j * 4.7)) ** 8
        ctx.fillStyle = tint + (j % 6 ? '60' : 'ac')
        ctx.fillRect(x, y, size, size)
      }
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'destination-out'
    const cut = ctx.createLinearGradient(0, 0, 570, 0)
    const stops: readonly (readonly [number, number])[] = [
      [0, 0],
      [0.22, 0],
      [0.34, 1],
      [0.66, 1],
      [0.78, 0],
      [1, 0],
    ]
    for (const [pos, a] of stops) cut.addColorStop(pos, 'rgba(0,0,0,' + a + ')')
    ctx.fillStyle = cut
    ctx.fillRect(0, 0, 570, 250)
    ctx.globalCompositeOperation = 'source-over'
  }
  const observer = new ResizeObserver(() => paint())
  observer.observe(canvas)
  return { paint, dispose: () => observer.disconnect() }
}

export function mountImpact(
  host: HTMLElement,
  { state = {}, stage = false, close, apply, sound = () => {} }: ImpactViewOptions = {},
): () => void {
  const name = esc(state.model || 'CHAIR-2')
  const form: TrialParams = { ...originalTrial, ...state.trial }
  let result: RehearsalSummary = rehearsal({ ...state, trial: form })
  let raf = 0
  let playing = false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

  host.innerHTML = `<section class="ix" aria-label="瘫坐指数试算">
  <header><svg width="26" height="26" viewBox="0 0 30 30" aria-hidden="true"><path d="M2 16h5l3-10 5 19 4-16 3 10 2-3h4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <h1>发布推演</h1><b>${name}</b>
    <span>模拟数据</span>${close ? `<button data-back aria-label="关闭试算">${icon('close')}</button>` : ''}
  </header>
  <div class="ix-body">
   <section class="ix-meter">
    <canvas aria-hidden="true"></canvas>
    <div class="ix-readout">
      <h2>瘫坐指数</h2>
      <output data-total></output>
      <strong data-verdict></strong>
      <p data-reason></p>
    </div>
   </section>
   <section class="ix-table">
    <h2>模拟总榜 <small>按瘫坐指数排名</small></h2>
    <table><thead><tr><th>排名</th><th>模型</th><th>智能指数</th><th>API 价格</th><th>正面舆情</th><th>瘫坐指数</th></tr></thead><tbody></tbody></table>
   </section>
   <section class="ix-tune">
    <h2>彩排方案 <button class="ix-info" aria-expanded="false">计算规则 ${icon('arrow')}</button></h2>
    <div class="ix-form">
     <div class="ix-options">${presets.map(([label], i) => `<button data-preset="${i}">${label}</button>`).join('')}</div>
     <div class="ix-sliders">${knobs
       .map(
         ([key, label, min, max, step]) => `
       <label><span>${label}</span><input type="range" name="${key}" aria-label="${label}" min="${min}" max="${max}" step="${step}"><output data-value="${key}"></output></label>`,
       )
       .join('')}</div>
     <small>API 按每百万 token 计价。承诺设为 0 表示未发预告。</small>
    </div>
    <div class="ix-rules" hidden>
     <h3>五项加权，再扣失约分</h3>
     <p>智能指数只代表选定评测中的表现。不同题库会偏向不同能力，定价和宣传都无法改变它。</p>
     <p>价格优势 = 100 × ${referencePrice} ÷（${referencePrice} + API 价格）。$${referencePrice} 是本轮参考价。免费时价格项满分。</p>
     <p>舆论 = 50 +（正面舆情百分数 − 50）×（0.5 + 热度 ÷ 200）。热度会放大好评和差评。</p>
     <p>满意度反映实际使用体验，公信力反映过往履约记录。承诺智能指数每落空 1 分，另扣 2 分，最多扣 12 分。</p>
     <p>各项用原值计算，结果限定在 0 至 100，保留一位小数。同分并列。领先原榜首至少 3.0 分，触发金色演出。</p>
    </div>
    <div class="ix-parts"><h3>分项贡献 <span data-loss></span></h3>
     <div>${(Object.entries(labels) as [FactorKey, string][])
       .map(
         ([key, label]) =>
           `<div>${label}<small>${weights[key]}%</small><b data-part="${key}"></b></div>`,
       )
       .join('')}</div>
    </div>
   </section>
  </div>
  <footer><small>${apply ? '试算仅用于本次彩排，已上线模型的排名保持不变。' : '离线试算 · 所有数据均为游戏设定'}</small>
   <button data-replay>预演开榜</button>${apply ? `<button data-apply>${stage ? '用这套方案开场' : '应用到 8F 彩排'} ${icon('arrow')}</button>` : ''}
  </footer>
 </section>`

  const $ = <T extends Element = HTMLElement>(selector: string): T =>
    host.querySelector(selector) as T
  const el = $('.ix')
  const display = $<HTMLOutputElement>('[data-total]')
  const line = $('[data-verdict]')
  const explain = $('[data-reason]')
  const graph = spectrum($<HTMLCanvasElement>('canvas'))
  const sliders = [...el.querySelectorAll<HTMLInputElement>('input')]
  const presetsUI = [...el.querySelectorAll<HTMLButtonElement>('[data-preset]')]
  const tint = (s: RehearsalSummary): string =>
    margin(s) >= goldMargin ? '#ffcd83' : margin(s) < 0 ? '#ffa08c' : '#85f2d8'

  function draw(v: string, color: string, rank: string, caption: string): void {
    el.style.setProperty('--signal', color)
    display.textContent = v
    line.textContent = rank
    explain.textContent = caption
    graph.paint(parseFloat(v) || 0, color)
  }

  function render(): void {
    result = rehearsal({ ...state, trial: form })
    const s = result
    draw(
      points(s.index),
      tint(s),
      `${s.tied ? '并列' : ''}第 ${s.rank} 名　·　${verdict(s)}`,
      reason(s),
    )
    for (const field of sliders) {
      const key = field.name as TrialKey
      const v = form[key]
      const label = fmt(key, v)
      field.value = String(v)
      field.setAttribute('aria-valuetext', label)
      field.style.setProperty('--at', (v / Number(field.max)) * 100 + '%')
      $('[data-value="' + key + '"]').textContent = label
    }
    presetsUI.forEach((btn, i) => {
      const preset = presets[i]
      if (!preset) return
      const option: TrialParams = { ...originalTrial, ...preset[1] }
      btn.setAttribute('aria-pressed', String(knobs.every(([k]) => form[k] === option[k])))
    })
    for (const [key, v] of Object.entries(s.parts)) {
      $('[data-part="' + key + '"]').textContent = points(v)
    }
    const lossEl = $('[data-loss]')
    lossEl.textContent = s.penalty ? '失约 −' + points(s.penalty) : '无失约扣分'
    lossEl.classList.toggle('ix-penalty', s.penalty > 0)
    $('tbody').innerHTML = s.board
      .map(
        (v) => `<tr${v.player ? ' class="ix-mine"' : ''}>
   <td>${v.tied ? '=' : ''}${String(v.rank).padStart(2, '0')}</td><th scope="row">${esc(v.name)}</th><td>${points(v.intelligence)}</td><td>$${v.price}</td><td>${v.sentiment}%</td><td>${points(v.index)}</td></tr>`,
      )
      .join('')
  }

  function stop(): void {
    if (!playing) return
    cancelAnimationFrame(raf)
    playing = false
    el.classList.remove('ix-playing')
    $('[data-replay]').textContent = '预演开榜'
    render()
  }

  function replay(): void {
    if (playing) {
      stop()
      return
    }
    playing = true
    el.classList.add('ix-playing')
    $('[data-replay]').textContent = '结束预演'
    el.scrollTop = 0
    const s = result
    const start = performance.now()
    let last = ''
    let previous = Number.NaN
    sound('launch')
    function frame(now: number): void {
      const t = (now - start) / 1000 + 3.75
      if (t > peak + 2.15) {
        stop()
        return
      }
      const frameCue = cue(t, s)
      const phase = frameCue[0]
      const n = Number(frameCue[1] ?? 0)
      const word = frameCue[2] ?? ''
      const key = phase + String(n)
      if (key !== last) {
        last = key
        const final = phase !== 'score'
        draw(
          points(n),
          final ? tint(s) : '#aaddff',
          word || '原榜首 ' + points(s.leader),
          final ? verdict(s) : s.name + '　/　模拟开榜',
        )
        if (!reduced && word) {
          display.animate([{ transform: 'scale(1.11)' }, { transform: 'scale(1)' }], {
            duration: 325,
            easing: 'ease-out',
          })
        }
        if (final) sound(phase === 'burst' ? 'boom' : margin(s) < 0 ? 'flop' : 'rank')
        else {
          const [kind, arg] = scoreSound(n, s, previous)
          sound(kind, arg)
        }
        previous = n
      }
      raf = requestAnimationFrame(frame)
    }
    frame(start)
  }

  el.addEventListener('input', (e) => {
    const target = e.target
    if (!(target instanceof HTMLInputElement) || target.type !== 'range') return
    const value = target.valueAsNumber
    stop()
    form[target.name as TrialKey] = value
    render()
  })

  el.addEventListener('click', (e) => {
    const b = e.target instanceof Element ? e.target.closest<HTMLButtonElement>('button') : null
    if (!b) return
    if (b.hasAttribute('data-replay')) {
      replay()
      return
    }
    stop()
    sound('tap')
    if (b.hasAttribute('data-back')) {
      close?.()
      return
    }
    if (b.hasAttribute('data-apply')) {
      state.trial = { ...form }
      apply?.()
      return
    }
    if (b.classList.contains('ix-info')) {
      const rulesEl = $('.ix-rules')
      const formEl = $('.ix-form')
      const open = rulesEl.hidden
      rulesEl.hidden = !open
      formEl.hidden = open
      b.setAttribute('aria-expanded', String(open))
      b.innerHTML = (open ? '调整参数' : '计算规则') + ' ' + icon('arrow')
      return
    }
    if (b.dataset.preset !== undefined) {
      const preset = presets[Number(b.dataset.preset)]
      if (preset) Object.assign(form, originalTrial, preset[1])
      render()
      if (!reduced) {
        display.animate(
          [
            { transform: 'translateY(5px)', opacity: 0.5 },
            { transform: 'translateY(0)', opacity: 1 },
          ],
          { duration: 220 },
        )
      }
    }
  })

  render()
  return () => {
    cancelAnimationFrame(raf)
    graph.dispose()
  }
}
