import {
  BoxGeometry,
  CatmullRomCurve3,
  Color,
  InstancedMesh,
  MeshLambertNodeMaterial,
  Object3D,
  type Scene,
  Vector3,
} from 'three/webgpu'
import type { City, Point } from './geometry'
import { coast } from './landscape'

type Path = Vector3[]
function ribbon(
  city: City,
  path: Path,
  left: number,
  right: number,
  color: number,
  dy = 0,
  depth = 0,
  dashes = false,
) {
  const surface = depth ? city.structure : city.paving
  const dir = new Vector3()
  let a = new Vector3(),
    b = new Vector3()
  for (const [i, p] of path.entries()) {
    dir.subVectors(path[i + 1] ?? p, path[i - 1] ?? p)
    dir.y = 0
    dir.normalize()
    const offset = (dist: number) => new Vector3(p.x - dir.z * dist, p.y + dy, p.z + dir.x * dist)
    const c = offset(right),
      d = offset(left)
    if (i && (!dashes || i % 2)) {
      surface.quad(a, b, c, d, color)
      if (depth) {
        const low = (v: Vector3) => new Vector3(v.x, v.y - depth, v.z)
        surface.quad(a, d, low(d), low(a), color)
        surface.quad(c, b, low(b), low(c), color)
        surface.quad(low(d), low(c), low(b), low(a), color)
      }
    }
    a = d
    b = c
  }
}

function freeway(city: City, path: Path, bridge = false) {
  ribbon(city, path, -13, 13, 0xaaa9a0, 0, 2.7)
  ribbon(city, path, -12.4, 12.4, 0x485057, 0.08)
  ribbon(city, path, -0.56, 0.56, 0xe3dabd, 0.6, 0.6)
  for (const s of [-1, 1]) {
    ribbon(city, path, 12.1 * s, 13 * s, 0xe8e1d2, 1.25, 1.3)
    ribbon(city, path, 11 * s, 11.32 * s, 0xf9f6e4, 0.12)
    ribbon(city, path, 5.68 * s, 6 * s, 0xffffff, 0.13, 0, true)
  }
  if (bridge) return
  for (let i = 4; i < path.length; i += 8) {
    const p = path[i]!
    if (p.y <= 6) continue
    // Two supports straddle the street under each approach ramp.
    if (p.z < 75) {
      for (const sign of [-1, 1])
        city.box(p.x + sign * 11, (p.y - 2) / 2, p.z, 2, p.y - 2, 3, 0xc4bfb4)
    } else if (Math.abs((p.x % 108) - 54) > 11)
      city.box(p.x, (p.y - 2) / 2, p.z, 4.4, p.y - 2, 4.4, 0xc4bfb4)
  }
}

function suspension(city: City) {
  const red = 0xd34623
  const x = -486
  const point = (offset: number, y: number, z: number) => new Vector3(x + offset, y, z)
  for (const z of [176, 568]) {
    city.box(x, 4, z, 55, 10, 24, 0x858782)
    city.box(x, 10, z, 48, 3, 19, 0xd8d0be)
    for (const s of [-1, 1]) {
      city.box(x + 17 * s, 89, z, 7.5, 159, 10, red)
      city.box(x + 17 * s, 169, z, 5, 6, 8, red)
      for (const edge of [-1, 1]) city.box(x + 17 * s + edge * 3.4, 89, z, 1.3, 160, 11, 0xef5527)
      if (z !== 176) continue
      for (let t = 0; t < 3; t++) {
        const start = [-20, 176, 568][t]!,
          end = [176, 568, 764][t]!
        const cable = (p: number) => {
          const f = t === 0 ? p : t === 1 ? 2 * p - 1 : 1 - p
          return point(s * 16, 41 + 126 * f * f, start + (end - start) * p)
        }
        const n = t === 1 ? 40 : 20
        for (let j = 0; j < n; j++) {
          const a = cable(j / n),
            b = cable((j + 1) / n)
          city.beam(a, b, 1.8, red)
          city.beam(a, point(s * 14, 30, a.z), 0.64, red)
        }
      }
    }
    for (const y of [26, 62, 101, 135, 159]) city.box(x, y, z, 32, 6, 8, red)
  }
  for (const s of [-1, 1]) {
    city.box(x + s * 13.6, 27, 372, 1.2, 6, 784, red)
    for (const z of [-20, 764]) city.box(x + s * 15, 21, z, 8, 42, 20, 0xb3a598)
  }
  for (let z = 780; z < 5400; z += 56) city.box(x, 14, z, 8, 28, 7, 0xb7b8b5)
}

function traffic(scene: Scene, city: City, paths: Path[]) {
  const cars = paths.flatMap((path) =>
    Array.from({ length: Math.floor(path.length / 6) }, () => {
      const lane = (city.rand() < 0.5 ? 1 : -1) * (city.rand() < 0.5 ? 3.2 : 8.5)
      return {
        path,
        lane,
        phase: city.rand() * (path.length - 1),
        speed: Math.sign(lane) * (2 + city.rand() * 0.55),
        bus: city.rand() < 0.13,
      }
    }),
  )
  const instances = new InstancedMesh(new BoxGeometry(), new MeshLambertNodeMaterial(), cars.length)
  instances.frustumCulled = false
  const o = new Object3D()
  for (let i = 0; i < cars.length; i++)
    instances.setColorAt(
      i,
      new Color(city.pick([0xecefe9, 0xfab02a, 0xc5412a, 0x264257, 0xffffff, 0x8b959d])),
    )
  scene.add(instances)
  return (time: number) => {
    for (const [i, { path, lane, phase, speed, bus }] of cars.entries()) {
      const n = path.length - 1
      const f = (((phase + time * speed) % n) + n) % n
      const a = path[Math.floor(f)]!,
        b = path[Math.floor(f) + 1]!
      const angle = Math.atan2(b.x - a.x, b.z - a.z)
      o.position.lerpVectors(a, b, f % 1)
      o.position.x -= Math.cos(angle) * lane
      o.position.z += Math.sin(angle) * lane
      o.position.y += bus ? 1.65 : 1
      o.rotation.y = angle
      o.scale.set(2.25, bus ? 3 : 1.7, bus ? 10 : 4.8)
      o.updateMatrix()
      instances.setMatrixAt(i, o.matrix)
    }
    instances.instanceMatrix.needsUpdate = true
  }
}

