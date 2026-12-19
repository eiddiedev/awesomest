import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  MeshStandardNodeMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  type UniformNode,
} from 'three/webgpu'
import {
  createCoolingFluidMaterial,
  createDatacenterDustMesh,
  createDatacenterFloorMaterial,
  createLightConeMaterial,
  createRackMaterial,
} from '../../engine/render/tsl/DatacenterShaders'

function surface(w: number, h = w) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  const c = el.getContext('2d')!
  function rect(fill: string | CanvasGradient, x: number, y: number, b: number, d: number): void {
    c.fillStyle = fill
    c.fillRect(x, y, b, d)
  }
  function txt(
    value: string,
    x: number,
    y: number,
    size: number,
    color = '#d7e4e7',
    width = w,
  ): void {
    c.fillStyle = color
    c.font = `bold ${size}px Arial, sans-serif`
    c.fillText(value, x, y, width)
  }
  function texture(): CanvasTexture {
    const m = new CanvasTexture(el)
    m.colorSpace = SRGBColorSpace
    m.anisotropy = 4
    return m
  }
  return { c, rect, txt, texture }
}

function randomizer(seedVal = 1883): () => number {
  let s = seedVal
  return () => {
    s = Math.imul(s, 16807) >>> 0
    return s / 4294967296
  }
}

