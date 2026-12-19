// A depth-averaged, staggered shallow-water grid. Units are scene units and seconds.
// State RG = velocities at the east/south cell faces, B = surface displacement,
// A = advected foam. No external resources or CPU readbacks per frame.

import {
  abs,
  clamp,
  dot,
  exp,
  length,
  max,
  min,
  mix,
  select,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  vec4,
} from 'three/tsl'
import { T } from './core.js'
import { area, land, line, north, shore } from './map.js'

const WIDTH = 800,
  HEIGHT = 1216,
  DX = 2,
  DT = 1 / 24,
  G = 22
const x0 = -256,
  z0 = -256
const worldSize = vec2(WIDTH * DX, HEIGHT * DX)
const pixelX = vec2(1 / WIDTH, 0),
  pixelZ = vec2(0, 1 / HEIGHT)
const coords = (p) => p.sub(vec2(x0, z0)).div(worldSize)
export const pilings = [],
  hulls = []

function boundaries() {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  ctx.setTransform(1 / DX, 0, 0, 1 / DX, -x0 / DX, -z0 / DX)
  ctx.fillStyle = 'white'
  ctx.fillRect(x0, z0, WIDTH * DX, HEIGHT * DX)
  // Bathymetry tapers toward the seawall. Only submerged supports block the current.
  for (let r = 120; r >= 2; r -= 2) {
    const v = Math.round(255 - 184 * Math.exp(-r / 46))
    for (const path of [shore, north]) line(path, 2 * r, `rgb(${v},${v},${v})`, [], ctx)
  }
  area(land, 'black', ctx)
  for (const path of [shore, north]) line(path, 4, 'black', [], ctx)
  for (const hull of hulls) area(hull, 'black', ctx)
  for (const [x, z] of pilings) {
    ctx.beginPath()
    ctx.arc(x, z, 1.48, 0, Math.PI * 2)
    ctx.fillStyle = 'black'
    ctx.fill()
  }
  const data = ctx.getImageData(0, 0, WIDTH, HEIGHT).data
  for (let i = 0; i < data.length; i += 4) {
    const depth = data[i] > 50 ? data[i] : 0
    data[i] = depth
    data[i + 1] = depth ? 255 : 0
  }
  const t = new T.DataTexture(data, WIDTH, HEIGHT)
  t.needsUpdate = true
  return texture(t)
}

function kernel(node) {
  const m = new T.NodeMaterial()
  m.depthWrite = false
  m.depthTest = false
  m.fragmentNode = node
  return new T.QuadMesh(m)
}
function grid() {
  return new T.RenderTarget(WIDTH, HEIGHT, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  })
}

