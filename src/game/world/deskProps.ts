import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  type ColorRepresentation,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  type Material,
  type Mesh,
  Object3D,
  PointLight,
  Shape,
  SpotLight,
  type Texture,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three/webgpu'
import {
  add,
  applyShadowScale,
  batch,
  box,
  contact,
  cyl,
  flat,
  group,
  half,
  mesh,
  panel,
  seed,
  shine,
  solid,
  tex,
} from './geo'

// Local occlusion for small grounding details. Three falloff widths emulate the penumbra near the base.
export function base(
  root: Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  corner = 0,
  angle = 0,
): void {
  const long = Math.max(w, d)
  const a = long * 2.2
  const map = tex(256, 256, (p, size) => {
    p.translate(128, 128)
    const k = size / a
    const layers: readonly (readonly [number, number, number])[] = [
      [18, 0.68, 1.12],
      [6, 0.78, 1],
      [2, 0.94, 0.995],
    ]
    for (const [sigma, alpha, f] of layers) {
      p.filter = `blur(${sigma}px)`
      p.fillStyle = `rgba(0,0,0,${alpha})`
      p.beginPath()
      if (corner === 1) {
        p.ellipse(0, 0, w * k * 0.5 * f, d * k * 0.5 * f, 0, 0, Math.PI * 2)
      } else {
        p.roundRect(-w * k * 0.5 * f, -d * k * 0.5 * f, w * k * f, d * k * f, k * corner)
      }
      p.fill()
    }
  })
  const o = panel(
    root,
    flat(0x080506, { map, transparent: true, depthWrite: false }),
    a,
    a,
    x,
    y,
    z,
  )
  o.rotation.order = 'YXZ'
  o.rotation.set(-half, angle, 0)
  o.raycast = () => {}
}

function rounded(
  g: Object3D,
  w: number,
  h: number,
  d: number,
  r: number,
  z: number,
  m: Material | ColorRepresentation,
): Mesh {
  const a = -w * 0.5
  const b = -h * 0.5
  const v = new Shape()
  v.moveTo(a + r, b)
  v.lineTo(-a - r, b)
  v.absarc(-a - r, b + r, r, -half, 0, false)
  v.lineTo(-a, -b - r)
  v.absarc(-a - r, -b - r, r, 0, half, false)
  v.lineTo(a + r, -b)
  v.absarc(a + r, -b - r, r, half, 2 * half, false)
  v.lineTo(a, b + r)
  v.absarc(a + r, b + r, r, 2 * half, 3 * half, false)
  const shape = new ExtrudeGeometry(v, {
    depth: d,
    bevelSize: 0.005,
    bevelThickness: 0.005,
    bevelSegments: 3,
    curveSegments: 8,
  })
  return mesh(g, shape, m, 0, 0, z)
}

