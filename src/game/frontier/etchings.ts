// Three inks. Positions are composed on a 760 by 220 point engraving plate.
const paper = '#f5f2e8'
const ink = '#202722'
const red = '#c04227'
const tau = Math.PI * 2

type Point = readonly [number, number]
type Vec3 = readonly [number, number, number]

const round = (n: number): number => Math.round(n * 10) / 10
const at = (x: number, y: number): string => round(x) + ' ' + round(y)
const repeat = (n: number, fn: (i: number) => string): string =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
const path = (d: string, c = ink, w = 1, fill = 'none', extra = ''): string =>
  `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="${fill}" ${extra}/>`
const circle = (x: number, y: number, r: number, fill = paper, c = ink, w = 1): string =>
  `<circle cx="${round(x)}" cy="${round(y)}" r="${round(r)}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`
const label = (
  s: string | number,
  x: number,
  y: number,
  size = 13,
  c = ink,
  italic = false,
): string =>
  `<text x="${x}" y="${y}" font-family="Baskerville,Georgia,'Times New Roman',serif" text-anchor="middle" font-size="${size}" fill="${c}"${italic ? ' font-style="italic"' : ''}>${s}</text>`
const transform = (t: string, body: string): string => '<g transform="' + t + '">' + body + '</g>'
const dash = 'stroke-dasharray="4 4"'
const cross = (x: number, y: number, n = 6, c = ink): string =>
  path(`M${x - n} ${y}h${2 * n}M${x} ${y - n}v${2 * n}`, c, 0.8)
const points = (arr: readonly Point[]): string => 'M' + arr.map(([x, y]) => at(x, y)).join(' ')

// Euler acceleration of the alternating Dirichlet series. The highlighted
// section is the complex trace of zeta on Re(s) = 1/2.
function riemann(): string {
  const coeffs: number[] = Array(56).fill(0)
  let probability = 2 ** -56
  let tail = 1
  for (let k = 0; k < 56; k++) {
    tail -= probability
    coeffs[k] = tail * (k % 2 ? -1 : 1)
    probability *= (56 - k) / (k + 1)
  }
  const log = coeffs.map((_, k) => Math.log(k + 1))
  const count = 106
  const steps = 24
  const trig = Array.from({ length: count }, (_, i) => {
    const t = 11 + (i * 20) / (count - 1)
    return { cos: log.map((l) => Math.cos(l * t)), sin: log.map((l) => Math.sin(l * t)) }
  })
  function curve(j: number): Point[] {
    const sigma = 0.5 + j * 0.044
    const terms = coeffs.map((q, i) => q * Math.exp(-log[i]! * sigma))
    return trig.map(({ cos, sin }, i): Point => {
      let a = 0
      let b = 0
      for (let k = 0; k < terms.length; k++) {
        a += terms[k]! * cos[k]!
        b -= terms[k]! * sin[k]!
      }
      const x = 1 - 2 ** (1 - sigma) * cos[1]!
      const y = 2 ** (1 - sigma) * sin[1]!
      const q = x * x + y * y
      const u = (a * x + b * y) / q
      const v = (b * x - a * y) / q
      return [69 + (i * 611) / (count - 1) + j * 3.64 + u * 13, 125 - j * 2.38 - v * 19.7 - u * 8.4]
    })
  }
  const traces = Array.from({ length: steps + 1 }, (_, i) => curve(i - 12))
  let out = path('M42 125H726l-8 -3m8 3l-8 3M67 195V19l-3 9m3 -9l3 9M24 165L160 42', ink, 0.92)
  out += path(
    repeat(62, (i) => `M${69 + i * 10} 125v${i % 5 ? 3 : 6}`) +
      repeat(15, (i) => `M67 ${40 + i * 10}h-4`),
    ink,
    0.66,
  )
  out += label('Im', 47, 25, 15, ink, true) + label('t', 724, 146, 17, ink, true)
  out += label('ζ (½ + it)', 581, 28, 21, red, true)
  for (let j = steps; j >= 0; j--) {
    const row = traces[j]!
    out += path(points(row), ink, j % 7 === 0 ? 1.45 : 0.76)
  }
  const grid = repeat(36, (i) =>
    points(traces.filter((_, j) => j % 2 === 0).map((row) => row[i * 3]!)),
  )
  out += path(grid, ink, 0.51)
  const cut = points(traces[12]!)
  out += path(cut, paper, 4) + path(cut, red, 2.2)
  for (const z of [14.134725, 21.02204, 25.010858, 30.424876]) {
    const x = round(69 + ((z - 11) * 611) / 20)
    out += path(`M${x} 125V185`, red, 1, 'none', dash)
    out += circle(x, 125, 4.6, red, paper, 1.55) + label(z.toFixed(3), x, 201, 14, red)
  }
  return out
}

