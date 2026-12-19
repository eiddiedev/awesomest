// Fixed viewpoint show. All cue times are absolute, so scrubbing / leaving
// early never writes to the operating simulation, even for a single frame.
import {
  Color,
  type Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  MathUtils,
  Matrix4,
  Mesh,
  Object3D,
  PlaneGeometry,
} from 'three/webgpu'
import {
  createCameraFlashesMaterial,
  createConfettiMaterial,
  createImpactWaveMaterial,
  createLedWallMaterial,
  createPhoneScreenMaterial,
  createSparkFountainMaterial,
  createStageBeamsMaterial,
  createStageFloorMaterial,
  createTheatreUniforms,
  type TheatreUniforms,
} from '../../engine/render/tsl/TheatreShaders'
import {
  type CueFrame,
  cue,
  decisiveFactor,
  goldMargin,
  margin,
  peak,
  points,
  run,
  verdict,
} from '../simulation/cues'
import type { RehearsalSummary } from '../simulation/impact'
import type { GameState } from '../simulation/model'
import { type AudienceLayout, audience } from './audience'
import { type DrawableCanvasTexture, group, panel, seed, tex } from './geo'

const ease = (a: number, b: number, t: number): number => MathUtils.smoothstep(t, a, b)

const channels: Record<string, string> = {
  hall: '现场发布会',
  social: 'X 直播发布',
  quiet: '官网静默上线',
}

const rival = (s: RehearsalSummary): string => s.board?.find((v) => !v.player)?.name ?? ''
const opponent = (s: RehearsalSummary): string => `原榜首 ${rival(s)}  ·  ${points(s.leader)} 分`
const reason = (s: RehearsalSummary): string =>
  s.parts && s.board?.some((v) => !v.player && v.parts)
    ? decisiveFactor(s).replace(/^彩排完成　·　/, '')
    : `智能 ${points(s.intelligence)}　/　定价 $${s.price}　/　正面舆情 ${s.sentiment}%`