export function signage(
  value: string,
  sub = '',
  style = 'white',
  ratio = 2,
): MeshBasicNodeMaterial | MeshStandardNodeMaterial {
  const h = style === 'hazard' ? 64 : style === 'bay' || style === 'wall' ? 512 : 256
  const w = Math.round(h * ratio)
  const { c, rect, txt, texture } = surface(w, h)
  const random = randomizer()

  if (style === 'deck') {
    txt(value, 0, h * 0.863, h * 0.868, '#e2e4da', w * 0.271)
    txt('SFO     /     SECTOR   03', w * 0.318, h * 0.411, h * 0.231, '#dcb177', w * 0.551)
    txt(sub, w * 0.311, h * 0.817, h * 0.361, '#e2e4da', w * 0.619)
    rect('#dde5e8', w * 0.31, h * 0.129, w * 0.608, h * 0.022)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 6731; i++) {
      rect('rgba(0,0,0,.49)', random() * w, random() * h, random() * 9, random() * 4.9)
    }
  } else if (style === 'hazard') {
    rect('#db9828', 0, 0, w, h)
    c.transform(1, 0, -0.65, 1, 0, 0)
    for (let x = 0; x < w + h; x += h * 1.025) rect('#0c161e', x, 0, h * 0.525, h)
  } else if (style === 'vent') {
    rect('#151b1f', 0, 0, w, h)
    for (let i = 0; i < 24; i++) {
      const y = i * 10 + 8
      rect('#334149', 6, y, w - 12, 6)
      rect('#596972', 6, y, w - 12, 2)
    }
    for (const x of [13, w - 19, w * 0.5]) rect('#263138', x, 0, 5, h)
  } else if (style === 'scope') {
    rect('#081522', 0, 0, w, h)
    txt(value, 14, 34, 27, '#f5fcff')
    txt(sub, 194, 34, 22, '#85adbd')
    for (let j = 0; j < 4; j++) {
      const y = 55 + j * 46
      txt(`GPU 0${j}`, 16, y + 25, 16, '#9fb9ca')
      rect('#0e263a', 84, y, 266, 38)
      for (let i = 0; i < 52; i++) {
        rect(
          i > 43 && j === 2 ? '#f4a425' : '#51bedb',
          86 + i * 5,
          y + 8 + 8 * random() + 6 * Math.sin(i * 0.367 + j * 4),
          4,
          2 + random() * 7,
        )
      }
      txt(
        `${62 + j * 3 + Math.floor(random() * 13)}°C`,
        371,
        y + 27,
        22,
        j === 2 ? '#fea621' : '#acebed',
      )
    }
  } else if (style === 'meter') {
    rect('#071722', 0, 0, w, h)
    for (let i = 0; i < 31; i++) rect('#266076', 18 + i * 12, 213, 8, 8)
    for (let i = 0; i < 24; i++) rect('#6df1f7', 18 + i * 12, 213, 8, 8)
    txt(value, 15, 122, 128, '#bdf3ff', w - 30)
    txt(sub, 18, 181, 32, '#62cce8', w - 36)
  } else if (style === 'bay') {
    rect('#101b22', 0, 0, w, h)
    rect('#364753', 0, 0, w, 4)
    rect('#273541', w * 0.058, h * 0.717, w * 0.881, 4)
    rect('#ef9833', w * 0.071, h * 0.071, w * 0.172, h * 0.027)
    txt('SFO   /   B3', w * 0.575, h * 0.101, h * 0.044, '#8aa0aa', w * 0.35)
    txt(value, w * 0.042, h * 0.659, h * 0.746, '#dce5df', w * 0.862)
    txt(sub, w * 0.077, h * 0.849, h * 0.089, '#bfd1d5', w * 0.8)
    for (let i = 0; i < 4; i++)
      rect('#6b8189', w * (i % 2 ? 0.96 : 0.031), h * (i > 1 ? 0.961 : 0.03), 4, 4)
    for (let i = 0; i < 78; i++)
      rect('#9eacb0', w * (0.076 + i * 0.004), h * 0.9, w * 0.0015, h * 0.021)
    for (let i = 0; i < 6700; i++)
      rect('rgba(5,14,19,.12)', random() * w, random() * h, random() * 5, random() * 2)
  } else if (style === 'wall') {
    txt(value, 0, h * 0.69, h * 0.935, '#e9eae5', w * 0.984)
    txt(sub, 21, h * 0.915, h * 0.147, '#e4ebea', w * 0.929)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 16_440; i++) {
      rect('rgba(0,0,0,.45)', random() * w, random() * h, random() * 6, random() * 2.9)
    }
  } else {
    const danger = style === 'warning' || style === 'orange'
    rect(style === 'exit' ? '#007c51' : danger ? '#f1a427' : '#ae3e2c', 0, 0, w, h)
    c.textAlign = 'center'
    txt(
      value,
      w * 0.5,
      h * (sub && style !== 'exit' ? 0.493 : 0.808),
      h * (sub && style !== 'exit' ? 0.534 : 0.824),
      danger ? '#12171c' : '#ffffeb',
      w * 0.879,
    )
    if (sub && style !== 'exit') {
      txt(sub, w * 0.5, h * 0.864, h * 0.224, danger ? '#15171a' : '#e8e8df', w * 0.889)
    }
  }

  const map = texture()
  if (style === 'meter' || style === 'scope' || style === 'exit') {
    return new MeshBasicNodeMaterial({ map })
  }
  return new MeshStandardNodeMaterial({
    map,
    roughness: 0.68,
    metalness: 0.1,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: style === 'bay' ? 0.275 : 0.078,
    alphaTest: style === 'deck' ? 0.357 : style === 'wall' ? 0.69 : 0,
  })
}