function goldbach(): string {
  const primes = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59]
  const abscissa = (n: number): number => 50 + n * 11
  const base = 164
  function bridge(a: number, b: number): string {
    const start = abscissa(a)
    const end = abscissa(b)
    const r = (end - start) / 2
    return `M${start} ${base}A${r} ${round(0.46 * r)} 0 0 1 ${end} ${base}`
  }
  let s = path('M34 164H726M380 19V193', ink, 0.78, 'none', dash)
  s += path('M47 164H717M47 170H717M47 157v20M717 157v20', ink, 1)
  s += path(
    repeat(61, (i) => `M${abscissa(i)} 170v${i % 5 ? 4 : 8}`),
    ink,
    0.67,
  )
  const wires: string[] = []
  const marked: string[] = []
  for (const a of primes) {
    for (const b of primes) {
      if (b <= a) continue
      ;(a + b === 60 ? marked : wires).push(bridge(a, b))
    }
  }
  s += path(wires.join(''), ink, 0.58)
  s += path(marked.join(''), paper, 4.3) + path(marked.join(''), red, 2.05)
  for (const n of primes) {
    const lit = primes.includes(60 - n)
    const x = abscissa(n)
    s += circle(x, base, lit ? 4.7 : 3.1, lit ? red : ink, paper, 1)
    s += label(n, x, 192, 13.4, lit ? red : ink)
  }
  s += label('2n = p + q', 108, 35, 21, ink, true)
  s += label('n = 30', 652, 35, 19, red, true)
  s += circle(380, 164, 7.2, paper, ink, 1.1) + cross(380, 164, 5.5)
  return s
}

function physics(hatch: string): string {
  let s = ''
  let seed = 9142
  const rng = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const stars = repeat(195, () => {
    const x = rng() * 712 + 24
    const y = 15 + rng() * 191
    return 'M' + at(x, y) + 'h' + round(0.25 + rng() * 1.1)
  })
  s += path(stars, ink, 1.2)
  const bright: readonly Vec3[] = [
    [88, 64, 5],
    [136, 177, 7],
    [213, 33, 3],
    [595, 191, 4],
    [653, 58, 7],
    [700, 154, 4],
  ]
  for (const [x, y, r] of bright) {
    s += cross(x, y, r) + circle(x, y, r * 0.54, 'none', ink, 0.72)
  }
  const line = (r: number, front: boolean): string => {
    const a = r * 3.69
    const b = r * 0.29
    const pts: Point[] = []
    for (let i = 0; i <= 64; i++) {
      const angle = (Math.PI * i) / 64
      const x = -Math.cos(angle) * a
      const bend = Math.exp(-((Math.abs(x) / (r * 0.982)) ** 2.64))
      pts.push([x, Math.sin(angle) * ((front ? b : -b) + (front ? r * 0.112 : -r * 0.706) * bend)])
    }
    return points(pts)
  }
  let body = circle(0, 0, 70, hatch, ink, 1.4)
  body += path(
    repeat(18, (i) => line(95 - i * 1.48, false)),
    ink,
    0.73,
  )
  body += path(line(93, false), ink, 1.8) + path(line(77, false), red, 1.6)
  body += circle(0, 0, 65, ink, ink, 1.5)
  body += circle(0, 0, 62, 'none', paper, 0.78)
  body += circle(0, 0, 59.2, 'none', red, 2.6)
  body += path(
    repeat(7, (i) => `M${-55 + i} 3a${55 - i} ${55 - i} 0 0 0 ${110 - 2 * i} 0`),
    paper,
    0.45,
  )
  const front = line(95, true)

  body += path(front + 'L350 0L-350 0Z', 'none', 0, paper)
  body += path(
    repeat(17, (i) => line(95 - i * 1.75, true)),
    ink,
    0.78,
  )
  body += path(line(93, true), ink, 1.68) + path(line(78, true), red, 1.59)
  body += path('M-304 0H-71M71 0H304', ink, 0.8, 'none', dash)
  body += path(
    'M-268 0Q-127 -3 -57 -11Q0 -23 57 -11Q127 -3 268 0Q118 4 47 12Q0 17 -47 12Q-118 4 -268 0Z',
    ink,
    1.1,
    hatch,
  )
  body += path('M-255 0Q-57 -9 0 -9Q57 -9 255 0Q31 3 0 6Q-31 3 -255 0Z', ink, 0.9, ink)
  s += transform('translate(380 111) rotate(-7)', body)
  s += path('M431 77L526 33H568M342 158L259 192H217', ink, 0.79)
  s += circle(431, 77, 3, red, paper, 0.83) + circle(342, 158, 3, red, paper, 0.83)
  s += label('rₛ', 583, 37, 19, red, true) + label('φ', 201, 197, 19, ink, true)
  return s
}