export function keyboard(scene: Object3D): void {
  const kb = group(scene, -0.15, 0.019, 1.41, 'desktop')
  kb.rotation.x = 0.045
  const aluminum = solid(0x71787b, 0.38, 0.74)
  box(kb, aluminum, 2.014, 0.066, 0.732, 0, 0.036, 0, 0.033)
  box(kb, 0x27272a, 1.963, 0.016, 0.686, 0, 0.07, 0, 0.014)
  const mat = solid(0x303034, 0.41, 0.16)
  const key = batch(kb, new RoundedBoxGeometry(1, 1, 1, 2, 0.094), mat)
  const edgeWidths = [1, 1.45, 1.45, 1.91, 2.4, 1] as const
  const map = tex(1536, 540, (p, w, h) => {
    const rows = [
      ['esc', '☀', '☼', '▣', '⌕', '◖', '☾', '◂◂', 'Ⅱ', '▸▸', '◁', '◀', '◀))', '●'],
      ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '–', '+', '⌫'],
      ['Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\'],
      ['caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', '“', 'return'],
      ['shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'shift'],
      ['fn', '⌃', '⌥', '⌘', '', '⌘', '⌥', '◂', '▴', '▸'],
    ]
    rows.forEach((row, j) => {
      let x = -0.976
      const widths = row.map((_, i) =>
        j === 5 && i === 4 ? 5.9 : i === 0 || i === row.length - 1 ? edgeWidths[j]! : 1,
      )
      const total = widths.reduce((a, b) => a + b, 0)
      row.forEach((c, i) => {
        const size = (1.952 * widths[i]!) / total
        const cx = x + size / 2
        key.put(cx, 0.092, -0.28 + j * 0.112, size - 0.011, 0.05, 0.101)
        p.font = `${c.length > 1 ? 18 : 26}px Arial`
        p.textAlign = 'center'
        p.fillStyle = '#e1e1df'
        p.fillText(c, (cx / 1.952 + 0.5) * w, ((j + 0.59) * h) / 6)
        x += size
      })
    })
  })
  key.end()
  panel(
    kb,
    flat(0xffffff, { map, transparent: true, depthWrite: false }),
    1.952,
    0.672,
    0,
    0.118,
    0,
  ).rotation.x = -half

  const mouse = group(scene, 1.217, 0.024, 1.457, 'desktop')
  mouse.rotation.y = -0.135
  // Individual left/right shells, thumb relief and a knurled wheel.
  const shell = solid(0x323637, 0.385, 0.36)
  const trim = solid(0x18191c, 0.49, 0.15)
  function skin(u: number, v: number): [number, number, number] {
    const a = v * 2 * Math.PI - Math.PI
    const z = 0.306 * Math.sin(a)
    const k = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.59
    const w = 0.169 * (1 + 0.094 * Math.sin(a * 2) - 0.024 * Math.cos(3 * a))
    const h = 0.058 * (1 + 0.175 * Math.sin(a * 1.78))
    const c = Math.cos(u)
    const s = Math.sin(u)
    const x = w * k * Math.sign(c) * Math.abs(c) ** 0.637
    const y =
      0.072 +
      0.015 * Math.sin(a) +
      0.015 * Math.cos(a) +
      0.087 * Math.sign(s) * Math.abs(s) ** 0.78 * Math.abs(k) * (h / 0.058)
    return [x, y, z]
  }
  function segment(v1: number, v2: number, u1: number, u2: number, m: Material, dy: number): void {
    const pts: number[] = []
    const indices: number[] = []
    const N = 36
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const v = v1 + ((v2 - v1) * j) / N
        const u = u1 + ((u2 - u1) * i) / N
        const p = skin(u, v)
        pts.push(p[0], p[1] + dy, p[2])
        if (i * j > 0) {
          const a = i + j * (N + 1)
          indices.push(a - N - 2, a - N - 1, a, a - N - 2, a, a - 1)
        }
      }
    }
    const geo = new BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position', new Float32BufferAttribute(pts, 3))
    geo.computeVertexNormals()
    mesh(mouse, geo, m)
  }
  segment(0.25, 0.75, 0, Math.PI * 2, trim, 0)
  segment(0.252, 0.518, 0.12, half - 0.019, shell, 0.008)
  segment(0.252, 0.518, half + 0.019, Math.PI - 0.12, shell, 0.008)
  segment(0.52, 0.748, 0.12, Math.PI - 0.12, shell, 0.008)
  const wheel = cyl(mouse, solid(0x101115, 0.47, 0.38), 0.047, 0.045, 0, 0.145, -0.129, 0.047, 44)
  wheel.rotation.z = half
  for (const i of [-1, 1] as const) {
    cyl(mouse, solid(0x9d9688, 0.34, 0.86), 0.045, 0.004, i * 0.019, 0.145, -0.129).rotation.z =
      half
  }
  box(mouse, trim, 0.033, 0.012, 0.047, 0, 0.186, -0.036, 0.005)
}

function lathe(
  g: Object3D,
  m: Material | ColorRepresentation,
  points: readonly (readonly [number, number])[],
  x = 0,
  y = 0,
  z = 0,
): Mesh {
  const shape = new LatheGeometry(
    points.map(([a, b]) => new Vector2(a, b)),
    80,
  )
  return mesh(g, shape, m, x, y, z)
}

