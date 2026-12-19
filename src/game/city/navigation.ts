import type { MapControls } from 'three/addons/controls/MapControls.js'
import { MathUtils, type PerspectiveCamera, Vector3 } from 'three/webgpu'
import { icon } from '../../ui/interface'
import '../../ui/styles/city.css'

const paths = {
  overview: 'M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
  towers: 'M3 21V8h6v13m0-15 8-3v18m0-11h4v11M2 21h20M12 9h2m-2 4h2m-2 4h2',
  bridge: 'M2 16h20M6 20V4m12 0v16M2 11q3 0 4-6 6 14 12 0 1 6 4 6M10 12v4m4-4v4',
  harbor: 'M3 17l-1-6 10-3 10 3-2 6M6 9V5h12v4m-6-4V2m0 6v8M2 20q2 2 5 0t5 0 5 0 5 0',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  back: 'M20 12H4m7-7-7 7 7 7',
}
function svg(id: keyof typeof paths) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`
}
const destinations = [
  { name: '城市全景', icon: 'overview', x: 116, y: 95, z: 154, d: 890, tilt: 1.22, angle: 0.68 },
  { name: '金融区', icon: 'towers', x: 142, y: 142, z: 0, d: 677, tilt: 1.22, angle: -0.62 },
  { name: '金门大桥', icon: 'bridge', x: -486, y: 47, z: 374, d: 686, tilt: 1.23, angle: 1.08 },
  { name: '滨海码头', icon: 'harbor', x: 190, y: 20, z: 342, d: 383, tilt: 1.17, angle: 0.53 },
] as const

export function navigation(camera: PerspectiveCamera, controls: MapControls) {
  const panel = document.createElement('div')
  panel.id = 'city-map'
  panel.innerHTML = `
 <div class="city-brand glass">
 <svg viewBox="0 0 48 40" width="44" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2.2">
 <path d="M2 27h44M12 30V6h4v24M32 30V6h4v24M2 21Q10 18 12 8M16 9Q24 34 32 9M36 8Q38 18 46 21M7 18v9m34-9v9M24 21v6"/>
 <path d="M1 33q5 3 11 0t12 0 12 0 11 0" /></svg>
 <div>旧金山湾<small>SAN FRANCISCO BAY</small></div></div>
 <div class="city-tools">
 <button class="glass" type="button" data-view="fullscreen" title="全屏" aria-label="全屏">${icon('expand')}</button>
 <button class="glass" type="button" data-view="back">${svg('back')}返回总部</button></div>
 <nav class="glass" aria-label="快速定位">
 ${destinations.map(({ name, icon }, i) => `<button type="button" data-view="${i}">${svg(icon)}${name}</button>`).join('')}
 </nav>
 <aside>
 <button type="button" class="glass compass" data-view="north" title="朝北" aria-label="朝北"><span>N</span>
 <svg viewBox="0 0 24 28" width="22"><path fill="#ff765b" d="M12 0L3 25l9-6z"/><path fill="#f6f4df" d="M12 0l9 25-9-6z"/></svg></button>
 <button class="glass" type="button" data-view="tilt" title="切换垂直俯视">2D</button>
 <div class="glass">
 <button type="button" data-view="plus" title="放大" aria-label="放大">${svg('plus')}</button>
 <button type="button" data-view="minus" title="缩小" aria-label="缩小">${svg('minus')}</button>
 </div></aside>
 <footer><div class="scale"></div><span>拖动平移　右键旋转　滚轮缩放</span></footer>`
  document.body.append(panel)
  const scale = panel.querySelector<HTMLElement>('.scale')!
  const compass = panel.querySelector<SVGElement>('.compass svg')!
  const tilt = panel.querySelector<HTMLButtonElement>('[data-view=tilt]')!
  const full = panel.querySelector<HTMLButtonElement>('[data-view=fullscreen]')!
  full.hidden = !document.fullscreenEnabled
  const tabs = panel.querySelectorAll('nav button')
  const ctrl = new AbortController()
  const options = { signal: ctrl.signal }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function pose() {
    return {
      x: controls.target.x,
      y: controls.target.y,
      z: controls.target.z,
      d: controls.getDistance(),
      tilt: controls.getPolarAngle(),
      angle: controls.getAzimuthalAngle(),
    }
  }
  let from = pose(),
    to = pose(),
    start = 0,
    duration = 0
  let previousTilt: number = destinations[0].tilt
  function fly(next: ReturnType<typeof pose>, ms = 780) {
    from = pose()
    const delta = next.angle - from.angle
    to = {
      ...next,
      angle: from.angle + Math.atan2(Math.sin(delta), Math.cos(delta)),
      d: MathUtils.clamp(next.d, controls.minDistance, controls.maxDistance),
    }
    start = performance.now()
    duration = reduced.matches ? 1 : ms
  }
  function visit(index: number, ms?: number) {
    const target = destinations[index]!
    fly(target, ms)
    tabs.forEach((el, i) => {
      el.setAttribute('aria-pressed', String(i === index))
    })
  }
  function act(view: string) {
    const p = pose()
    switch (view) {
      case 'back': {
        if (window.opener && !window.opener.closed) {
          window.close()
          return
        }
        const url = new URL(location.href)
        url.searchParams.delete('mode')
        location.assign(url)
        break
      }
      case 'fullscreen':
        if (document.fullscreenElement) void document.exitFullscreen()
        else void document.documentElement.requestFullscreen()
        break
      case 'tilt':
        if (p.tilt >= 0.04) previousTilt = p.tilt
        fly({ ...p, tilt: p.tilt < 0.04 ? previousTilt : 0.001 }, 510)
        break
      case 'north':
        fly({ ...p, angle: 0 }, 510)
        break
      case 'plus':
      case 'minus':
        fly({ ...p, d: (duration ? to.d : p.d) * (view === 'plus' ? 0.75 : 1 / 0.75) }, 260)
        break
      default:
        visit(Number(view))
    }
  }
  panel.addEventListener(
    'click',
    (e) => {
      const view = (e.target as Element).closest('button')?.dataset.view
      if (view) act(view)
    },
    options,
  )
  document.addEventListener(
    'fullscreenchange',
    () => {
      full.title = full.ariaLabel = document.fullscreenElement ? '退出全屏' : '全屏'
    },
    options,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'h' || e.key === 'H') panel.hidden = !panel.hidden
      if (e.key === 'Home') visit(0)
      if (e.key === '+' || e.key === '=') act('plus')
      if (e.key === '-') act('minus')
    },
    options,
  )
  controls.addEventListener('start', () => {
    duration = 0
  })
  controls.listenToKeyEvents(window)
  const min = new Vector3(-1080, 0, -800),
    max = new Vector3(1080, 150, 820)
  const offset = new Vector3()
  function update(ms: number) {
    if (duration) {
      const t = MathUtils.smoothstep(ms - start, 0, duration)
      const tween = (k: keyof typeof to) => MathUtils.lerp(from[k], to[k], t)
      controls.target.set(tween('x'), tween('y'), tween('z'))
      camera.position
        .setFromSphericalCoords(tween('d'), tween('tilt'), tween('angle'))
        .add(controls.target)
      if (t === 1) duration = 0
    }
    controls.update()
    offset.copy(controls.target).clamp(min, max).sub(controls.target)
    controls.target.add(offset)
    camera.position.add(offset)
    const top = controls.getPolarAngle() < 0.04
    const label = top ? '3D' : '2D'
    if (tilt.textContent !== label) {
      tilt.textContent = label
      tilt.title = top ? '切换倾斜视角' : '切换垂直俯视'
    }
    compass.style.transform = `rotate(${controls.getAzimuthalAngle()}rad)`
    const pxPerMeter =
      window.innerHeight /
      (2 * controls.getDistance() * Math.tan(MathUtils.degToRad(camera.fov / 2)))
    const meters = [500, 200, 100, 50, 20, 10].find((n) => n * pxPerMeter <= 135) ?? 10
    const text = `${meters} m`
    if (scale.textContent !== text) scale.textContent = text
    scale.style.width = `${Math.round(meters * pxPerMeter)}px`
  }
  visit(0, 1)
  update(performance.now() + 1)
  return {
    update,
    dispose() {
      ctrl.abort()
      panel.remove()
    },
  }
}