function robot(hatch: string): string {
  let s = path(
    'M32 192H729M52 198H270M43 180V28H706V185M281 12V206M30 105H735M630 14V207',
    ink,
    0.66,
    'none',
    dash,
  )
  s += path(
    'M133 167A232 232 0 0 1 483 90M290 51A241 241 0 0 1 498 190M539 177A117 117 0 0 0 513 30',
    ink,
    0.9,
    'none',
    'stroke-dasharray="1 3"',
  )
  s += cross(43, 28) + cross(706, 28) + cross(43, 192) + cross(706, 192)
  s += path('M77 191V176L101 168L106 143H176L180 168L205 176V191Z', ink, 1.9, hatch)
  s += path('M76 181H207V188H76ZM102 161H179V168H102Z', ink, 1.35, paper)
  s += path('M115 147C63 61 218 15 266 32Q277 32 284 46M119 150C71 66 222 18 266 37L276 47', ink, 2)
  s += path('M307 42C344 15 420 25 468 57L502 84M304 46C347 21 419 31 467 62L491 85', ink, 2.15)
  const arm = (x: number, y: number, X: number, Y: number, h: number): string => {
    const length = Math.hypot(X - x, Y - y)
    const a = (Math.atan2(Y - y, X - x) * 360) / tau
    let d = path(`M0 ${-h}L${length} ${-h * 0.67}V${h * 0.76}L0 ${h}Z`, ink, 2, paper)
    d += path(`M0 ${h * 0.3}L${length} ${h * 0.21}V${h * 0.67}L0 ${h * 0.92}Z`, ink, 0.76, hatch)
    d += path(`M24 -12L${length - 22} -9M25 2L${length - 29} 1`, ink, 0.83)
    d += path(`M36 -8L${length - 30} -6V-3L36 -4Z`, red, 0.95, red)
    for (const u of [38, length - 35]) {
      d += path(`M${u} -17v34h8v-34Z`, ink, 1, paper)
      d += path(`M${u + 3} -15v30`, ink, 0.8)
    }
    return transform(`translate(${x} ${y}) rotate(${a})`, d)
  }
  const hub = (x: number, y: number, r: number): string => {
    let d = circle(0, 0, r, hatch, ink, 2) + circle(0, 0, r * 0.8, paper, ink, 1.2)
    d += circle(0, 0, r * 0.48, ink) + circle(0, 0, r * 0.325, paper, paper, 1)
    d += circle(0, 0, r * 0.21, red, red, 0.8) + circle(0, 0, r * 0.109, paper, ink, 0.8)
    d += path(
      repeat(12, (j) => {
        const a = (j * tau) / 12
        return (
          'M' +
          at(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6) +
          'L' +
          at(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72)
        )
      }),
      ink,
      1.6,
    )
    return transform('translate(' + x + ' ' + y + ')', d)
  }
  s += arm(141, 135, 281, 51, 25) + arm(281, 51, 491, 101, 21)
  s += path('M495 88H529L540 82H563V130H540L529 123H495Z', ink, 1.8, hatch)
  s += path('M522 86H532V126H522ZM546 81H559V131H546Z', ink, 1.33, paper)
  s += hub(141, 135, 34) + hub(281, 51, 29) + hub(490, 103, 24)
  s += circle(630, 105, 36, red, ink, 1.7)
  s += path(
    repeat(10, (i) => `M630 70A${i * 3.4 + 1} 35 0 0 1 630 140`),
    ink,
    0.81,
  )
  s += path('M610 85Q618 77 628 76', paper, 1.9)
  for (const sign of [-1, 1]) {
    let d = path('M555 6L578 33H610L617 27H633V36L621 46H569L550 22Z', ink, 1.72, paper)
    d += path('M555 13L578 39H624L618 44H571L553 21Z', ink, 0.8, hatch)
    d += circle(557, 19, 5, ink) + circle(557, 19, 2, paper)
    d += circle(584, 39, 2, red, red)
    s += transform('translate(0 105) scale(1 ' + sign + ')', d)
  }
  s += path('M630 66V45M630 144V165M675 68V142M670 68H680M670 142H680', red, 0.86)
  s += label('r', 689, 110, 18, red, true) + label('θ', 222, 157, 20, red, true)
  return s
}

