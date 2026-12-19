import {
  abs,
  cameraProjectionMatrix,
  cameraViewMatrix,
  clamp,
  color,
  dot,
  exp,
  float,
  fract,
  mix,
  modelPosition,
  normalize,
  positionLocal,
  positionWorld,
  pow,
  screenUV,
  sin,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import { mesh, rnd, scene, T } from './core.js'
import { hulls, pilings, tidalFlow } from './current.js'
import { area, canvas, line, north, ox, oz, ponds, shore, size } from './map.js'

// Periodic height field. RG store surface slopes, B stores the long waves.
function swell() {
  const n = 512,
    heights = new Float32Array(n * n),
    data = new Uint8ClampedArray(n * n * 4)
  for (let res = 4; res <= 256; res *= 2) {
    const noise = Float32Array.from({ length: res * res }, () => rnd(-1, 1))
    const at = (x, y) => noise[(x % res) + (y % res) * res],
      smooth = (t) => t * t * (3 - 2 * t)
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * res) / n,
          y = (j * res) / n,
          a = Math.floor(x),
          b = Math.floor(y),
          u = smooth(x - a),
          v = smooth(y - b)
        heights[j * n + i] +=
          ((at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) +
            (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v) *
          (4 / res) ** 0.8
      }
  }
  const value = (x, y) => heights[((y + n) % n) * n + ((x + n) % n)]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 4
      data[k] = 128 + (value(i + 1, j) - value(i - 1, j)) * 1040
      data[k + 1] = 128 + (value(i, j + 1) - value(i, j - 1)) * 1040
      data[k + 2] = 128 + value(i, j) * 95
      data[k + 3] = 255
    }
  const tex = new T.DataTexture(new Uint8Array(data.buffer), n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.needsUpdate = true
  return tex
}
export function ocean() {
  const current = tidalFlow(),
    clock = uniform(0)
  const mask = canvas(2048),
    k = mask.canvas.width / size
  mask.setTransform(k, 0, 0, k, -ox * k, -oz * k)
  mask.fillStyle = 'black'
  mask.fillRect(ox, oz, size, size)
  for (let r = 156; r > 0; r -= 3) {
    const f = Math.round(255 * Math.exp(-r / 78))
    for (const path of [shore, north])
      line(path, 2 * r, 'rgb(' + f + ',' + f + ',' + f + ')', [], mask)
  }
  // Soft contact and transmitted light beneath moored hulls and pier piles.
  const occlusion = canvas(2048)
  occlusion.setTransform(k, 0, 0, k, -ox * k, -oz * k)
  occlusion.fillStyle = 'black'
  occlusion.fillRect(ox, oz, size, size)
  for (const hull of hulls) {
    for (let j = 6; j > 0; j--) line([...hull, hull[0]], j * 2, '#ffffff30', [], occlusion)
    area(hull, 'white', occlusion)
  }
  for (const [x, z] of pilings) {
    const g = occlusion.createRadialGradient(x, z, 0, x, z, 4)
    g.addColorStop(0, 'white')
    g.addColorStop(1, '#ffffff00')
    occlusion.fillStyle = g
    occlusion.fillRect(x - 4, z - 4, 8, 8)
  }
  const contact = new T.CanvasTexture(occlusion.canvas)
  contact.flipY = false
  const depth = new T.CanvasTexture(mask.canvas)
  depth.flipY = false
  const waves = texture(swell()),
    uv = positionWorld.xz
  // Interference of long wind waves, crossing chop and short capillary ripples.
  const wind = waves.sample(uv.div(486).add(clock.mul(vec2(0.0019, 0.003))))
  const flow = current.sample(uv)
  // Cross-fade two flow maps half a cycle apart to prevent unbounded stretching.
  const phase = fract(clock.mul(0.28).add(wind.b.mul(0.22)))
  const other = fract(phase.add(0.5))
  const drift = flow.velocity.mul(3.57)
  const advected = uv.add(wind.rb.sub(0.5).mul(8))
  const mapFlow = (scale, speed) => {
    const a = waves.sample(advected.sub(drift.mul(phase)).div(scale).add(clock.mul(speed)))
    const b = waves.sample(advected.sub(drift.mul(other)).div(scale).add(clock.mul(speed)))
    return mix(a, b, abs(phase.mul(2).sub(1)))
  }
  const w1 = mapFlow(vec2(176, 90), vec2(0.002, 0.026))
  const w2 = mapFlow(vec2(73, 48), vec2(-0.011, 0.031))
  const w3 = waves.sample(advected.div(vec2(343, 177)).add(clock.mul(vec2(0.005, -0.004))))
  const w4 = waves.sample(
    vec2(uv.x.add(uv.y.mul(0.45)), uv.y.sub(uv.x.mul(0.2)))
      .add(wind.rg.mul(4))
      .div(vec2(51, 28))
      .add(clock.mul(vec2(0.009, 0.037))),
  )
  // The short dispersive bow waves lie below the resolution of the shallow-water grid.
  const boat = current.nearestBoat(uv)
  const rel = uv.sub(boat.xy),
    forward = boat.zw
  const along = dot(rel, forward)
  const across = dot(rel, vec2(forward.y.negate(), forward.x))
  const trail = along.negate().add(8)
  const wakeDistance = abs(across).sub(trail.mul(0.346)).add(w2.b.sub(0.5).mul(2.9))
  const envelope = smoothstep(0, 9, trail).mul(exp(trail.max(0).mul(-0.076)))
  const flank = envelope.mul(exp(wakeDistance.div(2.1).pow2().negate()))
  const turbulent = exp(across.div(trail.max(0).mul(0.075).add(2.2)).pow2().negate()).mul(envelope)
  const driver = flank.mul(sin(wakeDistance.mul(2.12))).mul(0.83)
  const slope = w1.rg
    .sub(0.5)
    .add(w2.rg.sub(0.5).mul(0.84))
    .add(w3.rg.sub(0.5).mul(0.61))
    .add(w4.rg.sub(0.5).mul(0.69))
    .sub(flow.gradient.mul(4.1))
    .add(vec2(forward.y.negate(), forward.x).mul(driver).mul(across.sign()))
  const windForce = wind.b.mul(0.47).add(0.65)
  const n = normalize(vec3(slope.x.mul(0.39).mul(windForce), 1, slope.y.mul(0.52).mul(windForce)))
  const eye = vec3(cameraViewMatrix[0].z, cameraViewMatrix[1].z, cameraViewMatrix[2].z)
  const incidence = clamp(dot(n, eye), 0, 1)
  const fresnel = pow(incidence.oneMinus(), 5).mul(0.76).add(0.021)

  // Bathymetry stays anchored to the seabed. The surface normal displaces the
  // refracted lookup, while absorption removes red light first in deeper water.
  const sandbar = waves.sample(uv.div(249))
  const bottom = waves.sample(uv.div(57))
  const refraction = uv.sub(vec2(ox, oz)).add(n.xz.mul(11))
  const shoreUV = refraction
    .add(sandbar.bg.sub(0.5).mul(35))
    .add(bottom.gb.sub(0.5).mul(9))
    .div(size)
  const shoal = texture(depth, shoreUV).r
  // A dredged marina is deeper than the sandy coves on either side.
  const harborDepth = smoothstep(65, 125, uv.x)
    .mul(smoothstep(183, 273, uv.x).oneMinus())
    .add(smoothstep(660, 772, uv.x).mul(smoothstep(899, 982, uv.x).oneMinus()))
  const shallow = shoal.mul(sandbar.b.mul(0.98).add(0.57)).mul(harborDepth.mul(-0.35).add(1))
  const seabed = clamp(shallow.add(bottom.b.sub(0.48).mul(0.13)), 0, 1)
  const distance = seabed.oneMinus().mul(10).add(0.7).div(incidence.mul(0.14).add(0.78))
  const transmission = exp(vec3(-0.82, -0.37, -0.33).mul(distance))
  const caustic = pow(clamp(w1.r.sub(w2.g).abs().oneMinus(), 0, 1), 10).mul(seabed)
  const sand = color(0xb0caaf).mul(bottom.b.mul(0.6).add(0.56)).mul(caustic.mul(0.49).add(0.91))
  const scattering = mix(color(0x0a4c60), color(0x128579), seabed)
  const water = mix(scattering, sand, transmission).mul(wind.b.mul(0.28).add(0.84))
  const beach = texture(depth, refraction.div(size)).r
  const pulse = sin(beach.mul(66).add(clock.mul(1.75)).add(w1.b.mul(5)))
  const foam = smoothstep(0.74, 0.98, beach)
    .mul(smoothstep(0.38, 0.91, w2.r.add(w4.g).sub(0.5).add(pulse.mul(0.23))))
    .mul(w3.b.mul(0.26).add(0.12))
  const froth = smoothstep(
    0.31,
    0.81,
    w2.g.mul(0.46).add(w4.g.mul(0.61)).add(w1.r.mul(0.33)).sub(0.21),
  )
  const churn = flow.foam.mul(0.58).add(flank.mul(0.39)).add(turbulent.mul(0.11)).clamp(0, 1)
  const bubble = churn.mul(froth.mul(0.94).add(0.027))
  const rt = new T.RenderTarget(1600, 900, { type: T.HalfFloatType })
  const mirrorUV = vec2(screenUV.x.oneMinus(), screenUV.y).add(slope.mul(vec2(0.006, 0.013)))
  const reflect = texture(rt.texture, mirrorUV)
  const glitter = pow(clamp(dot(n, normalize(eye.add(vec3(-0.33, 0.48, -0.73)))), 0, 1), 370).mul(
    3.2,
  )
  const whitecaps = smoothstep(0.65, 1.05, slope.y.add(wind.b.mul(0.27))).mul(0.19)
  const m = new T.MeshLambertNodeMaterial()
  // Small wind waves displace the sea mesh; capillary detail stays in the normal field.
  const worldXZ = positionLocal.xz.add(modelPosition.xz)
  const x = worldXZ.x.sub(672),
    z = worldXZ.y.sub(840)
  const heave = sin(z.mul(0.12).add(x.mul(0.044)).add(clock.mul(1.64)))
    .mul(0.26)
    .add(sin(x.mul(0.082).sub(z.mul(0.088)).add(clock.mul(1.37))).mul(0.14))
  const wave = heave.add(current.sample(worldXZ).height.mul(0.76))
  m.positionNode = positionLocal.add(vec3(0, wave, 0))
  const shadow = exp(along.div(17).pow2().add(across.div(6.3).pow2()).negate())
  // Project the sail onto the sea using the same solar direction as the city.
  const lightSlope = vec2(1010 / 1230, -354 / 1230)
  const sideways = vec2(forward.y.negate(), forward.x)
  const projectedHeight = across.div(dot(lightSlope, sideways).add(0.0001))
  const projectedWidth = abs(along.sub(projectedHeight.mul(dot(lightSlope, forward))))
  const falloff = projectedWidth.add(projectedHeight.sub(7).mul(0.46))
  const shade = smoothstep(6, 8, projectedHeight).mul(smoothstep(11, 15, falloff).oneMinus())
  const underHull = texture(
    contact,
    uv.sub(vec2(ox, oz)).sub(vec2(1, -0.55)).add(n.xz.mul(1.8)).div(size),
  ).r
  m.colorNode = water
    .mul(shade.mul(-0.53).add(1))
    .mul(underHull.mul(-0.68).add(1))
    .mul(fresnel.oneMinus())
    .mul(shadow.mul(-0.58).add(1))
    .mul(flow.height.mul(0.096).add(1))
  m.emissiveNode = reflect.rgb
    .mul(fresnel)
    .add(glitter)
    .add(foam)
    .add(whitecaps)
    .add(vec3(0.72, 0.91, 0.9).mul(bubble))
  // Cull offscreen tiles while keeping a continuous, world-space wave field.
  const plane = new T.Group()
  scene.add(plane)
  plane.position.set(672, -10, 840)
  const tile = new T.PlaneGeometry(525, 525, 105, 105).rotateX(-Math.PI / 2)
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      const surface = new T.Mesh(tile, m)
      surface.receiveShadow = true
      surface.position.set((i - 3.5) * 525, 0, (j - 3.5) * 525)
      plane.add(surface)
    }
  // The ponds are ten units above the sea. In orthographic projection
  // a change in mirror height is a constant vertical translation.
  const pondMat = new T.MeshLambertNodeMaterial()
  const shift = cameraProjectionMatrix[1].y.mul(cameraViewMatrix[1].y).mul(10.25)
  const otherUV = vec2(screenUV.x.oneMinus(), screenUV.y.add(shift)).add(slope.mul(0.006))
  pondMat.colorNode = color(0x335658).mul(w3.b.mul(0.33).add(0.77))
  pondMat.emissiveNode = texture(rt.texture, otherUV).rgb.mul(fresnel.mul(1.2))
  const lakes = ponds.map((outline) => {
    const shape = new T.Shape(outline.map(([x, z]) => new T.Vector2(x, -z)))
    const lake = mesh(new T.ShapeGeometry(shape).rotateX(-Math.PI / 2), pondMat, false, true)
    lake.position.y = 0.25
    return lake
  })
  const virtual = new T.OrthographicCamera(),
    target = new T.Vector3()
  // Reflect the view about sea level. An oblique near plane clips submerged geometry.
  function reflectScene(renderer, camera) {
    virtual.copy(camera)
    virtual.position.y = -20 - camera.position.y
    camera.getWorldDirection(target)
    target.y *= -1
    virtual.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
    virtual.up.y *= -1
    virtual.lookAt(target.add(virtual.position))
    virtual.updateMatrixWorld()
    const planeView = new T.Plane(new T.Vector3(0, 1, 0), 10).applyMatrix4(
      virtual.matrixWorldInverse,
    )
    const e = virtual.projectionMatrix.elements
    const scale = 1 / 600
    e[2] = planeView.normal.x * scale
    e[6] = planeView.normal.y * scale
    e[10] = planeView.normal.z * scale
    e[14] = planeView.constant * scale
    if (!renderer.backend.isWebGPUBackend) {
      e[2] *= 2
      e[6] *= 2
      e[10] *= 2
      e[14] = 2 * e[14] - 1
    }
    virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert()
    plane.visible = false
    for (const lake of lakes) lake.visible = false
    renderer.setRenderTarget(rt)
    renderer.render(scene, virtual)
    renderer.setRenderTarget(null)
    plane.visible = true
    for (const lake of lakes) lake.visible = true
  }

  return {
    reflectScene,
    disturb: current.disturb,
    step(renderer, dt, t, position) {
      clock.value = t
      current.step(renderer, dt, position)
    },
  }
}
