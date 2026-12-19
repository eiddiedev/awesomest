import { color, mix, positionWorldDirection } from 'three/tsl'
import {
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  Fog,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  type Scene,
} from 'three/webgpu'
import { radius } from '../game/world'

export function addLandscape(scene: Scene) {
  const horizon = 0xffefd2
  scene.fog = new Fog(horizon, 24, 84)
  scene.backgroundNode = mix(
    color(horizon),
    color(0x51c2ec),
    positionWorldDirection.y.smoothstep(0, 0.21),
  )
  const sand = new Mesh(new PlaneGeometry(200, 200), new MeshStandardMaterial({ color: 0xf5b66e }))
  sand.rotation.x = -Math.PI / 2
  sand.receiveShadow = true
  scene.add(sand)
  const rim = new Mesh(
    new RingGeometry(radius - 0.07, radius + 0.07, 128),
    new MeshStandardMaterial({ color: 0xffedb3 }),
  )
  rim.rotation.x = -Math.PI / 2
  rim.position.y = 0.01
  scene.add(rim)

  // Seeded decoration keeps everyone's view and screenshots reproducible.
  let seed = 57
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const helper = new Object3D()
  const stone = new MeshStandardMaterial({ flatShading: true })
  const mesas = new InstancedMesh(new CylinderGeometry(0.81, 1, 1, 8), stone, 64 * 4)
  const strata = [0xb85235, 0xe37c46, 0xc25a37, 0xffac5b]
  for (let i = 0; i < 64; i++) {
    const angle = i * 2.4
    const distance = 34 + random() * 35
    const x = Math.cos(angle) * distance
    const z = Math.sin(angle) * distance
    const width = 3 + random() * 6
    const height = 2 + random() ** 2 * 11
    let y = 0
    for (const [j, fraction] of [0.39, 0.17, 0.37, 0.07].entries()) {
      const r = width * (1 - j * 0.13)
      const h = height * fraction
      helper.scale.set(r, h, r * 0.81)
      helper.position.set(x, y + h / 2, z)
      helper.rotation.y = angle
      helper.updateMatrix()
      mesas.setMatrixAt(i * 4 + j, helper.matrix)
      mesas.setColorAt(i * 4 + j, new Color(strata[j]))
      y += h
    }
  }
  scene.add(mesas)
  const rocks = new InstancedMesh(new DodecahedronGeometry(), stone, 1000)
  for (let i = 0; i < rocks.count; i++) {
    const a = random() * Math.PI * 2
    const d = i < 180 ? radius + 4 + random() * 8 : Math.sqrt(random()) * 23
    const size = d > radius + 3 ? 0.35 + random() * 1.8 : 0.05 + random() ** 3 * 0.28
    helper.position.set(Math.cos(a) * d, 0, Math.sin(a) * d)
    helper.scale.set(size * 1.45, size * (d > radius ? 0.95 : 0.34), size)
    helper.rotation.y = a * 8
    helper.updateMatrix()
    rocks.setMatrixAt(i, helper.matrix)
    rocks.setColorAt(i, new Color(d > radius ? 0xc56038 : random() > 0.4 ? 0xe69a58 : 0xffcf88))
  }
  rocks.castShadow = true
  rocks.receiveShadow = true
  scene.add(rocks)
}