// Unit needles in a disk, a Reuleaux triangle and a three-cusped hypocycloid.
function geometry(): string {
  const len = 138
  const cy = 111
  const polar = (x: number, y: number, r: number, a: number): Point => [
    x + r * Math.cos(a),
    y + r * Math.sin(a),
  ]
  let s = path(
    'M41 111H736M32 42H172M32 180H172M129 20V202M370 19V204M613 15V207',
    ink,
    0.65,
    'none',
    dash,
  )
  const locations = [129, 370, 613] as const
  const ends = (a: Point, b: Point): string =>
    path(points([a, b]), paper, 4.3) +
    path(points([a, b]), red, 2.5) +
    [a, b].map(([px, py]) => circle(px, py, 3.6, red, paper, 0.9)).join('')
  function needle(i: number, u: number): readonly [Point, Point] {
    const x = locations[i]!
    if (i === 0) return [polar(x, cy, len / 2, u), polar(x, cy, -len / 2, u)]
    if (i === 1) {
      const sector = Math.floor((u * 6) / tau) % 3
      const a = -tau / 4 + (sector * tau) / 3
      const p = polar(x, cy, len / Math.sqrt(3), a)
      return [p, polar(p[0], p[1], len, a + tau / 2 - tau / 12 + (u % (tau / 6)))]
    }
    const mid = polar(x, cy, len / 4, -2 * u)
    return [polar(mid[0], mid[1], len / 2, u), polar(mid[0], mid[1], -len / 2, u)]
  }
  const highlightedAngles = [2.47, 0.24, 2.22] as const
  for (let i = 0; i < 3; i++) {
    const x = locations[i]!
    const n = i === 1 ? 81 : 85
    if (i === 0) {
      s += circle(x, cy, len / 2 + 4, 'none', ink, 0.8) + circle(x, cy, len / 2, 'none', ink, 1.5)
      s += path('M41 42V180M36 42H46M36 180H46', red, 1.2) + label('1', 30, 116, 16, red, true)
    } else if (i === 1) {
      const P = [0, 1, 2].map((k) => polar(x, cy, len / Math.sqrt(3), -tau / 4 + (k * tau) / 3))
      const p0 = P[0]!
      s += path(
        'M' +
          P.map(([px, py]) => at(px, py)).join('A138 138 0 0 1 ') +
          'A138 138 0 0 1 ' +
          at(p0[0], p0[1]) +
          'Z',
        ink,
        1.8,
      )
      s += path(points(P) + 'Z', ink, 1.2, 'none', dash)
    } else {
      const outline = Array.from({ length: 181 }, (_, j) => {
        const a = (j * tau) / 180
        const mid = polar(x, cy, len / 4, -2 * a)
        return polar(mid[0], mid[1], len / 2, a)
      })
      s += path(points(outline), ink, 1.8)
      s += path('M578.5 111a34.5 34.5 0 1 0 69 0a34.5 34.5 0 1 0 -69 0', ink, 0.9, 'none', dash)
    }
    s += path(
      repeat(n, (j) => points(needle(i, (j * tau) / (n * 2)))),
      ink,
      0.7,
    )
    const [na, nb] = needle(i, highlightedAngles[i]!)
    s += ends(na, nb)
    s += circle(x, cy, 2.25, paper, ink, 0.9)
  }
  for (const x of [248, 489]) {
    s += path('M' + (x - 11) + ' 111h22l-6 -4m6 4l-6 4', ink, 1.4)
  }
  return s
}

