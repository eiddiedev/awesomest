import {
  cameraPosition,
  dot,
  Fn,
  float,
  mix,
  normalize,
  positionWorld,
  pow,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import {
  CanvasTexture,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  PlaneGeometry,
  RepeatWrapping,
  type Scene,
  SRGBColorSpace,
  Vector3,
} from 'three/webgpu'
import { type City, randomStream } from './geometry'

export const ground = 2
export function coast(x: number) {
  const hill = (center: number, radius: number) => Math.exp(-(((x - center) / radius) ** 2))
  return (
    120 +
    62 * Math.sin(x / 161) +
    19 * Math.cos(x / 84) +
    330 * hill(-995, 260) -
    118 * hill(-405, 190) +
    125 * hill(96, 215) +
    365 * hill(729, 268) -
    227 * hill(1260, 180) +
    460 * hill(1860, 420)
  )
}

// Periodic wave noise so each octave can drift independently without seams.
function waveTexture() {
  const n = 256
  const bytes = new Uint8Array(n * n * 4)
  const rand = randomStream(10)
  for (const freq of [8, 16, 32, 64, 128]) {
    const grid = Float32Array.from({ length: freq * freq }, rand)
    const at = (x: number, y: number) => grid[(y % freq) * freq + (x % freq)]!
    const lerp = (a: number, b: number, t: number) => a + (b - a) * t * t * (3 - 2 * t)
    for (let i = 0; i < n * n; i++) {
      const u = ((i % n) * freq) / n,
        v = (Math.floor(i / n) * freq) / n
      const x = Math.floor(u),
        y = Math.floor(v)
      const h = lerp(
        lerp(at(x, y), at(x + 1, y), u - x),
        lerp(at(x, y + 1), at(x + 1, y + 1), u - x),
        v - y,
      )
      bytes[i * 4]! += Math.floor(h * 51)
    }
  }
  const map = new DataTexture(bytes, n, n)
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}

export function sea(scene: Scene) {
  const noise = waveTexture()
  const tick = uniform(0)
  const mat = new MeshLambertNodeMaterial()
  mat.colorNode = Fn(() => {
    const p = positionWorld.xz
    const view = normalize(cameraPosition.sub(positionWorld))
    const a = texture(noise, p.mul(vec2(0.009, 0.035)).add(tick.mul(vec2(0.003, 0.012)))).r
    const b = texture(noise, p.mul(vec2(0.025, 0.081)).sub(tick.mul(vec2(0.004, 0.015)))).r
    const swell = texture(noise, p.mul(0.0006)).r
    const wave = a.add(b).sub(1)
    const normal = normalize(vec3(a.sub(0.5).mul(1.1), 1, wave.mul(1.25)))
    const half = normalize(view.add(normalize(vec3(-0.82, 0.79, -0.82))))
    const light = dot(normal, half).max(0)
    const base = mix(vec3(0.009, 0.119, 0.16), vec3(0.046, 0.284, 0.31), swell.mul(2).sub(0.55))
    const sky = pow(float(1).sub(view.y), 2)
    const sun = pow(light, 65).mul(0.38).add(pow(light, 1100).mul(3.5))
    return base
      .mul(wave.mul(1.12).add(0.96))
      .add(vec3(0.27, 0.37, 0.42).mul(sky))
      .add(vec3(1, 0.79, 0.48).mul(sun))
      .mul(0.89)
  })()
  const ocean = new Mesh(new PlaneGeometry(18000, 18000), mat)
  ocean.receiveShadow = true
  ocean.rotation.x = -Math.PI / 2
  scene.add(ocean)
  return { tick, noise }
}

export function landscape(scene: Scene, city: City) {
  const rand = city.rand
  const plane = new PlaneGeometry(5200, 3500, 520, 1)
  const pos = plane.getAttribute('position')
  for (let i = 0; i < pos.count; i++) pos.setY(i, i > 520 ? -coast(pos.getX(i)) : 2900)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#799552'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 40000; i++) {
    ctx.fillStyle = rand() < 0.5 ? '#364c2e1a' : '#d2c1751c'
    ctx.fillRect(rand() * 512, rand() * 512, rand() * 7, rand() * 6)
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.wrapS = map.wrapT = RepeatWrapping
  map.repeat.set(16, 12)
  const land = new Mesh(plane, new MeshLambertNodeMaterial({ map }))
  land.position.y = ground
  land.rotation.x = -Math.PI / 2
  land.receiveShadow = true
  scene.add(land)
  for (let x = -2600; x < 2600; x += 10) {
    const z = coast(x),
      next = coast(x + 10)
    city.structure.quad(
      new Vector3(x, -1, z),
      new Vector3(x + 10, -1, next),
      new Vector3(x + 10, ground, next),
      new Vector3(x, ground, z),
      0x63695f,
    )
  }
  // Layered headlands beyond the street grid.
  const hills = new PlaneGeometry(11000, 5400, 180, 100)
  const v = hills.getAttribute('position')
  const colors = []
  const haze = new Color(0xffedd4)
  const ridge = new Color(0x8f9990)
  const mist = new Color()
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getY(i)
    const h =
      (Math.sin(x * 0.003 + z * 0.002) * 93 +
        Math.cos(z * 0.006 - x * 0.002) * 57 +
        Math.sin(x * 0.008 + z * 0.004) * 24 +
        rand() * 20 +
        163) *
      Math.min(1, (z + 2700) / 760)
    v.setZ(i, h * 0.45 - 4)
    const light = 0.65 + rand() * 0.4
    const weight = Math.min(1, Math.max(0, (h + 32) / 280))
    colors.push(
      ...mist
        .copy(haze)
        .lerp(ridge, weight * 0.35 * light)
        .toArray(),
    )
  }
  hills.setAttribute('color', new Float32BufferAttribute(colors, 3))
  hills.computeVertexNormals()
  const hillsMesh = new Mesh(
    hills,
    new MeshBasicNodeMaterial({ vertexColors: true, side: DoubleSide, fog: false }),
  )
  hillsMesh.rotation.x = -Math.PI / 2
  hillsMesh.position.z = -4130
  scene.add(hillsMesh)
}