export function rackSkin(i: number, time: UniformNode<'float'>): MeshStandardNodeMaterial {
  const w = 384
  const h = 1104
  const { c, rect, txt, texture } = surface(w, h)
  const random = randomizer(505 + i * 144)
  const back = i === 3
  rect('#0d141a', 0, 0, w, h)
  const count = back ? 12 : 16
  for (let n = 0; n < count; n++) {
    const y = 14 + (n * 1072) / count
    const dy = 1072 / count - 3
    const ramp = c.createLinearGradient(0, y, 0, y + dy)
    ramp.addColorStop(0, '#6c7a80')
    ramp.addColorStop(0.091, '#26323a')
    ramp.addColorStop(1, '#131b21')
    rect(ramp, 7, y, 369, dy)
    for (let s = 0; s < 2; s++) {
      const x = 12 + 340 * s
      rect('#070e13', x, y + 5, 18, dy - 11)
      rect('#74818b', x + 7, y + 8, 4, dy - 18)
      for (const a of [9, dy - 12]) rect('#d3d9db', x + 4, y + a, 5, 4)
    }
    for (let j = 0; j < 3; j++) {
      const x = 39 + j * 103
      rect('#070e13', x, y + 6, 99, dy - 12)
      if (!back) {
        for (let k = 0; k < 6; k++) {
          const X = x + k * 16
          for (let row = 0; row < 7; row++) {
            rect('#30404c', X + 1 + (row % 2) * 3, y + 9 + row * 7, 9, 3)
            rect('#394450', X + 11, y + 9 + row * 7, 3, 4)
          }
        }
      } else {
        for (let k = 0; k < 3; k++) {
          rect('#2e404b', x + 4 + k * 31, y + 8, 27, dy - 16)
          rect('#03080a', x + 8 + k * 31, y + 16, 19, 14)
          rect('#03080a', x + 8 + k * 31, y + 34, 19, 13)
          rect('#6f8291', x + 8 + k * 31, y + 57, 18, 10)
        }
      }
    }
    rect('#152129', 55, y + 8, 75, dy - 16)
    txt(`U${String(2 * n + 1).padStart(2, '0')}`, 61, y + 23, 13, '#a1becd', 48)
    for (let j = 0; j < 4; j++) {
      const on = random() < 0.61
      const amber = back || random() < 0.062
      rect(on ? (amber ? '#ffbd59' : '#54eeff') : '#153541', 64 + j * 15, y + 31, 9, 5)
      rect(random() > 0.489 ? '#6ef9ad' : '#21554f', 64 + j * 15, y + 43, 7, 4)
    }
    if (!back) {
      rect('#172329', 278, y + 10, 41, dy - 19)
      for (let j = 0; j < 4; j++)
        rect(random() > 0.403 ? '#89d7ff' : '#254258', 284, y + 15 + j * 10, 26, 6)
      if (n % 4 === 0) {
        rect('#a99366', 149, y + 17, 61, 25)
        txt('PCIe  /  x16', 153, y + 33, 10, '#15232e', 54)
      }
    }
  }
  return createRackMaterial(texture(), time)
}

export function patina(metal: boolean): MeshStandardNodeMaterial {
  const { rect, texture } = surface(256)
  const random = randomizer()
  rect(metal ? '#e5dfd5' : '#797e7e', 0, 0, 256, 256)
  for (let i = 0; i < 12_063; i++)
    rect('rgba(0,0,0,.072)', random() * 256, random() * 256, metal ? 13 : 3, 1)
  for (let i = 0; i < 562; i++) {
    const x = random() * 256
    const y = random() * 256
    rect('rgba(48,43,30,.37)', x, y, random() * 7, random() * 2.65)
    rect('rgba(242,212,181,.58)', x + 0.654, y + 1.646, random() * 4, 1.3)
  }
  const map = texture()
  return new MeshStandardNodeMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0038,
    roughness: metal ? 0.341 : 0.71,
    metalness: metal ? 0.392 : 0.03,
  })
}

export function halo(): MeshBasicNodeMaterial {
  const { c, rect, texture } = surface(128)
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [x, a] of [
    [0, 0.654],
    [0.087, 0.286],
    [0.263, 0.095],
    [0.625, 0.019],
    [1, 0],
  ] as const) {
    g.addColorStop(x, `rgba(255,255,255,${a})`)
  }
  rect(g, 0, 0, 128, 128)
  return new MeshBasicNodeMaterial({
    map: texture(),
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    fog: false,
    side: DoubleSide,
  })
}

export function cooling(time: UniformNode<'float'>): MeshBasicNodeMaterial {
  return createCoolingFluidMaterial(time)
}

