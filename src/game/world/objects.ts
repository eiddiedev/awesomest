import { BoxGeometry, type Group, type Object3D, type Texture, TorusGeometry } from 'three/webgpu'
import type { MaterialLibrary } from '../../engine/core/AssetManager'
import { rankingRows } from '../../ui/displays'
import { type StandingEntry, weights } from '../simulation/impact'
import { type GameState, info } from '../simulation/model'
import { batch, box, cyl, flat, group, half, mesh, panel, rod, shine, solid, tex } from './geo'
import { chrome, ink, label, metal, warm } from './studio'

const PI = Math.PI

interface RushBoardSnapshot {
  date?: string
  board: StandingEntry[]
}

export function boards(scene: Object3D, materials: MaterialLibrary, state: GameState): () => void {
  const dark = '#212932'
  const blue = '#1850a0'
  const red = '#a73523'
  const green = '#00604f'
  const timber = materials.walnut(1.3, 0.73, 0xb3a593)

  function writing(p: CanvasRenderingContext2D) {
    const put = (
      s: string,
      x: number,
      y: number,
      n: number,
      c = dark,
      bold = 500,
      a = -0.016,
      max = 2048,
    ) => {
      p.save()
      p.translate(x, y)
      p.rotate(a)
      p.fillStyle = c
      p.font = `${bold} ${n}px "Chalkboard SE", "Kaiti SC", "PingFang SC", sans-serif`
      p.fillText(s, 0, 0, max)
      p.restore()
    }
    const line = (x: number, y: number, u: number, v: number, c = dark, r = 4) => {
      p.lineWidth = r
      p.strokeStyle = c
      p.beginPath()
      p.moveTo(x, y)
      p.quadraticCurveTo((x + u) * 0.5, (v + y) * 0.5 + 2.5, u, v)
      p.stroke()
    }
    const ellipse = (x: number, y: number, w: number, h: number, c = blue) => {
      p.strokeStyle = c
      p.lineWidth = 5
      p.beginPath()
      p.ellipse(x, y, w, h, -0.05, 0, 2 * PI)
      p.stroke()
    }
    return { put, line, ellipse }
  }

  const summary = tex(1400, 1024)
  let lastBoard = ''

  function refreshBoard(): void {
    const quick = scene.userData.rushBoard as RushBoardSnapshot | undefined
    const rows = rankingRows(quick ?? info(state))
    const date = quick?.date || state.date
    const key = [
      date,
      Boolean(quick),
      ...rows.map((i) => [i.rank, i.name, i.player, i.index, i.intelligence].join('=')),
    ].join('|')
    if (lastBoard === key) return
    lastBoard = key
    summary.draw((p, w, h) => {
      const { put, line, ellipse } = writing(p)
      p.fillStyle = '#e4e6df'
      p.fillRect(0, 0, w, h)
      put('瘫坐指数总榜', 84, 119, 81, dark, 720)
      put('SLUMP   INDEX', 856, 78, 43, blue, 700)
      put(date.split('-').join(' . '), 853, 125, 38, blue)
      line(83, 148, 1312, 132, dark, 5)
      put('排名', 96, 227, 43, dark, 600)
      put('模型', 228, 225, 46, dark, 600)
      put('智能指数', 767, 222, 44, '#526166', 600)
      put('瘫坐指数', 1036, 224, 61, blue, 720)
      rows.forEach((item, j) => {
        const y = 335 + j * 106
        const c = item.player ? red : dark
        if (item.player) {
          p.fillStyle = '#c6daca'
          p.fillRect(76, y - 74, 1227, 92)
        }
        put(String(item.rank).padStart(2, '0'), 104, y, 53, c, 600)
        put(item.name, 225, y, 62, c, 600, -0.016, item.player ? 341 : 505)
        put(item.intelligence.toFixed(1), 798, y - 5, 49, '#526166', 530)
        put(item.index.toFixed(1), 1081, y, 72, item.player ? red : blue, 700, -0.016, 188)
        if (item.player) {
          ellipse(1167, y - 26, 119, 50, red)
          put('← 我司', 584, y - 5, 44, red)
        }
        line(87, y + 24, 1302, y + 16, '#858e8b', 1)
      })
      put('CHAIR-2   目标', 127, 978, 59, red, 650)
      put(
        `→   瘫坐指数   ${quick && rows[0] ? rows[0].index.toFixed(1) : '68.0'}`,
        663,
        971,
        63,
        red,
        650,
      )
      line(1082, 986, 1243, 976, red)
    })
  }
  refreshBoard()

  const road = tex(2048, 1024, (p, w, h) => {
    const { put, line, ellipse } = writing(p)
    p.fillStyle = '#e8e8dc'
    p.fillRect(0, 0, w, h)
    put('Q4   /   STRATEGY', 102, 150, 86, dark, 680)
    put('战略推演   ·   模型路线', 1185, 134, 58, dark, 600)
    line(108, 181, 1945, 165, blue, 5)
    put('01   COMPUTE', 107, 287, 50, blue, 700)
    put('02   瘫坐指数', 786, 286, 50, blue, 700)
    put('03   LAUNCH', 1455, 285, 50, blue, 700)
    for (let i = 1; i < 3; i++) line(680 * i, 237, 680 * i + 3, 939, '#7d8980', 2)
    put('1,024   GPU', 160, 408, 65)
    put('640   +   384', 150, 518, 60, green)
    put('训练         推理', 138, 605, 48)
    put('Power   +512', 135, 785, 63, red)
    ellipse(339, 765, 251, 82, red)
    const factors: readonly (readonly [string, number])[] = [
      ['智能指数', weights.intelligence],
      ['价格优势', weights.affordability],
      ['舆论口碑', weights.opinion],
      ['用户满意度', weights.users],
      ['公司信用', weights.trust],
    ]
    factors.forEach(([name, weight], i) => {
      put(name, 778, 396 + i * 95, 55)
      put(`${weight}%`, 1131, 395 + i * 95, 59, green, 620)
    })
    put('承诺落空要扣分', 777, 889, 55, red, 650)
    line(775, 909, 1167, 896, red)
    put('CHAIR-2   ·   12/15', 1443, 411, 58, red, 720, -0.015, 525)
    put('瘫坐指数目标', 1454, 518, 56, green, 650)
    put('68.0', 1663, 619, 91, green, 720)
    line(1480, 653, 1480, 887)
    line(1480, 887, 1920, 887)
    let Y = 850
    for (let i = 0; i < 10; i++) {
      const y = 845 - i * 19 - Math.sin(i * 4) * 18
      line(1492 + i * 40, Y, 1532 + i * 40, y, blue, 6)
      Y = y
    }
    ellipse(1902, 690, 47, 48, red)
  })

  function board(
    x: number,
    y: number,
    z: number,
    r: number,
    w: number,
    h: number,
    map: Texture,
    id: string,
  ): Group {
    const g = group(scene, x, y, z, id)
    g.rotation.y = r
    box(g, timber, w + 0.111, h + 0.111, 0.071, 0, 0, 0, 0.014)
    box(g, chrome, w + 0.037, h + 0.037, 0.03, 0, 0, 0.041, 0.006)
    const surface = panel(g, flat(0xbac5c6, { map }), w, h, 0, 0, 0.059)
    if (id === 'rank') surface.onBeforeRender = refreshBoard
    box(g, chrome, w * 0.58, 0.017, 0.104, 0, -h / 2, 0.099)
    const markers = [0x1f3745, 0xa32a1b, 0x00488b] as const
    for (let i = 0; i < 3; i++) {
      const m = solid(markers[i]!)
      cyl(g, m, 0.014, 0.149, -0.35 + 0.196 * i, -h / 2 + 0.018, 0.102).rotation.z = half
      cyl(g, m, 0.02, 0.013, w / 2 - 0.042 - i * 0.064, h / 2 - 0.046, 0.061).rotation.x = half
    }
    return g
  }

  const b = board(-3.974, 1.618, -9.69, 0.716, 1.891, 1.384, summary, 'rank')
  for (const side of [-1, 1] as const) {
    box(b, ink, 0.041, 1.523, 0.044, 0.792 * side, -0.811, -0.026)
    box(b, ink, 0.093, 0.051, 0.69, 0.792 * side, -1.546, -0.041, 0.019)
    for (const f of [-1, 1] as const) {
      cyl(b, ink, 0.049, 0.033, 0.792 * side, -1.571, 0.23 * f).rotation.z = half
    }
  }
  const g = board(-6.51, 1.6, -7.021, half, 2.966, 1.55, road, 'strategy')
  const notes = [0xf1b84e, 0xf4e68a, 0xe3a67c, 0x73bbac] as const
  for (let i = 0; i < 4; i++) {
    const o = box(g, solid(notes[i]!), 0.135, 0.124, 0.003, -1.225 + 0.168 * i, -0.607, 0.064)
    o.rotation.z = (i - 1) * 0.081
  }
  return refreshBoard
}

