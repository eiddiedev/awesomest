import { diffuseColor, normalViewGeometry, normalWorldGeometry, smoothstep, vec3 } from 'three/tsl'
import * as T from 'three/webgpu'

// Separate seed so tweaking the branch structure leaves the city layout intact.
let state = 6017
function random(a = 0, b = 1) {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return a + ((b - a) * state) / 4294967296
}
const { cos, sin, PI } = Math
function leafTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const ctx = c.getContext('2d')
  ctx.translate(128, 128)
  for (let i = 0; i < 240; i++) {
    const a = random(0, 2 * PI),
      r = 104 * Math.sqrt(random())
    const x = r * cos(a),
      y = r * sin(a)
    ctx.fillStyle = 'hsl(52 9% ' + random(53, 100) + '%)'
    ctx.beginPath()
    ctx.ellipse(x, y, random(6, 12), random(11, 21), a + random(-1.3, 1.3), 0, 2 * PI)
    ctx.fill()
  }
  const map = new T.CanvasTexture(c)
  map.anisotropy = 2
  return map
}
export const leaf = new T.MeshLambertNodeMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  map: leafTexture(),
  alphaTest: 0.32,
})
// Normals describe the canopy volume. Leaves are translucent on the underside.
leaf.normalNode = normalViewGeometry
leaf.emissiveNode = diffuseColor.rgb
  .mul(vec3(0.216, 0.194, 0.125))
  .mul(smoothstep(-0.7, 1, normalWorldGeometry.y))
function crown(species) {
  const pos = [],
    colors = [],
    normals = [],
    uvs = [],
    indices = []
  const vector = (x, y, z) => new T.Vector3(x, y, z)
  const slender = species === 2,
    spread = slender ? 0.74 : species === 3 ? 1.17 : 1
  const height = slender ? 1.26 : species === 3 ? 0.83 : 1
  const count = species === 0 ? 29 : 24
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + random(-0.23, 0.23)
    const h = 1 - ((i + 0.5) * 1.76) / count
    const radius = Math.sqrt(1 - h * h) * random(0.51, 0.87)
    const tip = vector(cos(a) * radius * spread, h * height * 0.86, sin(a) * radius * spread)
    const vigor = random(0.64, 1.06)
    const light = random(0.75, 1.25)
    // Broader clusters cover the same canopy with fewer subpixel triangles.
    for (let j = 0; j < 8; j++) {
      const theta = j * 2.4 + random(-0.31, 0.31),
        v = random(-1, 1),
        r = Math.sqrt(1 - v * v)
      const dir = vector(r * cos(theta), v, r * sin(theta))
      const center = tip
        .clone()
        .multiplyScalar(j < 2 ? 0.6 : 1)
        .addScaledVector(dir, random(0.1, 0.335) * vigor)
      const n = dir
        .clone()
        .multiplyScalar(0.61)
        .add(center)
        .add(vector(0, 0.36, 0))
        .normalize()
      const tilt = random(-1, 1)
      const t = vector(cos(theta), tilt, sin(theta)).normalize()
      const b = vector(-sin(theta), random(-1.5, 1.5), cos(theta)).normalize()
      const size = random(0.18, 0.31) * vigor
      const ao = Math.max(
        0.16,
        Math.min(1.48, 0.52 + 0.56 * center.y + 0.53 * center.length() + 0.24 * dir.y),
      )
      const l = light * ao * random(0.8, 1.51)
      const base = pos.length / 3
      for (const [u, w] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        const p = center
          .clone()
          .addScaledVector(t, u * size)
          .addScaledVector(b, w * size)
        pos.push(...p.toArray())
        const N = n
          .clone()
          .addScaledVector(t, u * 0.65)
          .addScaledVector(b, w * 0.65)
          .normalize()
        normals.push(...N.toArray())
        const s = l * random(0.77, 1.34)
        colors.push(s * (1 + p.y * 0.085), s, s * 0.96)
        uvs.push((u + 1) / 2, (w + 1) / 2)
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
    }
  }
  const geo = new T.BufferGeometry()
  for (const [k, values, dim] of [
    ['position', pos, 3],
    ['normal', normals, 3],
    ['uv', uvs, 2],
    ['color', colors, 3],
  ])
    geo.setAttribute(k, new T.Float32BufferAttribute(values, dim))
  geo.setIndex(indices)
  return geo
}
export const crowns = Array.from({ length: 4 }, (_, i) => crown(i))