// Real elliptic curve E: y² = x³ − 3x + 1. Draw neighbouring level
// sets to expose the two components, then the chord-and-reflection sum.
function algebra(): string {
  const xy = (x: number, y: number): Point => [363 + 127 * x, 111 - 29 * y]
  let s = path('M33 111H731l-7 -3m7 3l-7 3M363 202V17l-3 7m3 -7l3 7', ink, 1)
  s += path(
    repeat(51, (k) => {
      const [px, py] = xy(k / 10 - 2.5, 0)
      return 'M' + at(px, py) + 'v' + (k % 5 ? 3 : 6)
    }) +
      repeat(13, (k) => {
        const [px, py] = xy(0, k / 2 - 3)
        return 'M' + at(px, py) + 'h' + (k % 2 ? -3 : -6)
      }),
    ink,
    0.7,
  )
  s += label('x', 727, 131, 17, ink, true) + label('y', 344, 26, 17, ink, true)
  s += label('y² = x³ − 3x + 1', 129, 34, 20, ink, true)
  const curve = (k: number, n: number): string => {
    const arg = Math.acos(-k / 2) / 3
    const a = 2 * Math.cos(arg + tau / 3)
    const b = 2 * Math.cos(arg + (tau * 2) / 3)
    const c = 2 * Math.cos(arg)
    const left: Point[] = []
    const right: Point[] = []
    for (let i = 0; i <= n; i++) {
      const t = (tau * i) / n
      const x = a + ((b - a) * (1 - Math.cos(t))) / 2
      left.push(xy(x, ((b - a) * Math.sin(t) * Math.sqrt(c - x)) / 2))
      const u = (2 * i) / n - 1
      const z = c + (2.45 - c) * u * u
      right.push(xy(z, u * Math.sqrt((z - a) * (z - b) * (2.45 - c))))
    }
    return points(left) + 'Z' + points(right)
  }
  s += path(
    repeat(15, (i) => curve(1 - 2.98 * Math.sin(((i + 1) * tau) / 64), 36)),
    ink,
    0.71,
  )
  s += path(curve(1, 100), ink, 2.3)
  const line = (x: number): Point => xy(x, 0.31 * x + 1.18)
  const [px, py] = line(-1.8279)
  const [qx, qy] = line(-0.10576)
  const [rx, ry] = line(2.02977)
  s +=
    path(points([line(-2.54), line(2.74)]), paper, 4.5) +
    path(points([line(-2.54), line(2.74)]), red, 2.1)
  s += path(
    points([
      [rx, ry],
      [rx, 222 - ry],
    ]),
    red,
    1.4,
    'none',
    dash,
  )
  const marks: readonly Point[] = [
    [px, py],
    [qx, qy],
    [rx, ry],
    [rx, 222 - ry],
  ]
  for (const [x, y] of marks) s += circle(x, y, 4.4, red, paper, 1.4)
  s += label('P', px - 13, py - 9, 18, red, true) + label('Q', qx - 10, qy - 13, 18, red, true)
  s +=
    label('−R', rx - 22, ry - 7, 18, red, true) +
    label('R = P + Q', rx - 60, 222 - ry + 18, 19, red, true)
  return s
}