export function deskLamp(scene: Object3D, map: Texture, shadowMapScale = 1): () => void {
  const g = group(scene, 3.156, 0, -0.048, 'lamp')
  const metal = solid(0xd0a76d, 0.235, 0.92)
  const obsidian = solid(0x292624, 0.275, 0.82)
  lathe(g, obsidian, [
    [0, 0.006],
    [0.404, 0.006],
    [0.418, 0.019],
    [0.418, 0.044],
    [0.415, 0.049],
    [0.388, 0.06],
    [0.33, 0.076],
    [0.26, 0.084],
    [0.16, 0.095],
    [0.11, 0.107],
    [0.079, 0.134],
    [0.053, 0.159],
    [0.048, 0.233],
    [0.045, 1.264],
    [0.08, 1.335],
    [0, 1.335],
  ])
  cyl(g, metal, 0.419, 0.008, 0, 0.047, 0)
  cyl(g, metal, 0.058, 0.999, 0, 0.661, 0, 0.06)
  for (const y of [0.158, 0.187, 1.088, 1.106]) cyl(g, obsidian, 0.066, 0.021, 0, y, 0)
  cyl(g, obsidian, 0.084, 0.195, 0, 1.197, 0, 0.066)
  const curve: [number, number][] = [
    [0.697, 1.212],
    [0.703, 1.238],
  ]
  for (let i = 0; i <= 36; i++) {
    curve.push([0.703 * Math.cos((i / 36) * half), 1.249 + 0.507 * Math.sin((i / 36) * half)])
  }
  const shade = solid(0x302e2b, 0.315, 0.71)
  shade.side = DoubleSide
  lathe(g, shade, curve)
  cyl(g, metal, 0.707, 0.016, 0, 1.226, 0, 0.707, 128)
  cyl(g, obsidian, 0.062, 0.041, 0, 1.766, 0)
  cyl(g, metal, 0.041, 0.01, 0, 1.789, 0)
  const light = flat(0xffefcf)
  lathe(g, light, [
    [0, 1.141],
    [0.09, 1.135],
    [0.41, 1.147],
    [0.612, 1.163],
    [0.692, 1.178],
    [0.702, 1.187],
    [0.702, 1.218],
    [0.592, 1.233],
    [0, 1.238],
  ])
  const bloom = shine(g, map, 0xffa14e, 0.55, 2.47, 1.74, 0, 1.039, 0)
  const flare = shine(g, map, 0xffb350, 0.39, 2.34, 0.432, 0, 1.16, 0.46)
  const lamp = add(g, new PointLight(0xffac59, 3.29, 3.97, 2), 0, 0.964, 0.045)
  const cone = add(g, new SpotLight(0xffa34f, 3.128, 4.31, 1.15, 0.88, 1.93), 0, 1.084, 0.139)
  cone.target = add(g, new Object3D(), -0.37, 0, 0.834)
  cone.castShadow = true
  applyShadowScale(cone, 1024, 1024, shadowMapScale)
  cone.shadow.camera.near = 0.111
  cone.shadow.normalBias = 0.005
  cone.shadow.bias = -0.0001
  cone.shadow.autoUpdate = false
  cone.shadow.needsUpdate = true
  const cable = new CatmullRomCurve3([
    new Vector3(0.29, 0.038, -0.23),
    new Vector3(0.7, 0.026, -0.42),
    new Vector3(0.59, 0.021, -0.96),
    new Vector3(0.55, -0.22, -1.72),
  ])
  mesh(g, new TubeGeometry(cable, 40, 0.018, 8, false), solid(0x19191c))
  contact(scene, map, 3.16, -0.025, 1.94, 1.66, 1)
  contact(scene, map, 3.15, -0.032, 1.26, 1.24, 1)
  return () => {
    lamp.visible = !lamp.visible
    cone.visible = lamp.visible
    flare.visible = lamp.visible
    bloom.visible = lamp.visible
    light.color.set(lamp.visible ? 0xffefcf : 0x767066)
  }
}

export function cup(scene: Object3D, map: Texture): void {
  const g = group(scene, 2.511, 0.004, 1.491)
  g.rotation.y = -0.43
  const ceramic = solid(0xa99478, 0.362, 0.014)
  lathe(g, ceramic, [
    [0.01, 0.024],
    [0.147, 0.024],
    [0.212, 0.032],
    [0.351, 0.062],
    [0.411, 0.082],
    [0.423, 0.092],
    [0.422, 0.101],
    [0.402, 0.105],
    [0.311, 0.085],
    [0.206, 0.065],
    [0.141, 0.054],
    [0.01, 0.05],
  ])
  lathe(g, ceramic, [
    [0.01, 0.053],
    [0.127, 0.054],
    [0.159, 0.072],
    [0.163, 0.092],
    [0.181, 0.104],
    [0.212, 0.137],
    [0.235, 0.188],
    [0.243, 0.232],
    [0.255, 0.381],
    [0.253, 0.389],
    [0.248, 0.393],
    [0.234, 0.393],
    [0.23, 0.388],
    [0.22, 0.241],
    [0.195, 0.173],
    [0.16, 0.142],
    [0.01, 0.124],
  ])
  const espresso = tex(512, 512, (p, w, h) => {
    const rnd = seed(42)
    const c = p.createRadialGradient(232, 247, 20, 248, 250, 257)
    const stops = [0, 0.36, 0.68, 0.76, 0.82, 0.91, 0.976, 1] as const
    const palette = [
      '#210f0a',
      '#24130a',
      '#2b1508',
      '#37200d',
      '#572e13',
      '#844623',
      '#dcad62',
      '#edd494',
    ] as const
    palette.forEach((v, i) => {
      c.addColorStop(stops[i]!, v)
    })
    p.fillStyle = c
    p.fillRect(0, 0, w, h)
    for (let i = 0; i < 1500; i++) {
      const a = rnd() * 6.283
      const r = 250 - rnd() ** 2 * 58
      p.fillStyle = rnd() < 0.5 ? '#491d0a8a' : '#eec49b7c'
      p.beginPath()
      p.arc(256 + r * Math.sin(a), 256 + r * Math.cos(a), rnd() * 4.9, 0, 6.3)
      p.fill()
    }
  })
  mesh(
    g,
    new CircleGeometry(0.233, 72),
    flat(0xc89869, { map: espresso }),
    0,
    0.369,
    0,
  ).rotation.x = -half
  const points: readonly (readonly [number, number])[] = [
    [0.238, 0.322],
    [0.345, 0.335],
    [0.388, 0.295],
    [0.374, 0.217],
    [0.255, 0.135],
    [0.208, 0.145],
  ]
  const path = new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)))
  mesh(g, new TubeGeometry(path, 36, 0.027, 16, false), ceramic)
  contact(scene, map, 2.5, 1.485, 2.01, 1.929, 1)
  contact(scene, map, 2.495, 1.512, 1.236, 1.336, 0.91)
  contact(scene, map, 2.228, 1.746, 1.37, 0.897, 0.91)
}

