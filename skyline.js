import * as T from 'three'

// The glass is behind the desk. Paint a little wider than the camera can see
// so that the skyline stays anchored during push-ins and camera movement.
const W = 3072, H = 1024, M = W / 12
const X = x => W / 2 + x * M
const Y = y => H - y * M
const tau = Math.PI * 2

function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function paintCity(night) {
  const img = document.createElement('canvas')
  img.width = W
  img.height = H
  const p = img.getContext('2d', { alpha: false })
  const pick = (day, dark) => night ? dark : day

  function wash(x, y, w, h, color, a = 1) {
    p.save()
    p.translate(x, y)
    p.scale(w, h)
    p.globalAlpha = a
    const light = p.createRadialGradient(0, 0, 0, 0, 0, 1)
    light.addColorStop(0, color)
    light.addColorStop(.33, color + '88')
    light.addColorStop(1, color + '00')
    p.fillStyle = light
    p.fillRect(-1, -1, 2, 2)
    p.restore()
  }

  function vertical(a, b, colors) {
    const g = p.createLinearGradient(0, a, 0, b)
    colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
    return g
  }

  const sky = p.createLinearGradient(0, 0, 0, H)
  const skyColors = [
    [4, '#243669', '#060a20'], [3.4, '#495b92', '#0a1330'],
    [3.08, '#77699e', '#101f46'], [2.91, '#a77ba2', '#162957'],
    [2.73, '#dd8997', '#223a6c'], [2.53, '#ffb080', '#394778'],
    [2.31, '#ffce91', '#584e75'], [2, '#c48593', '#473c5c'],
    [0, '#332856', '#0c1026']
  ]
  for (const [y, a, b] of skyColors) sky.addColorStop(1 - y / 4, pick(a, b))
  p.fillStyle = sky
  p.fillRect(0, 0, W, H)
  wash(X(-2.2), Y(2.57), 840, 163, pick('#ffcc83', '#5a6097'), pick(.85, .26))
  wash(X(3.35), Y(2.69), 720, 218, pick('#90639f', '#375685'), .44)

  const stars = randomStream(1322)
  for (let i = 0; i < 430; i++) {
    const x = stars() * W, y = stars() * Y(2.58), size = stars()
    if (!night && size < .989) continue
    const a = (1 - y / Y(2.43)) * pick(.65, 1.4) * (.24 + size * .72)
    p.fillStyle = '#e5f4ff'
    p.globalAlpha = Math.min(1, a)
    p.fillRect(x, y, .7 + size, .7 + size)
    p.globalAlpha = 1
    if (size > .955) {
      wash(x + .8, y + .8, 6, 6, '#acd6ff', .38 * a)
      wash(x + .8, y + .8, 1, 8, '#d3e2ff', .48 * a)
    }
  }

  // Thin, wind-stretched banks of cloud with light caught on the undersides.
  const cloud = randomStream(5531)
  for (let i = 0; i < 34; i++) {
    const x = W * cloud(), y = Y(2.54 + cloud() * .91)
    const w = 76 + 455 * cloud(), h = 2.8 + 15 * cloud()
    p.save()
    p.translate(x, y)
    p.rotate((x - W / 2) * -.000051 + cloud() * .033 - .016)
    const rim = y > Y(2.82) ? '#ffd09a' : '#fdb0ab'
    const a = pick(.24, .12) * (.45 + cloud())
    wash(0, 0, w * 1.04, h * 1.37, pick('#854f87', '#111c39'), a)
    for (let j = 0; j < 17; j++) {
      const t = cloud() * 2 - 1
      const r = (1 - t * t) * h
      const dx = t * w * .79
      const dy = (cloud() - .68) * r
      const rw = .27 * w * (.35 + cloud())
      wash(dx, dy, rw, .7 * r + 1, pick('#855080', '#09132f'), a * .78)
      wash(dx, dy + .53 * r, rw, 1.2 + .085 * r, pick(rim, '#43527f'), a * 1.28)
    }
    p.restore()
  }
  if (!night) {
    const x = X(-2.22), y = Y(2.605)
    wash(x, y, 317, 95, '#ffbf67', .65)
    wash(x, y, 100, 54, '#ffe599', .87)
    p.fillStyle = vertical(y - 17, y + 17, ['#fff8cd', '#ffd58e'])
    p.beginPath()
    p.arc(x, y, 17, 0, tau)
    p.fill()
    wash(x, y + 7, 147, 2, '#ffd18a', .8)
  }

  const lights = ['#ffb269', '#ffce92', '#ffdfae', '#fff1c8', '#95b3ee', '#b8e3ff']
  const glints = []
  const layers = [
    // base roof, height variation, narrowest / widest building, skylit facade, shadow
    [2.38, .125, .024, .093, '#d6888a', '#4a4b77', '#c1798d', '#40446e'],
    [2.29, .207, .047, .134, '#a66f91', '#303c69', '#91658a', '#26365f'],
    [2.14, .26, .086, .24, '#695582', '#1d2b56', '#4d426c', '#162447'],
    [1.84, .39, .15, .41, '#353762', '#101d3c', '#25294a', '#0e1630'],
    [1.27, .57, .31, .75, '#1d2142', '#0a1023', '#121731', '#080f1e']
  ]
  const highlights = [
    [-3.96, 2.65, .21, 0], [-3.04, 2.78, .224, 2], [-2.75, 2.59, .156, 0],
    [-1.69, 2.66, .178, 1], [-1.42, 2.585, .137, 0], [-.72, 2.52, .22, 1],
    [.07, 2.63, .22, 0], [.51, 2.54, .147, 1], [1.42, 2.67, .206, 1],
    [1.68, 2.58, .166, 0], [2.32, 2.725, .194, 2], [2.59, 2.855, .215, 3],
    [2.87, 2.63, .226, 0], [3.25, 2.54, .14, 1], [3.92, 2.74, .204, 1]
  ]
  for (let layer = 0; layer < layers.length; layer++) {
    const [base, spread, lo, hi, d1, n1, d2, n2] = layers[layer]
    const rng = randomStream(7534 + 59 * layer)
    const face = pick(d1, n1), side = pick(d2, n2)
    const end = Y([2.1, 1.85, 1.52, .94, .36][layer])
    function tower(center, roof, width, crown = 0) {
      const x = Math.round(X(center - width * .5)), y = Math.round(Y(roof))
      const w = Math.max(4, Math.round(width * M)), h = end - y
      const wing = Math.floor(w * (.19 + rng() * .28))
      const left = center > -2.22
      const dx = left ? x : x + wing, span = w - wing
      p.fillStyle = side
      p.fillRect(x, y, w, H - y)
      p.fillStyle = vertical(y, end, [face, side])
      p.fillRect(dx, y, span, h)
      if (crown) {
        p.fillStyle = side
        p.fillRect(x + w * .17, y - 5, w * .66, 6)
        if (crown > 1) {
          const spire = crown === 3 ? 31 : 17
          p.fillRect(x + .31 * w, y - 10, .38 * w, 7)
          p.fillRect(x + .48 * w, y - spire, 1.4, spire)
          if (crown === 3) p.fillRect(x + .61 * w, y - 20, 1, 18)
          wash(x + .48 * w, y - spire, 6, 6, '#ff595e', .62)
          p.fillStyle = '#ffa38b'
          p.fillRect(x + .48 * w, y - spire, 1.5, 1.7)
        }
      }
      if (!layer) return
      const step = [0, 3, 5, 7, 12][layer]
      const rows = Math.floor((h - 3) / step)
      const spacing = Math.max(3, Math.round(step * (.7 + rng() * .66)))
      const litChance = (.1 + rng() * .36) * pick(.69, 1.26)
      const hue = rng() < .72 ? 0 : 4
      for (let r = 0; r < rows; r++) {
        const strip = rng() < .052
        const yy = y + step + step * r
        for (let xx = dx + 2; xx < dx + span - spacing + 1; xx += spacing) {
          const on = rng(), value = rng(), warm = rng(), bokeh = rng()
          if (on > litChance && !strip) continue
          const color = lights[hue + Math.floor(warm * (hue ? 2 : 4))]
          p.globalAlpha = (.18 + .78 * value) * Math.min(1, layer * .41)
          p.fillStyle = color
          p.fillRect(xx, yy, spacing * .56, step * .36)
          if (layer >= 2 && bokeh < .08) glints.push([xx, yy, color, layer])
        }
      }
      p.globalAlpha = 1
      if (crown || (layer >= 2 && rng() < .12)) {
        const edge = left ? x : x + w - 1
        p.fillStyle = pick('#ffbc8f99', '#9aceffa0')
        p.fillRect(dx, y + 1, span, 1.25)
        p.fillRect(edge, y + 1, 1, h * .53)
      }
    }

    let x = -6.2
    while (x < 6.2) {
      const width = lo + rng() * (hi - lo)
      const rooftop = base + spread * rng() + .042 * Math.sin(x * 5 + layer * 1.3)
      tower(x + width * .5, rooftop, width, rng() < .35 ? 1 : 0)
      x += width * (.76 + rng() * .43)
    }
    if (layer === 2) for (const t of highlights) tower(...t)
    if (layer < 3) {
      wash(X(-2.22), Y(2.38 - layer * .15), 777, 83, pick('#ffbc82', '#846291'), pick(.45, .23))
      wash(X(2.58), Y(2.25 - layer * .1), 442, 52, pick('#ff947f', '#8f76af'), .24)
    }
  }

  p.globalCompositeOperation = 'lighter'
  for (const [x, y, c, k] of glints) {
    const r = k * 2.2
    wash(x, y, r, r, c, .18)
  }
  const flare = randomStream(783)
  for (let i = 0; i < 124; i++) {
    const x = flare() * W, y = Y(1.05 + flare() * 1.01)
    const radius = 4 + flare() * 12
    const c = lights[Math.floor(flare() * lights.length)]
    wash(x, y, radius * 2.1, radius * 2.1, c, .118)
    wash(x, y, radius * .62, radius * .62, c, .38)
    if (i % 9 === 0) wash(x, y, 31, 1.1, c, .53)
  }
  p.globalCompositeOperation = 'source-over'
  // Bake gentle lens softness into the texture once, also on browsers without
  // CanvasRenderingContext2D.filter. No postprocessing pass at runtime.
  const small = document.createElement('canvas')
  small.width = W / 2
  small.height = H / 2
  const q = small.getContext('2d', { alpha: false })
  q.drawImage(img, 0, 0, small.width, small.height)
  p.imageSmoothingEnabled = true
  p.globalAlpha = .86
  p.drawImage(small, 0, 0, W, H)
  p.globalAlpha = 1
  const map = new T.CanvasTexture(img)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  return map
}