// A Cartesian product of two cycles on a torus. Distinguish the
// meridian and the longitude from the edges that run behind the surface.
function graph(): string {
  const point = (i: number, j: number): Point => {
    const a = (tau * (i + 0.25)) / 16
    const b = (tau * (j + 0.13)) / 5
    const r = 265 + 52 * Math.cos(b)
    return [380 + r * Math.cos(a), 110 + r * 0.154 * Math.sin(a) + 50 * Math.sin(b)]
  }
  const edges: [string, string, string] = ['', '', '']
  const nodes: [
    Array<readonly [number, number, boolean]>,
    Array<readonly [number, number, boolean]>,
  ] = [[], []]
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < 5; j++) {
      const front = Math.sin((tau * (j + 0.13)) / 5) < 0
      const [px, py] = point(i, j)
      nodes[front ? 1 : 0].push([px, py, i === 3 || j === 4])
      for (let k = 0; k < 2; k++) {
        const chosen = k ? i === 3 : j === 4
        const d = points(
          Array.from({ length: 9 }, (_, q) => point(i + (k ? 0 : q / 8), j + (k ? q / 8 : 0))),
        )
        edges[chosen ? 2 : front ? 1 : 0] += d
      }
    }
  }
  let s = path('M31 110H729M380 15V206', ink, 0.72, 'none', dash)
  s += path(edges[0], ink, 0.93, 'none', 'stroke-dasharray="2 2"')
  s += path(edges[1], ink, 1.5)
  s += path(edges[2], paper, 4.6) + path(edges[2], red, 2.35)
  for (const layer of [0, 1] as const) {
    for (const [x, y, highlight] of nodes[layer]) {
      s += highlight
        ? circle(x, y, 4.9, red, paper, 1.15)
        : circle(x, y, layer ? 3.8 : 2.8, layer ? ink : paper, ink, 1.15)
    }
  }
  s += label('C₁₆ □ C₅', 87, 33, 20, ink, true)
  s += label('|V| = 80', 670, 202, 17, ink, true)
  return s
}

function logic(hatch: string): string {
  const ys = [22, 53, 81, 107, 130, 151, 171] as const
  const node = (n: number, k: number): Point => [44 + ((k + 0.5) * 647) / 2 ** n, ys[n]!]
  const solution = 45
  let s = path('M44 182v6h647v-6M358 188l10 6l10 -6', ink, 0.92)
  s += label('2⁶ = 64', 368, 211, 17, ink, true) + label('P = NP ?', 100, 34, 22, ink, true)
  let branches = ''
  let trace = ''
  let tokens = ''
  for (let n = 0; n <= 6; n++) {
    const winner = solution >> (6 - n)
    for (let k = 0; k < 2 ** n; k++) {
      const [x, y] = node(n, k)
      const hot = k === winner
      const r = 7.6 - n * 0.85
      if (n) {
        const [u, v] = node(n - 1, k >> 1)
        const d = 'M' + at(u, v) + 'C' + at(u, v + 9) + ' ' + at(x, y - 14) + ' ' + at(x, y)
        if (hot) trace += d
        else branches += d
      }
      tokens += circle(
        x,
        y,
        r,
        hot ? red : n < 4 ? hatch : n === 6 ? ink : paper,
        hot ? red : ink,
        1,
      )
      if (n < 4) tokens += circle(x, y, r * 0.46, hot ? paper : ink, hot ? paper : ink, 0.7)
    }
    const [, y] = node(n, 0)
    s += path('M705 ' + y + 'h6', ink, 0.9) + label(2 ** n, 727, y + 4, 13, ink)
    if (n) {
      const x = node(n, winner)[0] + (winner & 1 ? 1 : -1) * (n === 6 ? 4 : 11)
      s += label((winner & 1).toString(), x, n === 6 ? 201 : y - 6, 13, red, true)
    }
  }
  s += path(branches, ink, 0.94) + path(trace, red, 2.7) + tokens
  const [sx, sy] = node(6, solution)
  s += circle(sx, sy, 5.8, 'none', red, 1.33)
  return s
}

