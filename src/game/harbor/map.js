import {
  A,
  angle,
  cos,
  dist,
  lerp,
  mesh,
  offset,
  PI,
  pick,
  pt,
  rnd,
  samples,
  sin,
  strip,
  T,
} from './core.js'
import { seawall, terrainMaterial } from './materials.js'
export function canvas(size) {
  const el = document.createElement('canvas')
  el.width = el.height = size
  return el.getContext('2d')
}
export const size = 2560,
  ox = -600,
  oz = -430
const c = canvas(6144),
  k = c.canvas.width / size
c.setTransform(k, 0, 0, k, -ox * k, -oz * k)
export function line(path, w, col, dash = [], ctx = c) {
  ctx.beginPath()
  path.forEach(([x, z]) => {
    ctx.lineTo(x, z)
  })
  ctx.lineJoin = 'round'
  ctx.strokeStyle = col
  ctx.lineWidth = w
  ctx.setLineDash(dash)
  ctx.stroke()
}
export function area(path, col, ctx = c) {
  ctx.beginPath()
  path.forEach(([x, z]) => {
    ctx.lineTo(x, z)
  })
  ctx.closePath()
  ctx.fillStyle = col
  ctx.fill()
}
export function disk(p, r, col, ctx = c) {
  ctx.beginPath()
  ctx.arc(...p, r, 0, 2 * PI)
  ctx.fillStyle = col
  ctx.fill()
}
export function shade(p, r, alpha = 0.6, ctx = c) {
  const g = ctx.createRadialGradient(...p, 0, ...p, r)
  g.addColorStop(0, 'rgba(19,20,25,' + alpha + ')')
  g.addColorStop(0.5, 'rgba(25,23,23,' + alpha * 0.61 + ')')
  g.addColorStop(1, 'rgba(30,24,20,0)')
  disk(p, r, g, ctx)
}
export function rect(p, w, d, col, a = A) {
  area(
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => offset(p, (i * w) / 2, (j * d) / 2, a)),
    col,
  )
}
export const lots = [],
  ponds = []
export function footprint(p, w, d, a = A) {
  lots.push({ p, w, d, a })
  for (let i = 36; i >= 0; i -= 2)
    rect(p, w + i, d + i, 'rgba(42,31,22,' + 0.13 * Math.exp(-i / 10) + ')', a)
}
export const path = (arr) => arr.map(([x, v]) => pt(x, v))
export const shore = samples(
  path([
    [-620, 788],
    [-80, 620],
    [-12, 584],
    [94, 546],
    [148, 569],
    [220, 595],
    [242, 587],
    [278, 575],
    [315, 590],
    [444, 645],
    [487, 658],
    [547, 662],
    [600, 654],
    [662, 633],
    [696, 636],
    [1070, 794],
    [1710, 1060],
    [2000, 1190],
  ]),
  500,
)
export const north = samples(
  path([
    [-620, 397],
    [-80, 210],
    [269, 68],
    [333, 38],
    [354, 8],
    [333, -24],
    [292, -51],
    [530, -230],
  ]),
  190,
)
export const land = [...shore, [2100, -550], ...north.reverse()]
const park = pt(387, 212)
export const streets = [
  [
    [-300, 267],
    [296, 526],
    [486, 605],
    [525, 614],
    [554, 610],
    [653, 564],
    [684, 562],
    [735, 581],
    [1420, 877],
  ],
  [
    [-150, 184],
    [342, 396],
    [374, 404],
    [418, 398],
    [702, 517],
    [737, 533],
  ],
  [
    [35, 186],
    [87, 238],
    [176, 253],
    [232, 271],
    [301, 302],
    [372, 315],
    [460, 327],
    [645, 397],
    [845, 481],
  ],
  [
    [638, 249],
    [704, 277],
    [1470, 625],
  ],
  [
    [-84, 235],
    [170, 132],
    [381, 44],
    [419, 43],
    [497, 69],
    [708, 147],
    [810, 149],
    [934, 178],
    [1410, 373],
  ],
  [
    [-100, 560],
    [378, 366],
    [808, 181],
    [1034, 92],
    [1550, -127],
  ],
  [
    [318, 537],
    [589, 402],
    [792, 313],
  ],
  [
    [670, 564],
    [914, 443],
    [1088, 384],
    [1174, 369],
    [1222, 326],
    [1390, 233],
  ],
  [
    [1048, 719],
    [1505, 501],
  ],
  [
    [-40, 305],
    [94, 236],
  ],
  [
    [953, 127],
    [1530, 365],
  ],
  [
    [920, 132],
    [1378, -53],
  ],
  [
    [1138, 214],
    [1500, 34],
  ],
].map((arr, i) =>
  i === 0 || i === 1 || i === 2 || i === 4 || i === 7 ? samples(path(arr), 180) : path(arr),
)
export const widths = [32, 25, 26, 25, 23, 27, 24, 26, 24, 20, 21, 18, 19]
export const crossings = []
export function clear(p, r = 0, skip = -1) {
  const [x, z] = p
  for (const outline of ponds) {
    let inside = false
    for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
      const [u, v] = outline[i],
        [a, b] = outline[j]
      if (v > z !== b > z && x < u + ((z - v) * (a - u)) / (b - v)) inside = !inside
    }
    if (inside) return false
  }
  for (const { p: q, w, d, a } of lots) {
    const dx = x - q[0],
      dz = z - q[1]
    if (
      Math.abs(dx * cos(a) + dz * sin(a)) < w / 2 + r &&
      Math.abs(dz * cos(a) - dx * sin(a)) < d / 2 + r
    )
      return false
  }
  for (let j = 0; j < streets.length; j++) {
    if (j === skip) continue
    const road = streets[j]
    for (let i = 1; i < road.length; i++) {
      const [u, v] = road[i - 1],
        dx = road[i][0] - u,
        dz = road[i][1] - v,
        t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)))
      if ((x - u - dx * t) ** 2 + (z - v - dz * t) ** 2 < (widths[j] / 2 + r) ** 2) return false
    }
  }
  return true
}