export function coffee(
  scene: Object3D,
  materials: MaterialLibrary,
  lights: Texture,
): (t: number) => void {
  const bar = group(scene, -6.73, 0, -2.67)
  bar.rotation.y = half
  const wood = materials.walnut(2, 1, 0xbbaa98)
  const marble = materials.marble(2, 0.7, 0x626971)
  box(bar, wood, 3.32, 0.927, 0.705, 0, 0.488, 0.354, 0.012)
  box(bar, ink, 3.24, 0.086, 0.62, 0, 0.048, 0.318)
  for (let j = -2; j <= 2; j++) {
    box(bar, wood, 0.638, 0.792, 0.037, j * 0.659, 0.508, 0.714, 0.012)
    box(bar, metal, 0.37, 0.015, 0.02, j * 0.659, 0.851, 0.738)
  }
  box(bar, marble, 3.417, 0.079, 0.821, 0, 0.967, 0.389, 0.012)
  box(bar, marble, 3.337, 1.155, 0.036, 0, 1.547, 0.079)
  box(bar, wood, 3.351, 0.092, 0.399, 0, 2.145, 0.209, 0.008)
  box(bar, warm, 3.28, 0.012, 0.027, 0, 2.094, 0.358)
  box(bar, metal, 3.29, 0.025, 0.028, 0, 2.118, 0.398)
  for (const s of [-1, 1] as const) {
    const c = group(bar, s * 0.946, 1.495, 0.108)
    label(c, s > 0 ? 'ESPRESSO' : 'SINGLE ORIGIN', 0.684, 0.09, 0, 0.29, 0)
  }
  const g = group(bar, 0, 1.011, 0.36, 'espresso')
  box(g, ink, 0.813, 0.078, 0.582, 0, 0.046, 0, 0.024)
  box(g, chrome, 0.774, 0.019, 0.47, 0, 0.093, 0.042, 0.008)
  box(g, ink, 0.817, 0.616, 0.23, 0, 0.34, -0.194, 0.04)
  box(g, ink, 0.866, 0.224, 0.591, 0, 0.558, -0.015, 0.044)
  box(g, chrome, 0.824, 0.177, 0.014, 0, 0.554, 0.277, 0.006)
  label(g, 'S T R A D A    /   0 2', 0.292, 0.047, 0, 0.551, 0.287, '#251f1d', 720)
  for (const s of [-1, 1] as const) {
    const x = s * 0.188
    cyl(g, metal, 0.062, 0.061, x, 0.43, 0.127)
    cyl(g, chrome, 0.048, 0.033, x, 0.392, 0.127)
    rod(g, ink, 0.018, [x, 0.408, 0.152], [s * 0.27, 0.409, 0.352])
    rod(g, chrome, 0.009, [s * 0.34, 0.46, 0.196], [s * 0.322, 0.21, 0.237])
    cyl(g, ink, 0.049, 0.026, s * 0.304, 0.559, 0.295).rotation.x = half
    cyl(g, flat(0xc1b99b), 0.043, 0.003, s * 0.304, 0.559, 0.311).rotation.x = half
    rod(g, ink, 0.003, [s * 0.304, 0.55, 0.315], [s * 0.316, 0.588, 0.315])
    for (let j = 0; j < 4; j++) {
      box(g, j === 1 ? warm : ink, 0.025, 0.016, 0.009, x + j * 0.036 * s, 0.497, 0.29)
    }
  }
  const bars = batch(g, new BoxGeometry(), ink)
  for (let i = -22; i <= 22; i++) bars.put(i * 0.016, 0.107, 0.154, 0.006, 0.003, 0.198)
  bars.end()
  function mug(root: Object3D, x: number, y: number, z: number): void {
    const ceramic = solid(0xe1d9c5, 0.23)
    cyl(root, ceramic, 0.064, 0.102, x, y + 0.051, z, 0.043)
    cyl(root, solid(0x3b2416, 0.27), 0.058, 0.003, x, y + 0.103, z)
    mesh(root, new TorusGeometry(0.032, 0.009, 9, 30), ceramic, x + 0.066, y + 0.054, z)
  }
  mug(g, -0.188, 0.107, 0.126)
  for (let s = 0; s < 9; s++) mug(bar, -1.364 + s * 0.313, 2.197, 0.245)
  const canisters = [0x38312a, 0x17191d, 0x6d4c35] as const
  for (let i = 0; i < 3; i++) {
    const x = 0.72 + 0.263 * i
    cyl(bar, solid(canisters[i]!), 0.093, 0.217, x, 1.121, 0.382)
    cyl(bar, metal, 0.096, 0.022, x, 1.247, 0.382)
  }

  // Grinder with a translucent hopper and visible beans.
  box(bar, ink, 0.29, 0.362, 0.32, -0.856, 1.19, 0.339, 0.033, 'espresso')
  cyl(bar, solid(0x452315), 0.167, 0.235, -0.856, 1.497, 0.345, 0.096)
  const clear = solid(0x8fadaf, 0.167, 0.22)
  clear.transparent = true
  clear.opacity = 0.33
  cyl(bar, clear, 0.193, 0.277, -0.856, 1.51, 0.345, 0.11)
  cyl(bar, ink, 0.188, 0.021, -0.856, 1.656, 0.345)
  const stream = cyl(g, solid(0x692109, 0.14), 0.004, 0.17, -0.188, 0.297, 0.128)
  stream.visible = false
  const glow = shine(bar, lights, 0xffc47f, 0.32, 4, 0.71, 0, 2.047, 0.33)
  return (t: number) => {
    stream.visible = t > 0 && t < 3.2
    glow.material.opacity = 0.33 + 0.009 * Math.sin(13 * t)
  }
}