// Streamlines for the potential flow past a cylinder. In dimensionless
// coordinates each horizontal approach height h solves h = y(1 − R²/r²).
function analysis(hatch: string): string {
  const R = 55
  function ordinate(x: number, h: number): number {
    let y = Math.sqrt(Math.max(0, R * R - x * x)) + h
    for (let i = 0; i < 7; i++) {
      const k = (R * R) / (x * x + y * y)
      y -= (y * (1 - k) - h) / (1 + (k * (y * y - x * x)) / (x * x + y * y))
    }
    return y
  }
  const line = (h: number, sign: number, x: number): Point => [380 + x, 110 + sign * ordinate(x, h)]
  let s = circle(380, 110, R, hatch, ink, 2.1) + circle(380, 110, R - 5, paper, ink, 1.1)
  s += circle(380, 110, R - 10, 'none', ink, 0.68) + circle(380, 110, 2.3, ink)
  s += path('M380 110L412 78l-6 2m6 -2l-2 6', ink, 1.15)
  s += label('R', 390, 88, 17, ink, true) + label('Δφ = 0', 380, 138, 17, ink, true)
  s += path('M28 110H325M435 110H732', ink, 1.4)
  for (const x of [325, 435]) s += circle(x, 110, 3.65, red, paper, 1.1)
  let lines = ''
  let bold = ''
  let marked = ''
  let arrows = ''
  for (let n = 1; n <= 18; n++) {
    const h = (n / 18) ** 1.35 * 63
    for (const side of [-1, 1]) {
      const point = (x: number): Point => line(h, side, x)
      const d = points(
        Array.from({ length: 61 }, (_, i) => {
          const t = i / 30 - 1
          return point(350 * t * (0.39 + 0.61 * t * t))
        }),
      )
      if (n === 9) marked += d
      else if (n % 6 === 0) bold += d
      else lines += d
      if (n % 3 === 0 && n > 3) {
        for (const x of [-273, -85, 104, 263]) {
          const [X, Y] = point(x + 5)
          const [u, v] = point(x - 5)
          const slope = (Y - v) / (X - u)
          arrows +=
            points([
              [X, Y],
              [u - 2 * slope, v + 2],
              [u + 2 * slope, v - 2],
            ]) + 'Z'
        }
      }
    }
  }
  s += path(lines, ink, 0.73) + path(bold, ink, 1.36)
  s += path(marked, paper, 4) + path(marked, red, 2.65) + path(arrows, ink, 0.6, ink)
  return s
}

// Forty-eight symmetric steps, with the exact terminal binomial mass at right.
function chance(): string {
  let seed = 3074
  const bit = (): number => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return (seed >>> 31) * 2 - 1
  }
  const xy = (i: number, k: number): Point => [45 + 11.5 * i, 110 - 5.2 * k]
  let s = path('M30 110H725l-7 -3m7 3l-7 3M45 196V21l-3 7m3 -7l3 7M597 20V200', ink, 1.07)
  s += path(
    repeat(48, (i) => {
      const [px, py] = xy(i, 0)
      return 'M' + at(px, py) + 'v' + (i % 4 ? 3 : 6)
    }) +
      repeat(17, (k) => {
        const [px, py] = xy(0, k * 2 - 16)
        return 'M' + at(px, py) + 'h-4'
      }),
    ink,
    0.72,
  )
  s += label('Sₙ', 65, 36, 19, ink, true) + label('n = 48', 662, 34, 18, ink, true)
  let paths = ''
  let main: Point[] = []
  for (let k = 0; k <= 28; k++) {
    let value = 0
    const walk: Point[] = [xy(0, 0)]
    for (let i = 1; i <= 48; i++) {
      value += bit()
      walk.push(xy(i, value))
    }
    if (k === 0) main = walk
    else if (walk.every(([, y]) => y <= 198 && y >= 22)) paths += points(walk)
  }
  s += path(paths, ink, 0.74)
  for (const side of [-1, 1]) {
    const bound = Array.from({ length: 49 }, (_, i) => xy(i, side * 2 * Math.sqrt(i)))
    s += path(points(bound), ink, 1.2, 'none', dash)
  }
  s += path(points(main), paper, 4.7) + path(points(main), red, 2.4)
  for (let i = 0; i <= 48; i += 8) {
    const [mx, my] = main[i]!
    s += circle(mx, my, 3.6, red, paper, 1)
  }
  let w = 113
  for (let j = 0; j <= 8; j++) {
    if (j) w *= (25 - j) / (24 + j)
    for (const k of j ? [j, -j] : [0]) {
      const [, y] = xy(48, 2 * k)
      const t = 'M604 ' + round(y - 3.65) + 'h' + round(w) + 'v7.3h-' + round(w) + 'Z'
      s += path(t, k === 4 ? red : ink, 0.9, k === 4 ? red : k % 2 ? ink : paper)
    }
  }
  return s
}