export function streets(scene: Scene, city: City) {
  const highway: Path[] = []
  function street(x: number, z: number, len: number, horizontal: boolean) {
    const angle = horizontal ? 0 : Math.PI / 2
    city.box(x, 2.03, z, len, 0.1, 17, 0x505455, angle, false)
    city.box(x, 2.12, z, len, 0.045, 0.36, 0xe6c788, angle, false)
    if (Math.abs(x) > 1250 || z < -950) return
    for (let i = -len / 2 + 12; i < len / 2 - 5; i += 10) {
      const px = horizontal ? x + i : x,
        pz = horizontal ? z : z + i
      for (const s of [-4, 4]) {
        city.box(
          horizontal ? px : px + s,
          2.15,
          horizontal ? pz + s : pz,
          4,
          0.07,
          0.28,
          0xf6eee1,
          angle,
          false,
        )
        if (city.rand() < 0.12)
          city.box(
            horizontal ? px : px + s * 1.45,
            3,
            horizontal ? pz + s * 1.45 : pz,
            4.6,
            1.8,
            2,
            city.pick([0x253748, 0xfafafa, 0xd0804d, 0x9aafb9]),
            angle,
            false,
          )
      }
    }
  }
  for (let i = -19; i <= 19; i++) {
    const x = i * 108 - 54
    const end = coast(x) - 32
    street(x, (end - 1458) / 2, end + 1458, false)
    for (let z = -1458; z < end; z += 108) {
      if (z > Math.min(coast(x + 54), coast(x + 108)) - 34) continue
      if (x >= 486 && x < 1080 && z > 54) continue
      street(x + 54, z, 108, true)
    }
  }
  const shore = Array.from({ length: 801 }, (_, i) => {
    const x = i * 6 - 2400
    return new Vector3(x, 2.38, coast(x) - 5)
  })
  ribbon(city, shore, -5, 4, 0xe1d6bc, 0.1, 0.55)
  ribbon(city, shore, 3, 4.2, 0xfff6de, 0.68, 0.8)
  const boulevard = shore.map((p) => new Vector3(p.x, 2.32, p.z - 28))
  ribbon(city, boulevard, -11, 11, 0xb7b29f)
  ribbon(city, boulevard, -9, 9, 0x51585a, 0.06)
  ribbon(city, boulevard, -0.42, 0.42, 0xffdb8c, 0.12)
  for (const s of [-1, 1]) ribbon(city, boulevard, s * 4.45, s * 4.8, 0xfff6e4, 0.15, 0, true)
  const bridge = Array.from({ length: 1118 }, (_, i) => {
    const z = i * 5 - 185
    return new Vector3(-486, 2.4 + 27.6 * Math.min(1, i / 33), z)
  })
  freeway(city, bridge, true)
  suspension(city)
  highway.push(bridge)
  function express(points: Point[], height: number) {
    const curve = new CatmullRomCurve3(
      points.map(
        ([x, z], i) => new Vector3(x, i === 0 || i === points.length - 1 ? 2.12 : height, z),
      ),
    )
    const path = curve.getSpacedPoints(Math.ceil(curve.getLength() / 5))
    freeway(city, path)
    highway.push(path)
  }
  express(
    [
      [486, -360],
      [486, -40],
      [489, 80],
      [530, 162],
      [665, 227],
      [796, 230],
      [860, 195],
      [913, 110],
      [918, -40],
      [918, -290],
    ],
    18,
  )
  express(
    [
      [594, -260],
      [594, 40],
      [592, 165],
      [560, 233],
      [598, 304],
      [716, 327],
      [783, 287],
      [764, 204],
      [679, 140],
      [689, 86],
      [702, 12],
      [702, -260],
    ],
    29,
  )
  express(
    [
      [810, -168],
      [810, 53],
      [818, 124],
      [900, 180],
      [992, 152],
      [1026, 60],
      [1026, -115],
    ],
    10,
  )
  for (const p of shore) {
    if (Math.abs(p.x + 486) < 22) continue
    if (city.rand() < 0.53) city.tree(p.x, p.z - 10, 0.85)
    const edge = Math.min(coast(p.x - 48), coast(p.x + 48), p.z + 5)
    const last = Math.floor((edge - 81) / 108) * 108 + 51
    const limit = p.x > 486 && p.x < 1080 ? 64 : last
    for (let z = limit; z < p.z - 45; z += 7) {
      const x = p.x + city.rand() * 5
      if (Math.abs(Math.abs(x % 108) - 54) < 13 || Math.abs(Math.abs(z % 108) - 54) < 11) continue
      if (
        x > 470 &&
        x < 1060 &&
        z < 335 &&
        highway.some((path) =>
          path.some((p) => p.y < 20 && Math.abs(p.x - x) < 17 && Math.abs(p.z - z) < 17),
        )
      )
        continue
      if (city.rand() < 0.56) city.tree(x, z, 0.65 + city.rand() * 0.74)
    }
  }
  return traffic(scene, city, highway)
}
