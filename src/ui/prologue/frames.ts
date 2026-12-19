import badge from './badge.webp'
import closeai from './closeai.webp'
import decision from './decision.webp'
import door from './door.webp'
import reply from './reply.webp'
import seasons from './seasons.webp'
import seat from './seat.webp'
import type { Frame } from './story'
import training from './training.webp'

// Each WebP holds two 2:1 shots, top then bottom. Coordinates match the painted set.
const width = 1254
const height = 627
type Brush = CanvasRenderingContext2D
const clamp = (x: number) => Math.max(0, Math.min(1, x))
const ease = (x: number) => (1 - Math.cos(Math.PI * clamp(x))) / 2

export function loadArt() {
  function pair(src: string, priority: 'auto' | 'high' = 'auto') {
    const img = new Image()
    img.decoding = 'async'
    img.fetchPriority = priority
    img.src = src
    return [
      { img, y: 0 },
      { img, y: height },
    ] as const
  }
  const [tower, meeting] = pair(closeai, 'high')
  const [director, lanyard] = pair(decision)
  const [question, id] = pair(badge)
  const [crossing, sign] = pair(door)
  const [team, monitor] = pair(training)
  const [winter, spring] = pair(seasons)
  const [mail, friends] = pair(reply)
  const [board, chair] = pair(seat)
  return {
    tower,
    meeting,
    director,
    question,
    lanyard,
    badge: id,
    crossing,
    door: sign,
    team,
    monitor,
    winter,
    spring,
    mail,
    reply: friends,
    rematch: board,
    board,
    seat: chair,
  }
}

// Every movement is a function of soundtrack time so seeking and resuming are deterministic.
function rain(p: Brush, t: number) {
  p.save()
  for (let layer = 1; layer <= 3; layer++) {
    p.lineWidth = layer * 0.41
    p.strokeStyle = `rgba(205,227,255,${0.065 + 0.045 * layer})`
    p.beginPath()
    for (let i = 0; i < 750 / layer; i++) {
      const h = 8 * layer + (i % 6)
      const y = ((i * 193 + t * (520 + layer * 266 + (i % 11) * 30)) % 690) - 32
      const x = ((i * 443 + layer * 101) % 1410) - y * 0.16
      p.moveTo(x, y)
      p.lineTo(x - h * 0.16, y + h)
    }
    p.stroke()
  }
  for (let i = 0; i < 82; i++) {
    const age = (t * 1.95 + i * 0.33) % 1
    const x = (i * 387 + Math.floor(t * 1.95 + i * 0.33) * 107) % width
    const y = 493 + ((i * 149) % 138)
    if (x < 135 || (x > 323 && x < 421 && y < 570)) continue
    p.globalAlpha = 0.74 * (1 - age)
    p.beginPath()
    p.ellipse(x, y, 2 + age * 13, 0.5 + age * 2.4, 0, 0, Math.PI * 2)
    p.stroke()
  }
  p.restore()
}

function particles(p: Brush, t: number, snow: boolean) {
  p.save()
  p.fillStyle = snow ? '#eff7ff' : '#ffe5a5'
  for (let i = 0; i < (snow ? 190 : 50); i++) {
    const depth = ((i * 73) % 101) / 100
    const x = ((i * 223 + t * (snow ? 26 : 6) * depth) % 1320) - 33 + Math.sin(t + i) * 15
    const y = (i * 97 + t * (snow ? 52 + depth * 81 : 15)) % 650
    p.globalAlpha = (0.55 + Math.sin(i + t * 1.2) * 0.38) * (snow ? 0.8 : 0.46)
    p.beginPath()
    p.arc(x, snow ? y - 10 : 638 - y, 0.7 + depth ** 4 * (snow ? 3 : 1.55), 0, Math.PI * 2)
    p.fill()
  }
  p.restore()
}

function glow(p: Brush, x: number, y: number, radius: number, color: string, opacity: number) {
  p.save()
  p.globalAlpha = clamp(opacity)
  p.globalCompositeOperation = 'screen'
  const light = p.createRadialGradient(x, y, 0, x, y, radius)
  light.addColorStop(0, color)
  light.addColorStop(1, 'transparent')
  p.fillStyle = light
  p.fillRect(x - radius, y - radius, radius * 2, radius * 2)
  p.restore()
}

function nameplate(p: Brush, name: string, x: number, y: number, max: number, family: string) {
  p.textAlign = 'center'
  p.textBaseline = 'middle'
  p.font = `bold 66px ${family}`
  const scale = Math.min(1, max / p.measureText(name).width)
  p.font = `bold ${Math.floor(66 * scale)}px ${family}`
  p.fillText(name, x, y, max)
}

const firstWinRate = 20
const newWinRate = 53

function monitor(p: Brush, t: number) {
  glow(p, 620, 320, 590, '#285c87', 0.28)
  p.fillStyle = '#e5f4ff'
  p.font = '600 31px system-ui'
  p.fillText('首轮盲测', 271, 164)
  p.fillStyle = '#a8c6de'
  p.font = '500 21px system-ui'
  p.textAlign = 'right'
  p.fillText('匿名二选一　·　1,000 票', 951, 162)
  p.fillStyle = '#8dbae344'
  p.fillRect(271, 193, 680, 1)

  const reveal = ease((t - 0.42) / 1.45)
  function result(label: string, rate: number, y: number, color: string) {
    p.textAlign = 'left'
    p.font = '500 26px system-ui'
    p.fillStyle = '#dcebf8'
    p.fillText(label, 271, y)
    p.fillStyle = '#264158'
    p.fillRect(271, y + 21, 680, 12)
    p.fillStyle = color
    p.fillRect(271, y + 21, 680 * (rate / 100) * reveal, 12)
    p.textAlign = 'right'
    p.font = '600 48px monospace'
    p.globalAlpha = reveal
    p.fillText(`${rate}%`, 951, y)
    p.globalAlpha = 1
  }
  result('我们的首版模型', firstWinRate, 268, '#ffcb90')
  result('主流模型', 100 - firstWinRate, 389, '#97d8ff')
}