function typeLed(
  map: DrawableCanvasTexture,
  state: Partial<GameState>,
  frame: CueFrame,
  fit: number,
  summary?: RehearsalSummary | null,
): void {
  const [phase, num, word] = frame
  const quick = Boolean(summary?.quick)
  const channel = quick ? (channels[summary?.channel ?? 'hall'] ?? channels.hall!) : ''
  const model = quick ? String(summary?.name || 'CHAIR-2') : String(state.model || 'CHAIR-2')
  const company = quick
    ? String(summary?.company || summary?.org || '折叠智能')
    : String(state.company || '折叠智能')
  const accent = !quick
    ? '#bddaff'
    : summary?.channel === 'social'
      ? '#ffd1f7'
      : summary?.channel === 'quiet'
        ? '#b2ffee'
        : '#cce1ff'

  map.draw((p, w, h) => {
    p.clearRect(0, 0, w, h)
    p.translate(w / 2, 0)
    p.scale(1 / fit, 1)
    p.translate(-w / 2, 0)
    p.textAlign = 'center'
    p.textBaseline = 'middle'
    p.shadowColor = phase === 'burst' ? '#ffbf5b' : '#457aff'
    const gold = phase === 'burst'
    const frost = p.createLinearGradient(0, 130, 0, 414)
    frost.addColorStop(0, '#fff')
    frost.addColorStop(0.55, gold ? '#fff8e0' : '#ecf3ff')
    frost.addColorStop(1, gold ? '#ffc57e' : '#94bcff')
    const span = w * fit * 0.87

    const label = (
      str: string,
      y: number,
      size: number,
      weight: number,
      color: string | CanvasGradient,
      maxWidth = 1300,
      glow = 16,
      x = w / 2,
    ) => {
      const font = (n: number) =>
        `${weight} ${n}px "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif`
      p.fillStyle = color
      p.font = font(size)
      const available = Math.min(maxWidth, span)
      const measured = p.measureText(str).width
      if (measured > available) p.font = font((size * available) / measured)
      p.shadowBlur = glow
      p.fillText(str, x, y)
    }

    const band = (y: number, height: number, width = span) => {
      p.shadowBlur = 0
      p.fillStyle = '#060f2ba8'
      p.fillRect((w - width) / 2, y, width, height)
    }

    switch (phase) {
      case 'standby':
      case 'premiere':
        if (quick && summary) {
          label(`${company}    /    ${channel}`, 108, 56, 630, accent, 1130)
          label(model, 297, 224, 720, frost, 1210, 25)
          band(448, 96, Math.min(span, 1080))
          label(opponent(summary), 500, 58, 640, '#f1f5ff', Math.min(span * 0.96, 1020), 8)
        } else {
          label(company, 117, 50, 610, '#bdd8ff', 920)
          label(model, 306, 218, 710, frost, 1210, 23)
          label(
            phase === 'standby'
              ? 'S A N    F R A N C I S C O     /     0 8'
              : 'W O R L D    P R E M I E R E',
            527,
            31,
            540,
            '#e5f0ff',
            1100,
            9,
          )
        }
        break
      case 'promo':
        label('S A N    F R A N C I S C O', 121, 39, 620, '#c5dbff', 930, 15)
        label('CHAIR-2', 310, 247, 750, frost, 1240, 30)
        label('W O R L D    P R E M I E R E', 517, 32, 620, '#e5edff', 900, 11)
        break
      case 'factors':
        if (summary) {
          label(`${model}    /    ${channel || '发布评测'}`, 88, 54, 660, '#f0f5ff', 1140)
          const col = span / 3
          const values: readonly (readonly [string, string])[] = [
            ['智能指数', points(summary.intelligence)],
            ['API 定价', `$${summary.price}`],
            ['正面舆情', `${summary.sentiment}%`],
          ]
          for (let i = 0; i < 3; i++) {
            const x = w / 2 + col * (i - 1)
            label(values[i]![0], 207, 55, 620, accent, col * 0.9, 9, x)
            label(values[i]![1], 333, 145, 710, frost, col * 0.89, 20, x)
          }
          band(447, 99)
          label(
            `满意度 ${summary.users}   /   信用 ${summary.trust}   /   热度 ${summary.heat}`,
            500,
            50,
            590,
            '#e4f1ff',
            span * 0.95,
            6,
          )
        }
        break
      case 'count':
        label('瘫坐指数即将揭晓', 109, 57, 620, '#dbeaff')
        label(String(num ?? ''), 341, 337, 700, frost, 900, 35)
        if (quick && summary) label(opponent(summary), 532, 51, 610, '#edf5ff', 1120, 10)
        break
      case 'score':
      case 'burst':
      case 'result':
        if (summary) {
          const scoreNum = Number(num ?? 0)
          label(
            `瘫坐指数    /    ${quick ? opponent(summary) : `原榜首 ${points(summary.leader)}`}`,
            85,
            55,
            620,
            '#f8f9ff',
            quick ? 1280 : 1050,
            12,
          )
          label(points(scoreNum), 292, gold ? 334 : 297, 730, frost, 1230, 31)
          if (word) {
            p.shadowColor = '#101628'
            const width = Math.min(span, gold ? 1050 : word.length > 5 ? 692 : 530)
            band(436, 126, width)
            label(
              word,
              506,
              gold ? 77 : 96,
              860,
              quick && phase === 'result' && scoreNum < summary.leader ? '#ffc5c5' : '#ffffee',
              width - 50,
              19,
            )
          } else {
            label(model, 511, 50, 640, '#dfeaff', 880)
          }
        }
        break
      case 'end':
        if (summary) {
          const scoreNum = Number(num ?? 0)
          label(
            `${quick ? `${model}    /    ` : ''}瘫坐指数    /    ${summary.tied ? '并列' : ''}第 ${summary.rank} 名`,
            80,
            57,
            640,
            quick ? accent : '#cbddff',
          )
          label(points(scoreNum), 231, 224, 720, frost)
          label(String(word ?? ''), 389, 78, 670, '#fff')
          band(456, 102)
          label(
            quick
              ? reason(summary)
              : `智能 ${points(summary.intelligence)}   /   定价 $${summary.price}   /   正面舆情 ${summary.sentiment}%`,
            511,
            52,
            610,
            '#eff5ff',
            span * 0.95,
            8,
          )
        }
        break
    }
  })
}

export type LampSpecTuple = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
]

function createIdentityMatrices(mesh: InstancedMesh, count: number): void {
  const id = new Object3D()
  id.updateMatrix()
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, id.matrix)
  mesh.instanceMatrix.needsUpdate = true
}

