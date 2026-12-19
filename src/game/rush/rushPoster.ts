// The Frontier • two-colour special edition. The type, illustration and
// newsprint are drawn synchronously so saving works offline on the first tap.
import type { RushReport } from './rushModel'

const paper = '#f5efdb'
const ink = '#1e211e'
const scarlet = '#be351d'
const serif = '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", serif'
const sans = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif'
const fig = '"Helvetica Neue", Arial, sans-serif'
const tau = 2 * Math.PI

interface PrintTools {
  path(d: string, fill?: string | null, stroke?: string | null, w?: number): void
  mark(d: string, w?: number, color?: string): void
  line(ax: number, ay: number, bx: number, by: number, w?: number, color?: string): void
  oval(x: number, y: number, a: number, b: number, color?: string, rotation?: number): void
  text(
    str: string,
    x: number,
    y: number,
    px: number,
    face?: string,
    weight?: number | string,
    color?: string,
    width?: number,
    spacing?: number,
    stroke?: number,
    stretch?: number,
  ): void
  dots(d: string, scale: number, fn: (x: number, y: number) => number, color?: string): void
  cuts(
    x: number,
    y: number,
    u: number,
    v: number,
    count: number,
    step: number,
    bow: number,
    w?: number,
    color?: string,
  ): void
  rand: () => number
}