function rematch(p: Brush, t: number) {
  const progress = ease(t / 1.95)
  const rate = Math.round(firstWinRate + (newWinRate - firstWinRate) * progress)
  p.textAlign = 'center'
  p.fillStyle = '#b3d0ea'
  p.font = '500 27px system-ui'
  p.fillText('新 版 盲 测 胜 率', 626, 154)
  p.fillStyle = '#ffe2a8'
  p.font = '600 89px monospace'
  p.fillText(`${rate}%`, 626, 270)
  p.fillStyle = '#b3d0ea'
  p.font = '500 21px system-ui'
  p.fillText(`同一对手　／　首版 ${firstWinRate}%`, 626, 334)
  glow(p, 621, 247, 220, '#eab76d', 0.26 * ease((t - 1.5) / 0.35))
}

function billboard(p: Brush, t: number, company: string) {
  p.textAlign = 'center'
  p.fillStyle = '#ffe1ac'
  p.font = '600 28px system-ui'
  p.fillText('中 关 谷　 /　 主 流 模 型 榜', 626, 151)
  p.fillStyle = '#91c1e767'
  p.fillRect(345, 182, 561, 1)
  p.globalAlpha = ease((t - 1.53) / 0.54)
  p.fillStyle = '#fffcf4'
  p.shadowBlur = 16
  p.shadowColor = '#89c7fe80'
  nameplate(p, company, 626, 256, 633, 'system-ui')
  p.shadowBlur = 0
  p.globalAlpha = ease((t - 1.94) / 0.5)
  p.fillStyle = '#97d2f9'
  p.font = '500 24px system-ui'
  p.fillText('2025　·　首次入榜', 626, 347)
  p.fillStyle = '#040b2152'
  for (let y = 100; y < 390; y += 4) p.fillRect(293, y, 664, 1)
}

// A gentle camera move keeps the live lettering and lighting locked to the background.
export function paintFrame(
  p: Brush,
  art: ReturnType<typeof loadArt>,
  { scene, age: t, ratio }: Frame,
  company: string,
) {
  const { img, y } = art[scene]
  p.save()
  p.scale(p.canvas.width / width, p.canvas.height / height)
  p.fillStyle = '#060b15'
  p.fillRect(0, 0, width, height)

  const pullBack = scene === 'crossing' || scene === 'winter' || scene === 'seat'
  const amount = scene === 'question' || scene === 'door' ? 0.105 : 0.052
  const zoom =
    scene === 'rematch'
      ? 1.19 + 0.58 * (1 - ease(ratio))
      : scene === 'board'
        ? 1.19 - 0.17 * ease(ratio)
        : 1.012 + (pullBack ? 1 - ratio : ratio) * amount
  const focusX = scene === 'tower' || scene === 'winter' ? 912 : width / 2
  const focusY = scene === 'board' || scene === 'rematch' ? 222 : height / 2
  p.translate(focusX * (1 - zoom), focusY * (1 - zoom))
  p.scale(zoom, zoom)
  if (img.complete && img.naturalWidth) {
    p.drawImage(img, 0, y, width, height, 0, 0, width, height)
  }
  switch (scene) {
    case 'tower':
      rain(p, t)
      glow(p, 225, 176, 147, '#ffb04f', 0.18 + 0.04 * Math.sin(t * 1.7))
      break
    case 'meeting':
    case 'question':
    case 'lanyard':
    case 'director':
      glow(p, 336, 198, 630, '#74baf7', 0.055 * (1 + Math.cos(2 * t)))
      break
    case 'badge':
      glow(p, 738, 341, 300, '#ffcf88', 0.26 * (1 - ease(t / 0.5)))
      break
    case 'crossing':
      glow(p, 206, 63, 680, '#ffd686', 0.15 + 0.46 * (1 - ease(t / 1.6)))
      particles(p, t, false)
      break
    case 'door':
      p.fillStyle = '#29252a'
      nameplate(p, company, 651, 256, 465, '"Kaiti SC", KaiTi, STKaiti, serif')
      particles(p, t, false)
      break
    case 'team':
      glow(p, 950, 205, 492, '#86d1ff', 0.12 + 0.044 * Math.sin(t * 6))
      break
    case 'monitor':
      monitor(p, t)
      break
    case 'winter':
      particles(p, t, true)
      break
    case 'spring':
      glow(p, 454, 88, 580, '#ffda94', 0.22 * (1 - ratio))
      break
    case 'mail':
      glow(p, 577, 293, 159, '#b5ffff', 0.15 + 0.56 * Math.exp(-((t - 2.6) ** 2) * 11))
      break
    case 'reply':
    case 'seat':
      particles(p, t, false)
      break
    case 'rematch':
      rematch(p, t)
      break
    case 'board':
      billboard(p, t, company)
      break
  }
  p.restore()
}