function beams(root: Group, uniforms: TheatreUniforms): LampSpecTuple[] {
  const geo = new PlaneGeometry(1, 1)
  geo.translate(0, 0.5, 0)
  const specs: LampSpecTuple[] = []
  const topColors = [0x92abff, 0x829aff, 0xd3b5ff, 0x93beff, 0xf4d8af, 0xb6adff] as const
  const botColors = [0x88a7ff, 0x6c97ff, 0x829bff, 0xc6a2ff, 0xffd291] as const

  for (const side of [-1, 1] as const) {
    for (let j = 0; j < 6; j++) {
      const x = side * (2.72 + 1.375 * j)
      specs.push([
        x,
        8.1,
        -4.68,
        side * (7.54 + 0.57 * j),
        1.04,
        -5.62,
        3.56,
        j + 0.41,
        topColors[j]!,
      ])
    }
    for (let j = 0; j < 5; j++) {
      const x = side * (7.96 + 0.574 * j)
      specs.push([
        x,
        1.38,
        -4.49,
        side * (7.18 + 0.89 * j),
        8.32,
        -6.23,
        2.48,
        j + 9,
        botColors[j]!,
      ])
    }
    for (let j = 0; j < 3; j++) {
      specs.push([
        side * 9.56,
        8.66,
        -0.88 + j * 3.69,
        side * 7.77,
        0.36,
        j * 3.73,
        3.8,
        j + 15,
        0x7d96e5,
      ])
    }
  }

  geo.setAttribute(
    'aSource',
    new InstancedBufferAttribute(new Float32Array(specs.flatMap((s) => s.slice(0, 3))), 3),
  )
  geo.setAttribute(
    'aTarget',
    new InstancedBufferAttribute(new Float32Array(specs.flatMap((s) => s.slice(3, 6))), 3),
  )
  geo.setAttribute(
    'aMeta',
    new InstancedBufferAttribute(new Float32Array(specs.flatMap((s) => s.slice(6, 8))), 2),
  )

  const mat = createStageBeamsMaterial(uniforms)
  const o = new InstancedMesh(geo, mat, specs.length)
  createIdentityMatrices(o, specs.length)
  specs.forEach((s, i) => {
    o.setColorAt(i, new Color(s[8]))
  })
  if (o.instanceColor) o.instanceColor.needsUpdate = true
  o.frustumCulled = false
  o.raycast = () => {}
  root.add(o)
  return specs
}

function cameras(
  root: Group,
  layout: AudienceLayout,
  uniforms: TheatreUniforms,
): (enabled: boolean, social: boolean) => void {
  const geo = new PlaneGeometry(0.6, 0.6)
  const rng = seed(872)
  const perRow = 6
  const total = perRow * 10
  const locs = new Float32Array(total * 3)
  const mat = createCameraFlashesMaterial(uniforms)
  const o = new InstancedMesh(geo, mat, total)
  const matrix = new Matrix4()

  for (let row = 0; row < 10; row++) {
    for (let i = 0; i < perRow; i++) {
      const col = Math.floor((((i % 3) + rng()) * layout.count) / 3)
      const lx = (i < 3 ? -1 : 1) * (layout.x(col) + 0.24)
      const ly = layout.height(row) + 1.26 + 0.17 * rng()
      const lz = layout.z(row) + 0.09
      const idx = row * perRow + i
      locs[idx * 3] = lx
      locs[idx * 3 + 1] = ly
      locs[idx * 3 + 2] = lz
      matrix.makeTranslation(lx, ly, lz)
      o.setMatrixAt(idx, matrix)
    }
  }
  geo.setAttribute('aLoc', new InstancedBufferAttribute(locs, 3))
  o.instanceMatrix.needsUpdate = true
  o.visible = false
  o.frustumCulled = false
  root.add(o)
  return (enabled, social) => {
    o.visible = enabled
    o.count = perRow * (social ? 5 : 10)
  }
}

function fountain(root: Group, uniforms: TheatreUniforms): InstancedMesh {
  const rng = seed(5235)
  const count = 2432
  const geo = new PlaneGeometry(1, 1)
  const jets: number[] = []
  const motion: number[] = []
  const anchors = [5.22, 5.22, 7.72, 7.72, 9.6, 9.6] as const
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? -1 : 1
    const c = i % 6
    jets.push(side * anchors[c]!, 1.085, -3.31 - rng() * 0.83, rng() ** 2 * 2.74 + 0.03 * (i % 8))
    motion.push((rng() - 0.5) * 2.6 - side * 0.74, 5.1 + rng() * 7.1, (rng() - 0.6) * 1.93, rng())
  }
  geo.setAttribute('aStart', new InstancedBufferAttribute(new Float32Array(jets), 4))
  geo.setAttribute('aVelocity', new InstancedBufferAttribute(new Float32Array(motion), 4))
  const mat = createSparkFountainMaterial(uniforms)
  const o = new InstancedMesh(geo, mat, count)
  createIdentityMatrices(o, count)
  o.visible = false
  o.frustumCulled = false
  root.add(o)
  return o
}