export function tidalFlow() {
  const bed = boundaries(),
    state = grid(),
    scratch = grid()
  const blend = uniform(0),
    now = uniform(0),
    boats = Array.from({ length: 3 }, () => uniform(new T.Vector4()))
  // Hull forces vanish within a few boat lengths. Use the closest vessel at
  // each grid point so more sails do not require more simulation passes.
  function nearestBoat(point) {
    return boats.reduce((best, other) => {
      const delta = point.sub(best.xy),
        d = point.sub(other.xy)
      return select(dot(d, d).lessThan(dot(delta, delta)), other, best)
    })
  }
  const splash = uniform(new T.Vector3(-3000, -3000, 0))
  const st = uv(),
    p = st.mul(worldSize).add(vec2(x0, z0))
  const here = bed.sample(st),
    east = bed.sample(st.add(pixelX)),
    south = bed.sample(st.add(pixelZ))
  const wet = here.g,
    open = vec2(east.g, south.g).mul(wet)
  const depth = here.r.mul(14)
  const oceanSide = smoothstep(690, 910, p.y)
  const offshore = abs(p.y.sub(850))
  const sponge = smoothstep(0.42, 0.5, max(abs(st.x.sub(0.5)), abs(st.y.sub(0.5))))
  // A slowly varying tidal head and two oblique incoming swell trains.
  const tide = vec2(1.86, oceanSide.mul(2.0).sub(0.95)).mul(sin(now.mul(0.061)).mul(0.17).add(1))
  const swell = sin(offshore.mul(0.106).add(now.mul(1.78)).add(p.x.mul(0.047)))
    .mul(0.23)
    .add(sin(offshore.mul(0.169).add(now.mul(2.94)).sub(p.x.mul(0.026))).mul(0.103))
  const towardsSea = vec2(0.34, oceanSide.mul(2).sub(1))
  const incoming = tide.sub(towardsSea.mul(swell.mul(1.27)))
  const start = kernel(vec4(incoming.mul(open), swell.mul(wet), 0))
  const old = texture(state.texture)
  const c = old.sample(st),
    e = old.sample(st.add(pixelX)),
    s = old.sample(st.add(pixelZ))
  const w = old.sample(st.sub(pixelX)),
    n = old.sample(st.sub(pixelZ))
  const velocity = c.xy.add(vec2(w.x, n.y)).mul(0.5)
  const back = st.sub(velocity.mul(DT).div(worldSize))
  const advected = old.sample(back)
  // Transport momentum semi-Lagrangianly, then apply free-surface pressure.
  const gradient = vec2(e.b, s.b)
    .sub(c.b)
    .mul((G * DT) / DX)
  const wind = incoming.sub(advected.xy).mul(0.004)
  const drag = depth.add(1).reciprocal().mul(length(velocity)).mul(0.003)
  const boat = nearestBoat(p)
  const rel = p.sub(boat.xy),
    forward = boat.zw
  const along = dot(rel, forward),
    across = dot(rel, vec2(forward.y.negate(), forward.x))
  const gaussian = (x, z, a, b) => exp(x.div(a).pow2().add(z.div(b).pow2()).negate())
  const bow = gaussian(along.sub(9), across, 6, 4)
  const stern = gaussian(along.add(11), across, 7, 3)
  const thrust = forward
    .mul(bow.mul(0.35).sub(stern.mul(0.18)))
    .add(rel.sub(forward.mul(along)).mul(bow.mul(0.15)))
  const proposed = advected.xy.mul(drag.oneMinus()).sub(gradient).add(wind).add(thrust)
  const speed = mix(proposed, incoming, sponge.mul(0.33)).clamp(-6, 6).mul(open)
  const eddy = abs(s.x.sub(n.x).sub(e.y.sub(w.y))).mul(0.25)
  const nearWall = vec2(
    east.g.sub(bed.sample(st.sub(pixelX)).g),
    south.g.sub(bed.sample(st.sub(pixelZ)).g),
  )
  const impact = abs(dot(velocity, nearWall)).add(abs(c.b).mul(length(nearWall)).mul(0.6))
  const streaks = smoothstep(0.23, 1.36, eddy).mul(0.055).add(impact.mul(0.038))
  const foam = advected.a
    .mul(0.981)
    .add(streaks)
    .add(stern.mul(0.021))
    .add(bow.mul(0.022))
    .clamp(0, 1)
  const momentum = kernel(vec4(speed, c.b, foam.mul(wet)))
  // Volume fluxes are shared at each face, with zero flux across land and hulls.
  const next = texture(scratch.texture)
  const q = next.sample(st),
    left = next.sample(st.sub(pixelX)),
    top = next.sample(st.sub(pixelZ))
  const rightDepth = min(depth, east.r.mul(14)),
    bottomDepth = min(depth, south.r.mul(14))
  const leftDepth = min(depth, bed.sample(st.sub(pixelX)).r.mul(14))
  const topDepth = min(depth, bed.sample(st.sub(pixelZ)).r.mul(14))
  const divergence = q.x
    .mul(rightDepth)
    .add(q.y.mul(bottomDepth))
    .sub(left.x.mul(leftDepth))
    .sub(top.y.mul(topDepth))
  const r = p.sub(splash.xy)
  const impulse = gaussian(r.x, r.y, 4, 4)
    .sub(gaussian(r.x, r.y, 8, 8).mul(0.25))
    .mul(splash.z)
  const height = q.b
    .sub(divergence.mul(DT / DX))
    .mul(0.996)
    .add(impulse)
  const eta = mix(height, swell, sponge.mul(0.31)).clamp(-1.48, 1.48).mul(wet)
  const continuity = kernel(vec4(q.xy, eta, q.a.add(impulse.max(0).mul(wet)).min(1)))
  let initialized = false,
    debt = 0
  function step(renderer, dt, position) {
    debt += Math.min(0.15, dt)
    const target = renderer.getRenderTarget()
    if (!initialized) {
      boats.forEach((b, i) => {
        b.value.copy(position[i])
      })
      renderer.setRenderTarget(state)
      start.render(renderer)
      initialized = true
      debt += DT * 5
    }
    while (debt >= DT) {
      boats.forEach((b, i) => {
        b.value.lerp(position[i], 1 / Math.floor(debt / DT))
      })
      now.value += DT
      renderer.setRenderTarget(scratch)
      momentum.render(renderer)
      renderer.setRenderTarget(state)
      continuity.render(renderer)
      splash.value.z = 0
      debt -= DT
    }
    blend.value = debt / DT
    renderer.setRenderTarget(target)
  }
  function sample(world) {
    const tc = coords(world)
    const fade = smoothstep(0.42, 0.5, max(abs(tc.x.sub(0.5)), abs(tc.y.sub(0.5)))).oneMinus()
    const data = old.sample(tc)
    // The momentum pass retains the previous height. Interpolate between
    // successive time levels, even when display and simulation rates differ.
    const surface = (q) => mix(next.sample(q).b, old.sample(q).b, blend)
    const dx = surface(tc.add(pixelX)).sub(surface(tc.sub(pixelX)))
    const dz = surface(tc.add(pixelZ)).sub(surface(tc.sub(pixelZ)))
    return {
      velocity: data.xy.mul(fade),
      foam: data.a.mul(fade),
      height: surface(tc).mul(fade),
      gradient: vec2(dx, dz).mul(fade.div(2 * DX)),
    }
  }
  return { step, sample, nearestBoat, disturb: (x, z) => splash.value.set(x, z, 1.85) }
}