function intersect(a, b, c, d) {
  const cross = ([x, y], [u, v]) => x * v - y * u,
    sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
  const u = sub(b, a),
    v = sub(d, c),
    s = cross(u, v),
    r = sub(c, a)
  if (Math.abs(s) < 1e-6) return
  const t = cross(r, v) / s,
    h = cross(r, u) / s
  if (t >= 0 && t <= 1 && h >= 0 && h <= 1) return lerp(a, b, t)
}
function roads() {
  for (let i = 0; i < streets.length; i++)
    for (let j = 0; j < i; j++) {
      const a = streets[i],
        b = streets[j]
      for (let u = 1; u < a.length; u++)
        for (let v = 1; v < b.length; v++) {
          const p = intersect(a[u - 1], a[u], b[v - 1], b[v])
          if (p)
            crossings.push({
              roads: [i, j],
              p,
              directions: [
                [angle(a[u - 1], a[u]), widths[i], widths[j]],
                [angle(b[v - 1], b[v]), widths[j], widths[i]],
              ],
            })
        }
    }
  for (const [margin, color] of [
    [19, '#b7b4a6'],
    [16, '#c5c3be'],
    [5, '#b7b7ae'],
    [3, '#ece8d9'],
    [1, '#706e67'],
    [0, '#535659'],
  ])
    streets.forEach((s, i) => {
      line(s, widths[i] + margin, color)
    })
  streets.forEach((s, i) => {
    line(s, 0.65, '#e1d2a3')
    for (const side of [-1, 1]) {
      const par = (d) =>
        s.map((p, j) =>
          offset(p, 0, d * side, angle(s[Math.max(j - 1, 0)], s[Math.min(s.length - 1, j + 1)])),
        )
      line(par(widths[i] * 0.25), 0.59, '#d7d6ca', [5, 5])
      line(par(widths[i] * 0.46), 0.55, '#cbc8bd')
    }
  })
  // Sun-bleached pavement and darker strips near curb drains.
  for (let i = 0; i < streets.length; i++) {
    const road = streets[i]
    for (const side of [-1, 1]) {
      const gutter = road.map((p, j) =>
        offset(
          p,
          0,
          side * (widths[i] / 2 - 0.7),
          angle(road[Math.max(0, j - 1)], road[Math.min(road.length - 1, j + 1)]),
        ),
      )
      line(gutter, 1.4, '#26252b50')
      line(gutter, 1.8, '#171c2060', [2.5, 43])
    }
  }
  for (const { p, roads, directions } of crossings) {
    disk(p, 17, '#535659')
    for (const [i, [a, w, d]] of directions.entries()) {
      const street = streets[roads[i]]
      for (const sign of [-1, 1]) {
        // A terminating road has no crossing on the far sidewalk.
        if (dist(p, sign < 0 ? street[0] : street.at(-1)) < d / 2 + 8) continue
        const q = offset(p, sign * (d / 2 + 4), 0, a)
        rect(q, 6.2, w - 1, '#535659', a)
        for (let t = -w / 2 + 1.3; t < w / 2 - 0.5; t += 2.1)
          rect(offset(q, 0, t, a), 5.4, 1.17, '#e8e6da', a)
        rect(offset(q, sign * 4, (-sign * w) / 4, a), 0.8, w * 0.46, '#eeeade', a)
      }
    }
  }
}
export function base() {
  c.fillStyle = '#a3ae61'
  c.fillRect(ox, oz, size, size)
  area(
    path([
      [-400, 260],
      [273, 366],
      [862, 113],
      [1800, -150],
      [1850, 1150],
      [-500, 885],
    ]),
    '#c0bdb6',
  )
  area(
    path([
      [-200, 170],
      [419, 28],
      [793, 181],
      [346, 391],
      [-250, 143],
    ]),
    '#98a45f',
  )
  area(
    path([
      [-100, 362],
      [133, 460],
      [0, 527],
      [-200, 542],
    ]),
    '#a0ad5c',
  )
  area(
    path([
      [724, 221],
      [923, 138],
      [1261, 269],
      [1049, 384],
    ]),
    '#9fae66',
  )
  area(
    path([
      [283, 29],
      [521, -225],
      [1760, -222],
      [1707, 55],
      [822, 173],
    ]),
    '#9da957',
  )
  for (let i = 0; i < 4000; i++) {
    const p = pt(rnd(-250, 1650), rnd(-180, 850))
    disk(p, rnd(4, 31), pick(['#7b812706', '#ffffff06', '#60512704']))
  }
  line(shore, 43, '#ccc6bd')
  line(shore, 9, '#b7b2a5')
  line(north, 34, '#e0d1af')
  line(north, 15, '#dedbd0')
  for (const [x, v, r] of [
    [144, 207, 36],
    [403, 111, 47],
    [616, 194, 43],
    [6, 532, 28],
  ]) {
    const outline = samples(
      Array.from({ length: 11 }, (_, i) =>
        offset(pt(x, v), r * rnd(0.7, 1.3), 0, (i * PI * 2) / 11),
      ),
      80,
      true,
    )
    ponds.push(outline)
    line(outline, 24, '#e3d9b6')
    line(outline, 12, '#80934c')
    area(outline, '#54868a')
  }
  for (let idx = 0; idx < 7; idx++) {
    const a = (idx * PI * 2) / 7
    const pts = samples(
      [48, 105, 185, 213, 235].map((r, i) => offset(park, r, i % 2 ? 18 : -13, a)),
      65,
    )
    line(pts, 8, '#e4dabc')
  }
  for (const r of [83, 182, 212]) {
    c.beginPath()
    c.arc(...park, r, 0, PI * 2)
    c.lineWidth = r === 182 ? 25 : 6
    c.strokeStyle = r === 182 ? '#d6d4c7' : '#e0d5b0'
    c.stroke()
  }
  for (const [x, v, w, d] of [
    [839, 287, 139, 42],
    [1020, 356, 142, 36],
  ]) {
    const p = pt(x, v)
    ponds.push(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) => offset(p, (i * w) / 2, (j * d) / 2, A)),
    )
    rect(p, w + 21, d + 21, '#d5d3be')
    rect(p, w + 5, d + 5, '#8a8b80')
    rect(p, w, d, '#467477')
  }
  // Joint lines in the stone paving.
  for (let i = -2100; i < 2600; i += 13) {
    line([offset(park, i, -2300, A), offset(park, i, 2300, A)], 0.5, '#4b474222')
    line([offset(park, -2300, i, A), offset(park, 2300, i, A)], 0.5, '#5551461a')
  }
  roads()
}
export function ground() {
  const geometry = new T.ShapeGeometry(
    new T.Shape(land.map(([x, z]) => new T.Vector2(x, -z))),
  ).rotateX(-PI / 2)
  const { uv, position } = geometry.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (position.getX(i) - ox) / size, (position.getZ(i) - oz) / size)
  const data = c.getImageData(0, 0, c.canvas.width, c.canvas.height),
    pixels = data.data
  for (let i = 0; i < pixels.length; i += 4) {
    const f = (rnd() + rnd() - 1) * (pixels[i + 1] > pixels[i] ? 52 : 23)
    pixels[i] += f
    pixels[i + 1] += f
    pixels[i + 2] += f
  }
  c.putImageData(data, 0, 0)
  const map = new T.CanvasTexture(c.canvas)
  map.flipY = false
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  mesh(geometry, terrainMaterial(map), false)
  strip(shore, -14, 4, 14.8, 0xb2aa97, seawall)
  strip(shore, 0, 5, 1, 0xe4ddcf)
  strip(north, -13, 7, 13, 0xbeb69e)
}