// A small abc triple as three arrays of congruent unit blocks:
// 3 + 5³ = 2⁷, while rad(3 × 5³ × 2⁷) = 2 × 3 × 5.
function numbers(hatch: string): string {
  function blocks(x: number, y: number, a: number, b: number, c: number): string {
    const p = (i: number, j: number, k: number): Point => [
      x + 14 * (i - j),
      y - 6 * (i + j) - 16 * k,
    ]
    const surface = (u: Vec3, v: Vec3, w: Vec3, nu: number, nv: number, fill: string): string => {
      const grid = (i: number, j: number): Point =>
        p(u[0] + i * v[0] + j * w[0], u[1] + i * v[1] + j * w[1], u[2] + i * v[2] + j * w[2])
      const outline = points([grid(0, 0), grid(nu, 0), grid(nu, nv), grid(0, nv)]) + 'Z'
      const lattice =
        repeat(nu - 1, (i) => points([grid(i + 1, 0), grid(i + 1, nv)])) +
        repeat(nv - 1, (j) => points([grid(0, j + 1), grid(nu, j + 1)]))
      return path(outline, ink, 1.7, fill) + path(lattice, ink, 0.9)
    }
    const i: Vec3 = [1, 0, 0]
    const j: Vec3 = [0, 1, 0]
    const k: Vec3 = [0, 0, 1]
    let out =
      surface([0, 0, 0], j, k, b, c, hatch) +
      surface([0, 0, 0], i, k, a, c, paper) +
      surface([0, 0, c], i, j, a, b, paper)
    out += path(points([p(0, 0, 0), p(0, 0, c), p(a, 0, c)]), red, 2.1)
    out += path(points([p(0, 0, c), p(0, b, c)]), red, 2.1)
    const [cx, cy] = p(0, 0, c)
    out += circle(cx, cy, 3.3, red, paper, 0.9)
    return out
  }
  let s = path('M28 179H729M104 35V184M326 22V184M581 22V184', ink, 0.67, 'none', dash)
  s += blocks(104, 174, 1, 1, 3) + blocks(326, 174, 5, 5, 5) + blocks(581, 174, 8, 4, 4)
  s += path('M176 111h32M192 95v32M443 104h34M443 118h34', ink, 2.5)
  s +=
    label('3', 104, 204, 21, ink, true) +
    label('5³', 326, 204, 21, ink, true) +
    label('2⁷', 609, 204, 21, ink, true)
  s += label('rad (abc) = 30', 117, 35, 20, red, true)
  return s
}

const plates = {
  riemann,
  goldbach,
  physics,
  robot,
  geometry,
  algebra,
  graph,
  logic,
  analysis,
  chance,
  numbers,
} as const

export type EtchingTopic = keyof typeof plates

const cache = new Map<EtchingTopic, string>()

export function etching(topic: string): string {
  const name: EtchingTopic = Object.hasOwn(plates, topic) ? (topic as EtchingTopic) : 'riemann'
  const cached = cache.get(name)
  if (cached !== undefined) return cached
  const id = 'engrave-' + name
  const hatch = 'url(#' + id + ')'
  const plate = plates[name](hatch)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 220" width="760" height="220" aria-hidden="true" style="display:block;width:100%;height:auto" stroke-linejoin="round" stroke-linecap="round"><defs><pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="${paper}"/><path d="M-1 1L1 -1M0 4L4 0M3 5L5 3" stroke="${ink}" stroke-width=".83"/></pattern></defs><rect width="760" height="220" fill="${paper}"/>${plate}</svg>`
  cache.set(name, svg)
  return svg
}