function tools(c: CanvasRenderingContext2D, rand: () => number): PrintTools {
  function path(d: string, fill: string | null = ink, stroke: string | null = null, w = 1): void {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    if (stroke) {
      c.strokeStyle = stroke
      c.lineWidth = w
      c.stroke(p)
    }
  }
  const mark = (d: string, w = 1, color = ink) => path(d, null, color, w)
  function line(ax: number, ay: number, bx: number, by: number, w = 1, color = ink): void {
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.moveTo(ax, ay)
    c.lineTo(bx, by)
    c.stroke()
  }
  function oval(x: number, y: number, a: number, b: number, color = ink, rotation = 0): void {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, a, b, rotation, 0, tau)
    c.fill()
  }
  function text(
    str: string,
    x: number,
    y: number,
    px: number,
    face = sans,
    weight: number | string = 600,
    color = ink,
    width = 980,
    spacing = 0,
    stroke = 0,
    stretch = 1,
  ): void {
    c.save()
    c.translate(x, y)
    c.font = `${weight} ${px}px ${face}`
    c.textBaseline = 'alphabetic'
    c.textAlign = 'center'
    if ('letterSpacing' in c) {
      ;(c as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${spacing}px`
    }
    const m = c.measureText(str)
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || m.width
    const dy = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2
    const dx = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2
    c.scale(Math.min(stretch, width / Math.max(w, 1)), 1)
    c.fillStyle = color
    if (stroke) {
      c.lineWidth = stroke
      c.strokeStyle = color
      c.strokeText(str, dx, dy)
    }
    c.fillText(str, dx, dy)
    c.restore()
  }
  function dots(d: string, scale: number, fn: (x: number, y: number) => number, color = ink): void {
    c.save()
    c.clip(new Path2D(d))
    c.fillStyle = color
    c.beginPath()
    for (let j = 0; j < 620 / scale; j++) {
      for (let i = 0; i < 610 / scale; i++) {
        const x = scale * (i + 0.5 * (j % 2))
        const y = j * scale
        const r = fn(x, y) * scale
        if (r < 0.14) continue
        c.moveTo(x + r, y)
        c.arc(x, y, r, 0, tau)
      }
    }
    c.fill()
    c.restore()
  }
  function cuts(
    x: number,
    y: number,
    u: number,
    v: number,
    count: number,
    step: number,
    bow: number,
    w = 1,
    color = paper,
  ): void {
    c.strokeStyle = color
    for (let i = 0; i < count; i++) {
      const a = i * step
      const t = rand() * 4
      c.beginPath()
      c.moveTo(x + t, y + a)
      c.quadraticCurveTo(
        (x + u) * 0.5 + rand() * 3,
        (y + v) * 0.5 + bow + a,
        u - rand() * 4,
        v + a + rand() * 2,
      )
      c.lineWidth = w * (0.44 + rand())
      c.stroke()
    }
  }
  return { path, mark, line, oval, text, dots, cuts, rand }
}

function shockwave(
  c: CanvasRenderingContext2D,
  { path, oval, mark, line, dots, rand }: PrintTools,
): void {
  const x = 294
  const y = 276
  const disc = 'M 66 274 a 228 228 0 1 1 456 0 a 228 228 0 1 1 -456 0Z'
  path(disc, scarlet)
  dots(disc, 5.1, (a, b) => Math.max(0, 0.15 + (b - 122) / 958 + (a - 280) / 1700), paper)
  const ray = (dx: number, dy: number, r: number, spread = 0): [number, number] => [
    x + dx * r - dy * spread,
    y + dy * r + dx * spread,
  ]
  for (let i = 0; i < 192; i++) {
    const a = (tau * (i + rand() * 0.6)) / 192
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    const bound = Math.min(289 / Math.abs(dx), 265 / Math.abs(dy))
    const out = 236 + rand() * (bound - 239)
    const inside = 122 + rand() * 92
    const thin = 0.36 + rand() ** 3 * 3.6
    const p = ray(dx, dy, inside)
    const q = ray(dx, dy, out, -thin)
    const r = ray(dx, dy, out, thin)
    if (i % 3 === 0) {
      const tip = ray(dx, dy, out)
      path(`M${tip}L${ray(dx, dy, 174, thin * 2.4)} ${ray(dx, dy, 123, -thin)}Z`, ink)
    } else {
      path(`M${p}L${q} ${r}Z`, paper)
    }
    if (i % 4 === 0) {
      const [x1, y1] = ray(dx, dy, 228)
      const [x2, y2] = ray(dx, dy, out)
      line(x1, y1, x2, y2, 0.85, ink)
    }
    if (i % 2 === 0) {
      const [u, v] = ray(dx, dy, out - 4)
      oval(u, v, rand() * 2.3 + 0.4, rand() * 1.8 + 0.5, ink)
    }
  }
  mark('M78 384C-53 396 33 301 319 224C523 169 688 210 434 317', 4.7, ink)
  mark('M53 374C-15 336 195 245 366 218C570 180 626 240 454 314', 1.3, ink)
  mark('M36 344Q92 294 144 289 M453 300Q560 257 561 229', 3, paper)
  for (const [sx, sy, r] of [
    [99, 127, 26],
    [447, 118, 18],
    [498, 324, 17],
    [72, 427, 14],
    [358, 58, 12],
  ] as const) {
    c.save()
    c.translate(sx, sy)
    c.rotate(-0.17)
    c.scale(r / 18, r / 18)
    path('M0 -27 Q2 -2 18 0 Q2 2 0 27 Q-2 2 -18 0 Q-2 -2 0 -27Z', paper, ink, 1.4)
    c.restore()
  }
  function sheet(sx: number, sy: number, a: number, k: number): void {
    c.save()
    c.translate(sx, sy)
    c.rotate(a)
    c.scale(k, k)
    path('M-29 -31 Q-3 -39 29 -30 Q17 -4 32 39 Q4 30 -31 36 Q-19 11 -29 -31Z', paper, ink, 2.8)
    path('M-28 -31Q11 -39 29 -30 L32 -25Q14 -29 -28 -31', ink)
    mark('M-17 -22L19 -23 M-17 -17L8 -18', 2)
    mark('M-17 8L-10 4L-5 7L2 -2L6 3L16 -9', 3.4, scarlet)
    mark('M-16 13L16 13 M-17 18L15 18 M-17 23L8 23', 1.8)
    c.restore()
  }
  sheet(488, 86, 0.43, 0.93)
  sheet(53, 239, -0.58, 0.79)
  sheet(529, 392, 0.64, 0.61)
}

function chair(c: CanvasRenderingContext2D, t: PrintTools): void {
  const { path, oval, mark, line, cuts, rand } = t
  for (let i = 0; i < 44; i++) {
    const k = (i - 22) / 22
    const z = Math.sqrt(1 - k * k)
    const x = 305 + 44 * k
    const y = 545 + k * 38
    line(x - (190 + rand() * 64) * z, y, x + (178 + rand() * 66) * z, y - 14, 0.6 + rand() * 1.9)
  }
  c.save()
  c.translate(297, 310)
  c.rotate(-0.085)
  c.translate(-297, -310)
  const shape = (d: string, fill = ink, w = 3, edge = ink) => path(d, fill, edge, w)

  function wheel(x: number, y: number, rot: number, scale = 1): void {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.scale(scale, scale)
    shape('M-8 -33L7 -32L9 -14Q-22 -7 -16 3L-23 4Q-25 -16 -7 -22Z')
    oval(-6, -1, 19, 22, ink)
    oval(5, 2, 19, 21, ink)
    mark('M0 20Q-22 7 -6 -15Q-3 -19 6 -19 M-15 -15Q-27 -6 -20 5', 2, paper)
    oval(6, 2, 13, 16, paper)
    oval(7, 1, 11, 13, ink)
    oval(7, 1, 4, 5, paper)
    oval(7, 1, 2, 3, ink)
    path('M-20 -12Q1 -27 20 -14Q24 -9 22 -4Q6 -14 -18 -6Z', ink, paper, 1.7)
    c.restore()
  }

  wheel(174, 435, -0.22, 0.77)
  wheel(411, 426, 0.35, 0.76)
  shape('M170 411 Q178 395 215 393L307 411L391 391Q418 386 421 405L410 412L313 438L168 422Z')
  mark('M180 407Q198 397 219 399L268 411M337 412L396 397Q411 393 411 400', 3, paper)
  shape('M271 353L335 350L329 439Q305 453 282 440Z')
  shape('M286 351L320 348L318 398Q306 405 290 398Z', paper)
  line(310, 359, 307, 399, 5)
  line(295, 351, 298, 399, 1.2)
  mark('M281 407L286 432 M282 407Q302 416 324 406M322 416L322 429', 2.4, paper)
  wheel(115, 511, -0.33, 0.98)
  wheel(506, 485, 0.22, 1.03)
  wheel(327, 568, 0.11, 1.15)
  shape(
    'M282 421Q304 431 327 419Q412 421 508 446Q517 451 512 464L488 464Q422 452 333 454L342 535L302 537Q297 461 275 454Q181 467 132 486L104 481Q100 471 112 464Q175 440 282 421Z',
  )
  path(
    'M117 469Q209 434 279 431L253 440Q165 455 117 469 M325 427Q434 432 502 452Q425 444 326 439Z',
    paper,
  )
  path('M290 441Q304 448 312 523L319 529Q313 471 302 449Z', paper)
  mark('M145 470L226 450 M310 437L330 513 M320 444L468 453 M302 526L338 524', 1.8, paper)
  for (let i = 0; i < 16; i++)
    line(318 + i * 0.71, 477 + i * 3.2, 323 + i * 0.58, 471 + i * 3.2, 1, paper)
  shape('M180 296L427 296L398 347L316 374L267 365L224 340L177 328Z')
  cuts(214, 339, 310, 359, 4, 3, -2, 1.3)
  mark('M333 354L404 350L443 370', 8)
  mark('M330 351L403 347L444 367', 2, paper)
  shape('M430 358L458 367L451 381L421 369Z')
  mark('M430 362L452 370', 2, paper)
  shape('M362 330L364 361Q379 369 397 358L403 331Z')
  for (let i = 0; i < 8; i++) line(368 + i * 3.5, 342, 367 + i * 3.5, 360, 1.1, paper)

  const shell =
    'M166 284C163 227 116 152 112 86C110 66 118 55 139 52L263 39Q287 38 308 52Q324 66 323 89C320 146 332 192 359 242Q356 270 319 287L207 305Z'
  path(shell, ink, paper, 12)
  shape(shell, ink, 5)
  path('M128 67Q109 81 152 176Q131 108 133 86Q134 67 155 58Z', paper)
  mark('M124 112Q131 141 145 167 M151 186Q178 239 178 270', 2, paper)

  function pad(x: number, y: number, w: number, h: number, rise: number): void {
    c.save()
    c.translate(x, y)
    c.transform(1, -rise / w, 0.06, 1, 0, 0)
    const d = `M0 12 Q3 -3 29 -3Q${w * 0.48} -7 ${w - 14} 1Q${w + 7} 4 ${w} ${h - 6}Q${w - 7} ${h + 3} ${w - 28} ${h}Q${w * 0.55} ${h - 6} 23 ${h} Q1 ${h + 6} 0 12Z`
    path(d, ink, paper, 1.6)
    c.save()
    c.clip(new Path2D(d))
    path(`M2 21Q3 2 28 1L${w * 0.86} 2Q17 1 9 27Z`, paper)
    cuts(17, 5, w * 0.89, 7, 4, 2.8, -7, 1.1)
    for (let i = 0; i < 48; i++) {
      const a = 11 + rand() * (w - 20)
      const b = 4 + rand() * 5
      line(
        a,
        b,
        a - 1 - rand() * 4,
        b + rand() ** 2 * (a < 45 ? h * 0.66 : h * 0.39),
        0.64 + rand() * 0.96,
        paper,
      )
    }
    mark(`M5 26Q5 ${h - 3} 18 ${h - 3}M${w - 8} 4Q${w + 2} 14 ${w - 7} ${h - 11}`, 1.6, paper)
    cuts(w - 36, 7, w - 5, 12, 4, 3, 0, 0.82)
    c.restore()
    c.restore()
  }

  pad(134, 71, 179, 67, 19)
  pad(147, 139, 168, 41, 20)
  pad(157, 181, 164, 39, 19)
  pad(172, 221, 162, 36, 21)
  pad(181, 257, 167, 38, 22)
  mark('M145 77Q145 128 163 149 M283 52Q316 55 313 96', 2, paper)
  shape('M333 199L385 195L420 223L420 285L391 288L400 234L337 213Z')
  mark('M343 204L389 204L410 227L406 271', 3, paper)
  shape('M326 181Q333 171 355 176L430 206Q440 213 428 224L395 229L326 202Z', ink, 2.4, paper)
  path('M334 183L351 181L418 209L401 212Z', paper)
  mark('M333 191L393 216L420 212', 1.6, paper)
  shape(
    'M178 283L354 238Q393 241 472 280Q490 291 482 313L468 331Q394 355 310 360C271 357 187 325 178 306Z',
    ink,
    6,
    paper,
  )
  shape(
    'M179 286Q182 270 218 267L343 241Q371 235 462 278Q490 289 474 316Q468 332 292 340Q246 333 187 305Z',
    ink,
    2,
  )
  mark('M196 282Q296 338 321 331Q449 318 473 299 M310 336Q391 334 460 317', 2, paper)
  path('M204 277Q291 306 335 307Q403 303 462 284Q441 307 310 314Q254 305 204 277Z', paper)
  cuts(231, 275, 374, 250, 7, 2.4, -3, 1.22)
  cuts(279, 287, 407, 266, 7, 2.6, -1, 1.25)
  cuts(322, 302, 449, 280, 5, 2.15, 6, 1.35)
  for (let i = 0; i < 47; i++) {
    const a = 321 + i * 3
    const y = 316 - (a - 321) * 0.153
    line(a, y, a + rand() * 5, y + rand() * 11, 0.7, paper)
  }
  mark('M398 326L429 322 M254 335L301 352L375 345', 2, paper)
  shape(
    'M151 218Q158 197 169 207L181 269Q183 296 205 302L261 326Q277 328 275 309L267 250L290 242L304 323Q307 360 272 353Q221 338 174 315Q156 302 156 279Z',
    ink,
    3.8,
    paper,
  )
  mark('M161 217L168 284Q169 309 200 317L264 343Q299 354 294 318L282 255', 4, paper)
  mark('M170 264L173 286Q176 303 197 309 M284 289L288 329Q288 338 275 338', 1.6, paper)
  shape(
    'M132 210Q130 196 154 194Q170 192 195 203L286 237Q300 245 290 258L265 266Q249 264 133 222Z',
    ink,
    3.2,
    paper,
  )
  path('M142 203Q158 192 185 204L280 240L259 244Z', paper)
  mark('M138 211L257 254L287 246 M143 214L248 254', 1.9, paper)
  c.restore()
}

function deck(c: CanvasRenderingContext2D, textStr: string): string[] {
  const chars = Array.from(textStr.trim())
  c.font = `600 36px ${serif}`
  const width = (s: string) => c.measureText(s).width
  const flat = chars.join('')
  if (width(flat) < 974) return [flat]
  let best = Infinity
  let lines: string[] = [flat]
  for (let i = 1; i < chars.length; i++) {
    const a = chars.slice(0, i).join('').trim()
    const b = chars.slice(i).join('').trim()
    const left = width(a)
    const right = width(b)
    const penalty =
      (/[，。、？！；：]$/.test(a) ? 0 : 240) +
      (/^[，。；：！？》」”）]/.test(b) || /[“「《（]$/.test(a) ? 900 : 0) +
      (/[0-9a-z.]$/i.test(a) && /^[0-9a-z.]/i.test(b) ? 900 : 0)
    const cost = penalty + Math.abs(left - right) + Math.max(0, Math.max(left, right) - 940) * 4
    if (cost < best) {
      best = cost
      lines = [a, b]
    }
  }
  return lines
}

function distress(c: CanvasRenderingContext2D, rand: () => number): void {
  const image = c.getImageData(0, 0, 1080, 1440)
  const data = image.data
  for (let n = 0; n < data.length; n += 4) {
    const grain = (rand() - 0.52) * 14
    const wear = data[n + 1]! < 110 && rand() > 0.983 ? rand() * 80 : 0
    const v = grain + wear
    data[n] = data[n]! + v
    data[n + 1] = data[n + 1]! + v
    data[n + 2] = data[n + 2]! + v
  }
  c.putImageData(image, 0, 0)
  c.fillStyle = '#66471d22'
  for (let i = 0; i < 2400; i++)
    c.fillRect(1080 * rand(), 1440 * rand(), 0.5 + rand() ** 5 * 6, 0.5 + rand())
}

export function makePoster(report: RushReport): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1440
  const c = canvas.getContext('2d', { alpha: false })!
  let seedVal = 29981
  const rand = () => {
    seedVal = (Math.imul(1664525, seedVal) + 1013904223) >>> 0
    return seedVal / 4294967296
  }
  const { title, story, company, cash, channel, summary: s } = report
  const launch = { quiet: '官网静默上线', social: 'X 直播发布', hall: '现场发布会' }[channel]
  const tools2d = tools(c, rand)
  const { text, line, oval } = tools2d
  const points = (n: number) => Number(n).toFixed(1)
  const rule = (y: number, w = 1.8) => line(48, y, 1032, y, w)

  c.fillStyle = paper
  c.fillRect(0, 0, 1080, 1440)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  rule(37, 3)
  text('The Frontier', 174, 94, 43, 'Georgia,serif', 'italic 700', ink, 246)
  text('SAN FRANCISCO', 174, 136, 19, fig, 750, ink, 243, 3.8)
  text('前沿日报', 540, 112, 100, serif, 900, ink, 447, 8, 2.3)
  c.save()
  c.translate(914, 110)
  c.rotate(-0.065)
  c.strokeStyle = scarlet
  c.lineWidth = 4.8
  c.strokeRect(-86, -40, 172, 80)
  c.lineWidth = 1.3
  c.strokeRect(-79, -33, 158, 66)
  text('号外', 0, 0, 54, serif, 900, scarlet, 126, 7, 1.2)
  c.restore()
  rule(183, 6.4)
  rule(192, 1.5)
  text('2026.12.16', 151, 221, 29, 'Georgia,serif', 700, ink, 202, 1.75)
  text(`${company}   /   ${s.name}`, 540, 221, 31, sans, 650, ink, 535)
  text(launch, 929, 221, 29, sans, 600, ink, 195, 2)
  for (const x of [257, 823]) oval(x, 222, 3.7, 3.7)
  rule(250, 2.4)

  const len = Array.from(title).length
  const lines = deck(c, story)
  const headline = lines.length > 1 ? 139 : len <= 3 ? 159 : len < 6 ? 150 : 142
  text(
    title,
    540,
    lines.length > 1 ? 340 : 346,
    headline,
    serif,
    900,
    ink,
    965,
    Math.max(2, 31 - len * 4),
    1.9,
    Math.min(1.22, 960 / (len * headline)),
  )
  lines.forEach((str, i) => {
    text(str, 540, lines.length === 1 ? 466 : 445 + 45 * i, 36, serif, 600, ink, 957, 1.5)
  })

  c.save()
  c.translate(44, 518)
  shockwave(c, tools2d)
  chair(c, tools2d)
  c.restore()

  const X = 836
  text('瘫坐指数', X, 585, 53, serif, 900, ink, 258, 5, 1.15)
  for (const side of [-1, 1]) {
    line(X + side * 139, 579, X + side * 194, 579, 3.7)
    line(X + side * 139, 588, X + side * 194, 588, 1.4)
  }
  text(
    points(s.index),
    X,
    732,
    235,
    'Impact,"Avenir Next Condensed","Arial Black",sans-serif',
    900,
    scarlet,
    392,
    0,
    2,
    1.14,
  )
  const rank = s.tied ? `全球并列第 ${s.rank} 名` : `全球第 ${s.rank} 名`
  c.fillStyle = ink
  c.fillRect(642, 863, 388, 82)
  text(rank, X, 903, 46, sans, 760, paper, 350, 1.8)
  const gap = Number(s.gap.toFixed(1))
  const delta =
    gap === 0 ? '与对手打平' : `${gap > 0 ? '领先 ' : '落后 '}${points(Math.abs(gap))} 点`
  text(`对手最高  ${points(s.leader)}`, X, 990, 34, sans, 550, ink, 382, 1)
  text(delta, X, 1057, 51, serif, 900, scarlet, 380, 2.2, 1)
  rule(1134, 5.3)
  rule(1143, 1.55)

  const stats: readonly (readonly [string, string, string])[] = [
    ['智能指数', points(s.intelligence), s.pledge ? `承诺 ${s.pledge} 分` : '未作承诺'],
    ['API 定价', `$${s.price}`, '美元 / 百万 token'],
    ['舆论好评', `${s.sentiment}%`, '发布当晚'],
    [
      '首夜结余',
      `${cash < 0 ? '−' : ''}${(Math.abs(cash) / 10).toLocaleString('en-US')}`,
      '亿美元',
    ],
  ]
  stats.forEach(([label, value, unit], i) => {
    const x = 171 + i * 246
    if (i) line(x - 123, 1172, x - 123, 1300, 1.6)
    text(label, x, 1192, 30, sans, 600, ink, 209, 2.3)
    text(value, x, 1247, 56, fig, 780, i === 3 && cash < 0 ? scarlet : ink, 208)
    text(unit, x, 1301, 24, sans, 550, ink, 215, 0.35)
  })
  rule(1336, 2.35)
  text('震惊瘫坐模拟器  ·  极速模式', 297, 1375, 33, serif, 850, ink, 498, 1.8, 0.5)
  text('游戏推演', 951, 1375, 30, sans, 700, scarlet, 153, 2.6)
  line(568, 1374, 843, 1374, 1.5)
  distress(c, rand)
  canvas.setAttribute('role', 'img')
  canvas.setAttribute(
    'aria-label',
    `前沿日报 2026.12.16，${company}，${title}。${story} 瘫坐指数 ${points(s.index)}，${rank}，首夜结余 ${cash / 10} 亿美元。游戏推演`,
  )
  return canvas
}
