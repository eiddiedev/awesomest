import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  bar,
  box,
  dist,
  offset,
  pick,
  pole,
  rnd,
  samples,
  scene,
  shiftPath,
  strip,
  T,
  V,
} from './core.js'
import { along } from './green.js'
import { clear, crossings, line, path, shade, shore, streets, widths } from './map.js'
import { traffic } from './traffic.js'
export function pedestrian(p) {
  const h = rnd(3.2, 4.7)
  pole(p, 0, 0.57, h * 0.55, 0x424149)
  pole(
    p,
    h * 0.48,
    0.81,
    h * 0.43,
    pick([0xdbdbca, 0xac6a42, 0x2b4354, 0x7e3330, 0x668394, 0x3d4052]),
  )
  pole(p, h * 0.91, 0.53, h * 0.18, 0x825e43)
  shade(p, 2, 0.7)
}
function streetLife() {
  streets.forEach((points, i) => {
    for (const j of [-1, 1]) {
      along(points, 46, (p, a) => {
        const q = offset(p, 0, (widths[i] / 2 + 1.6) * j, a)
        if (!clear(q, 0.6, i) || crossings.some(({ p }) => dist(p, q) < 24)) return
        pole(q, 0, 0.32, 12, 0x353c40)
        pole(q, 0, 0.57, 2, 0x373c3c)
        bar(q, offset(q, 0, -j * 3.4, a), 12, 0.45, 0.35, 0x252a2d)
        box(offset(q, 0, -j * 3.4, a), 11.7, 1, 0.7, 2, 0x555555, a)
        if (rnd() < 0.75)
          for (let k = 0; k < rnd(1, 4); k++) {
            const person = offset(q, rnd(-8, 8), j * rnd(1, 6), a)
            if (clear(person, 1)) pedestrian(person)
          }
      })
    }
  })
  along(shore, 14, (p, a) => {
    pole(p, 0.8, 0.36, 3.2, 0x40494a)
    if (rnd() > 0.4) pedestrian(offset(p, 0, -6, a))
    if (rnd() < 0.16) box(offset(p, 0, -8, a), 0.4, 6, 1, 2, 0x916d53, a)
  })
  strip(shore, 3.7, 0.52, 0.42, 0x535654)
  strip(shore, 2.1, 0.34, 0.32, 0x636663)
}
function rail() {
  const control = path([
    [860, -221],
    [881, -94],
    [980, -4],
    [1015, 44],
    [1006, 87],
    [940, 125],
    [832, 177],
    [742, 226],
    [722, 264],
    [755, 301],
    [860, 350],
    [1060, 433],
    [1370, 558],
    [1710, 705],
  ])
  const route = samples(control, 300)
  const deck = 43
  // Ambient sky is partly obscured under the deck even in direct sunlight.
  for (let w = 88; w >= 24; w -= 8) line(route, w, '#30353009')
  line(route, 38, '#83914f35')
  strip(route, deck - 7, 16, 5, 0xa7a49d)
  strip(route, deck - 2, 24, 2, 0xdad6ca)
  strip(route, deck, 21, 0.45, 0x787779)
  for (const i of [-1, 1]) {
    strip(shiftPath(route, i * 11.5), deck, 1.3, 2.3, 0xe5e3d5)
    strip(shiftPath(route, i * 5.5), deck + 0.4, 7, 0.4, 0x484d51)
    for (const j of [-1, 1])
      strip(shiftPath(route, i * 5.5 + j * 2.35), deck + 0.76, 0.7, 0.6, 0xb6ad99)
  }
  along(route, 69, (p, a) => {
    // Bridge the traffic lanes on a transverse beam when the track follows a road.
    const supports = []
    if (clear(p, 6)) supports.push(0)
    else {
      for (const side of [-1, 1]) {
        for (let d = 8; d <= 35; d += 3) {
          if (!clear(offset(p, 0, side * d, a), 6)) continue
          supports.push(side * d)
          break
        }
      }
    }
    if (!supports.length) return
    const left = Math.min(-8, ...supports) - 2,
      right = Math.max(8, ...supports) + 2
    box(offset(p, 0, (left + right) / 2, a), deck - 11, 8, 4, right - left, 0xbab3a6, a)
    for (const d of supports) {
      const q = offset(p, 0, d, a)
      pole(q, -1, 3.7, deck - 9, 0xc8c1b3)
      pole(q, 0, 5.8, 2.4, 0x8e8a7a)
      for (let y = 6; y < deck - 10; y += 7) pole(q, y, 3.76, 0.29, 0x9d988e)
      shade(q, 11, 0.58)
    }
  })
  const curve = new T.CatmullRomCurve3(control.map((p) => V(p)))
  curve.arcLengthDivisions = 900
  const length = curve.getLength()
  function carriage() {
    const parts = []
    function part(x, y, z, w, h, d, c) {
      const geometry = new T.BoxGeometry(w, h, d).translate(x, y, z)
      const color = new T.Color(c)
      const colors = new Float32Array(geometry.attributes.position.count * 3)
      for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
      geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
      parts.push(geometry)
    }
    part(0, 5, 0, 36, 8.5, 9, 0xf5f3e7)
    part(0, 5.7, 0, 33, 4.8, 9.25, 0x273b49)
    part(0, 2.2, 0, 36, 1.2, 9.3, 0x3f718c)
    part(0, 1, 0, 29, 1.8, 7, 0x2c3335)
    part(0, 9.5, 0, 22, 1, 6, 0xbcc4c4)
    for (const x of [-11, -5, 0, 5, 11]) part(x, 5.7, 0, 0.8, 5, 9.35, 0xb0b4b1)
    for (const i of [-1, 1]) part(i * 18, 5.9, 0, 0.3, 4.1, 7.2, 0x32424c)
    return mergeGeometries(parts)
  }
  const carsPerTrain = 4
  const train = new T.InstancedMesh(
    carriage(),
    new T.MeshLambertMaterial({ vertexColors: true }),
    2 * carsPerTrain,
  )
  train.instanceMatrix.setUsage(T.DynamicDrawUsage)
  train.receiveShadow = true
  train.frustumCulled = false
  scene.add(train)
  const matrix = new T.Matrix4()
  return (time) => {
    for (let i = 0; i < 2; i++) {
      const sign = i ? -1 : 1
      const base = ((i ? 0.38 : 0.578) + (sign * time * 24) / length + 1e3) % 1
      for (let j = 0; j < carsPerTrain; j++) {
        const t = (base + (sign * j * 37.5) / length + 1) % 1
        const p = curve.getPointAt(t),
          dir = curve.getTangentAt(t)
        matrix.makeRotationY(-Math.atan2(dir.z, dir.x))
        matrix.setPosition(p.x - 5.4 * dir.z * sign, deck + 1.32, p.z + 5.4 * dir.x * sign)
        train.setMatrixAt(i * carsPerTrain + j, matrix)
      }
    }
    train.instanceMatrix.needsUpdate = true
  }
}
export function transit() {
  streetLife()
  const train = rail()
  const drive = traffic()
  return (time) => {
    train(time)
    drive(time)
  }
}