export function floorSurface(
  _time: UniformNode<'float'>,
  rand: () => number,
): MeshStandardNodeMaterial {
  const { c, rect, texture } = surface(768)
  rect('#73818a', 0, 0, 768, 768)
  for (let k = 0; k < 480; k++) {
    const x = rand() * 768
    const y = rand() * 768
    const r = 2 + rand() * 105
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    const col = rand() > 0.35 ? '20,23,24' : '181,192,193'
    g.addColorStop(0, `rgba(${col},.12)`)
    g.addColorStop(1, `rgba(${col},0)`)
    rect(g, x - r, y - r, r * 2, r * 2)
  }
  for (let i = 0; i < 14_000; i++)
    rect('rgba(0,0,0,.084)', rand() * 768, rand() * 768, rand() * 8, rand() * 2)
  for (let i = 0; i < 540; i++) {
    c.save()
    c.translate(rand() * 768, rand() * 768)
    c.rotate(rand() * 0.6 - 0.32)
    rect('rgba(187,214,223,.24)', 0, 0, 4 + rand() * 55, 0.847)
    c.restore()
  }
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const x = i * 192
      const y = j * 192
      rect('#232c31', x, y, 192, 2)
      rect('#232c31', x, y, 2, 192)
      rect('#92a1a4', x + 2, y + 2, 189, 1.49)
      rect('#889598', x + 2, y + 2, 1.41, 189)
      for (const a of [8, 184]) {
        for (const b of [8, 184]) {
          rect('#242e35', x + a, y + b, 3.6, 3.6)
          rect('#a6b3b6', x + a, y + b + 3, 3.6, 1.1)
        }
      }
    }
  }
  const map = texture()
  map.wrapS = map.wrapT = RepeatWrapping
  return createDatacenterFloorMaterial(map)
}

export type VolumeSlice = readonly [number, number, number, number, number, number, number, number]

export function atmosphere(
  slices: VolumeSlice[],
  time: UniformNode<'float'>,
  rand: () => number,
): Group {
  const grp = new Group()
  const p: number[] = []
  const norms: number[] = []
  const col: number[] = []
  const uvCoords: number[] = []
  const indices: number[] = []
  const grains: number[] = []
  const tints: number[] = []

  for (const [x, y, z, dx, dy, dz, tone, power] of slices) {
    const c = new Color(tone).multiplyScalar(power)
    const start = p.length / 3
    const nSeg = 24
    for (let i = 0; i <= nSeg; i++) {
      const a = (i / nSeg) * Math.PI * 2
      for (const t of [0, 1]) {
        const r = 1.16 + t * 0.719
        p.push(x + dx * t + Math.cos(a) * r, y + dy * t, z + dz * t + Math.sin(a) * r * 1.39)
        norms.push(
          Math.cos(a),
          -(Math.cos(a) * dx + (Math.sin(a) * dz) / 1.39 + 0.719) / dy,
          Math.sin(a) / 1.39,
        )
        col.push(c.r, c.g, c.b)
        uvCoords.push(i / nSeg, t)
      }
      const n = start + i * 2
      if (i < nSeg) indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
    }
    for (let i = 0; i < 473; i++) {
      const t = rand()
      const a = rand() * Math.PI * 2
      const r = Math.sqrt(rand()) * (1.17 + 0.82 * t)
      grains.push(x + dx * t + r * Math.cos(a), y + dy * t, z + dz * t + r * Math.sin(a) * 1.41)
      const k = (1 - t) * rand() * 1.56
      tints.push(c.r * k, c.g * k, c.b * k)
    }
  }

  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(p, 3))
  g.setAttribute('color', new Float32BufferAttribute(col, 3))
  g.setAttribute('normal', new Float32BufferAttribute(norms, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uvCoords, 2))
  g.setIndex(indices)

  grp.add(new Mesh(g, createLightConeMaterial()))
  grp.add(createDatacenterDustMesh(grains, tints, time))
  return grp
}