export function makeSkyline(scene) {
  const dusk = paintCity(false), dark = paintCity(true)
  const duskMix = { value: 0 }
  const shader = new T.ShaderMaterial({
    uniforms: {
      evening: { value: dusk },
      midnight: { value: dark },
      cycle: duskMix
    },
    vertexShader: `
      varying vec2 world;
      void main() {
        vec4 pt = modelMatrix * vec4(position, 1.);
        world = pt.xy;
        gl_Position = projectionMatrix * viewMatrix * pt;
      }`,
    fragmentShader: `
      uniform sampler2D evening;
      uniform sampler2D midnight;
      uniform float cycle;
      varying vec2 world;
      void main() {
        vec2 st = vec2(world.x / 12.0 + .5, world.y / 4.0);
        vec3 a = texture2D(evening, st).rgb;
        vec3 b = texture2D(midnight, st).rgb;
        vec3 col = mix(sqrt(a), sqrt(b), cycle);
        col *= col;
        float edge = abs(world.x) - 3.6;
        float feather = max(.001, fwidth(edge));
        float bar = 1. - smoothstep(.024 - feather, .024 + feather, abs(edge));
        vec3 frame = vec3(.004, .006, .016) + .09 * col;
        frame += vec3(.052, .034, .044) * (1.-.7*cycle) *
                 (1. - smoothstep(.001, .004 + feather, abs(edge + .019)));
        col = mix(col, frame, bar);
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
    toneMapped: false
  })
  const view = new T.Mesh(new T.PlaneGeometry(38, 18), shader)
  view.name = 'City beyond the glass'
  view.position.set(0, 3, -1.12)
  scene.add(view)
  return function setSky(t) {
    duskMix.value = T.MathUtils.clamp(t, 0, 1)
  }
}