export function notepad(scene: Object3D, map: Texture): void {
  const g = group(scene, -1.942, 0.049, 1.435, 'calendar')
  g.rotation.y = 0.225
  const leather = solid(0x553329, 0.67, 0.11)
  box(g, leather, 0.821, 0.094, 1.021, 0, 0.002, 0, 0.039)
  box(g, 0xe8d6b5, 0.811, 0.06, 1.019, 0.007, 0.01, 0.004, 0.021)
  box(g, leather, 0.832, 0.026, 1.034, 0, 0.052, 0, 0.022)
  box(g, 0x291c19, 0.041, 0.124, 1.05, 0.316, 0.009, 0, 0.009)
  const binding = tex(512, 640, (p, w, h) => {
    p.beginPath()
    p.roundRect(12, 12, w - 24, h - 24, 14)
    p.setLineDash([5, 5])
    p.strokeStyle = '#b48c6644'
    p.lineWidth = 2.5
    p.stroke()
    p.fillStyle = '#1f0d08a1'
    p.fillRect(35, 5, 4, h - 10)
    p.fillStyle = '#fff4c144'
    p.fillRect(39, 5, 2, h - 10)
  })
  panel(
    g,
    flat(0xffffff, { map: binding, transparent: true }),
    0.827,
    1.027,
    0,
    0.066,
    0,
  ).rotation.x = -half
  base(g, 0.005, 0.067, 0.035, 0.048, 0.859, 0.021, -0.274)
  const c = tex(512, 256, (p) => {
    p.fillStyle = '#e5bd74'
    p.font = 'bold 35px Georgia'
    p.fillText('FIELD NOTES', 12, 83)
    p.font = '24px Georgia'
    p.fillText('San Francisco, CA', 12, 129)
  })
  panel(
    g,
    flat(0xffd2a1, { map: c, transparent: true }),
    0.681,
    0.319,
    0,
    0.066,
    -0.224,
  ).rotation.x = -half
  const b = solid(0xb58d59, 0.28, 0.81)
  const pen = group(g, 0.012, 0.088, 0.032)
  pen.rotation.y = -0.274
  cyl(pen, b, 0.024, 0.809, 0, 0, 0).rotation.x = half
  cyl(pen, 0x16171a, 0.025, 0.471, 0, 0, -0.076).rotation.x = half
  cyl(pen, b, 0.024, 0.081, 0, 0, 0.441, 0.002).rotation.x = -half
  contact(scene, map, -1.942, 1.445, 1.75, 1.71, 0.93)
}

export function handset(scene: Object3D, map: Texture, display: Texture): void {
  const dock = group(scene, 1.753, 0, 0.853, 'phone')
  dock.rotation.y = -0.257
  const titanium = solid(0xbcb3a7, 0.27, 0.79)
  cyl(dock, titanium, 0.328, 0.049, 0, 0.049, 0)
  cyl(dock, 0x1d1f21, 0.317, 0.019, 0, 0.077, 0)
  box(dock, titanium, 0.174, 0.443, 0.07, 0, 0.27, -0.163, 0.031)
  const g = group(dock, 0, 0.628, 0)
  g.rotation.x = -0.23
  rounded(g, 0.538, 1.1, 0.065, 0.081, -0.034, titanium)
  rounded(g, 0.523, 1.086, 0.009, 0.078, 0.029, 0x060508)
  panel(g, flat(0xffffff, { map: display, transparent: true }), 0.499, 1.061, 0, 0, 0.046)
  for (const y of [0.193, 0.032]) box(g, titanium, 0.014, 0.125, 0.03, -0.271, y, 0, 0.006)
  contact(scene, map, 1.74, 0.76, 1.44, 1.113, 0.96)
}