function impactEffects(root: Group, uniforms: TheatreUniforms): (t: number) => void {
  const wave = new Mesh(new PlaneGeometry(48, 30), createImpactWaveMaterial(uniforms))
  wave.position.set(0, 4.5, -5.36)
  wave.visible = false
  root.add(wave)

  const rng = seed(80)
  const count = 1520
  const g = new PlaneGeometry(1, 1)
  const origins: number[] = []
  const randoms: number[] = []
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1
    origins.push(
      side * (1.7 + 7.34 * rng()),
      7.97 + rng() * 1.22,
      -3.7 + rng() * 14.4,
      rng() * 0.95,
    )
    randoms.push(rng(), rng(), rng(), rng())
  }
  g.setAttribute('aBegin', new InstancedBufferAttribute(new Float32Array(origins), 4))
  g.setAttribute('aRandoms', new InstancedBufferAttribute(new Float32Array(randoms), 4))
  const foilMesh = new InstancedMesh(g, createConfettiMaterial(uniforms), count)
  createIdentityMatrices(foilMesh, count)
  foilMesh.visible = false
  foilMesh.frustumCulled = false
  root.add(foilMesh)

  return (t) => {
    wave.visible = t >= 0 && t < 1.1
    foilMesh.visible = t >= 0 && t < 3.89
  }
}

export interface ShowFrameResult {
  fire: number
  flash: number
  live: boolean
  caption: string
  style: string
}

export interface ShowController {
  tick(
    t: number,
    realTime?: number,
    summary?: RehearsalSummary | null,
    poster?: boolean,
    company?: string,
  ): ShowFrameResult
  promo(t: number): ShowFrameResult
  lamps: LampSpecTuple[]
  readonly playing: boolean
  duration: number
}

export function makeShow(
  root: Group,
  layout: AudienceLayout,
  state: Partial<GameState>,
): ShowController {
  const map = tex(1536, 608)
  map.minFilter = LinearFilter
  map.generateMipmaps = false
  const uniforms = createTheatreUniforms(map)
  const panelMaterial = createLedWallMaterial(uniforms)
  panelMaterial.addEventListener('dispose', () => map.dispose())

  const led = panel(root, panelMaterial, 15.6, 6.15, 0, 4.695, -7.968)
  led.name = '08 • LED panorama'

  const floor = panel(root, createStageFloorMaterial(uniforms), 21.7, 5.52, 0, 0.997, -5.54)
  floor.rotation.x = -Math.PI / 2

  const crowd = group(root, 0, 0, 0)
  audience(crowd, uniforms, createPhoneScreenMaterial(uniforms), layout)
  crowd.visible = false

  const cut = (layout.z(4) + layout.z(5)) / 2
  const sections = crowd.children
    .filter((child): child is InstancedMesh => child instanceof InstancedMesh)
    .map((inst) => {
      let front = 0
      const data = inst.instanceMatrix.array
      while (front < inst.count && (data[16 * front + 14] ?? 0) < cut) front++
      return { mesh: inst, front, all: inst.count }
    })

  const shutters = cameras(root, layout, uniforms)
  const sparks = fountain(root, uniforms)
  const impactFrame = impactEffects(root, uniforms)
  const lamps = beams(root, uniforms)

  let last = ''
  let playing = false
  let caption = ''

  function tick(
    t: number,
    realTime = 0,
    summary?: RehearsalSummary | null,
    poster = false,
    company = state.company,
  ): ShowFrameResult {
    const live = t >= 0 || poster
    const quick = Boolean(summary?.quick)
    const style = poster ? 'promo' : quick ? summary?.channel || 'hall' : ''
    const social = style === 'social'
    const quiet = style === 'quiet'
    const fit = live
      ? MathUtils.clamp(
          ((globalThis.innerWidth || 1920) / (globalThis.innerHeight || 1080)) *
            (poster ? 1.37 : 1.25),
          0.395,
          1,
        )
      : 1
    const frame: CueFrame = poster ? ['promo'] : cue(t, summary)
    const key = `${frame.join('/')}|${state.model ?? ''}|${company ?? ''}|${fit}|${style}`

    if (last !== key) {
      typeLed(
        map,
        { ...state, company: company ?? state.company ?? '折叠智能' },
        frame,
        fit,
        summary,
      )
      last = key
      switch (frame[0]) {
        case 'promo':
          caption = ''
          break
        case 'factors':
          caption = 'API 定价　·　美元 / 百万 Token'
          break
        case 'count':
        case 'score':
          caption = quick ? `${channels[style] ?? ''}　·　瘫坐指数` : '彩排演示　·　瘫坐指数'
          break
        case 'burst':
        case 'result':
          caption = summary
            ? `瘫坐指数 ${points(Number(frame[1] ?? 0))}　·　${verdict(summary)}`
            : ''
          break
        case 'end':
          caption = summary ? (quick ? reason(summary) : decisiveFactor(summary)) : ''
          break
        default:
          caption =
            quick && summary
              ? `${channels[style] ?? ''}　·　${opponent(summary)}`
              : '现场彩排　·　旧金山'
      }
      floor.position.y = style ? 1.009 : 0.997
      for (const { mesh: inst, front, all } of sections) {
        inst.count = social ? front : all
      }
    }

    playing = live
    crowd.visible = live && !quiet
    uniforms.fit.value = fit
    const d = summary ? margin(summary) : -Infinity
    const gold = d >= goldMargin
    const blast = gold ? t - peak : -1
    uniforms.now.value = poster ? realTime * 0.81 : live ? t : realTime * 0.55
    uniforms.awe.value = d > -1 ? ease(7.61, 7.93, t) * (1 - ease(8.49, 8.8, t)) : 0
    const sink = d === 0 ? peak : 8.51
    uniforms.collapse.value = d >= 0 ? ease(sink, sink + 1.12, t) * (1 - ease(13.22, 14.8, t)) : 0

    let sweep = live
      ? 0.23 + 0.22 * ease(0.1, 2, t) + 0.29 * ease(4.21, 8.9, t) + 0.26 * ease(0, 0.27, blast)
      : 0
    const wash = uniforms.wash.value.set(0, 0, 0)
    if (poster) {
      sweep = 0.94 + 0.13 * Math.sin(realTime * 0.74)
      wash.set(0.047, 0.054, 0.08)
    } else if (quick) {
      const beat = (q: number) => Math.exp(-Math.abs(t - q) * 8)
      const reveal = beat(peak)
      sweep *= quiet ? 0.4 : social ? 1.14 : 1.32
      sweep +=
        0.4 * (beat(2.58) + beat(3.75) + reveal) +
        (d > -1 ? 0.44 * beat(7.71) : 0) +
        (d > 0 ? 0.4 * beat(8.51) : 0)
      if (social) wash.set(0.37, -0.041, 0.04)
      if (quiet) wash.set(0, 0.42, -0.45)
      if (d < 0) {
        const halt = ease(peak, peak + 0.16, t) * (1 - ease(13.91, 14.48, t))
        sweep *= 1 - 0.94 * halt
        wash.set(wash.x + 0.75 * halt, wash.y * (1 - halt), wash.z * (1 - halt) - 0.68 * halt)
      }
    }

    uniforms.sweep.value = sweep
    shutters(poster || Boolean(quick && !quiet), social)
    uniforms.shutters.value = poster
      ? 0.98
      : d < 0 && t >= peak
        ? 0
        : 1.24 + 2.71 * ease(7.68, 9, t) * (1 - ease(12.81, 14.2, t))
    uniforms.fire.value = ease(0, 0.22, blast) * (1 - ease(13.54, 14.78, t))
    uniforms.flash.value = gold ? Math.exp(-Math.abs(blast) * 5) : 0
    uniforms.burstTime.value = blast
    impactFrame(blast)
    sparks.visible = blast > 0 && t < 14.65

    return {
      fire: uniforms.fire.value,
      flash: uniforms.flash.value,
      live,
      caption,
      style,
    }
  }

  return {
    tick,
    promo: (t: number) => tick(-1, t, null, true),
    lamps,
    get playing() {
      return playing
    },
    duration: run,
  }
}
