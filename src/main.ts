import './style.css'
import { createClock } from './game/clock'
import { createWorld, step } from './game/world'
import { createHud } from './platform/hud'
import { createInput } from './platform/input'
import { createView } from './render/view'

const lifetime = new AbortController()
const { signal } = lifetime
const status = document.querySelector('#status')
const canvas = document.querySelector('canvas')

function fail(error: unknown) {
  if (signal.aborted) return
  console.error(error)
  lifetime.abort()
  if (status instanceof HTMLElement) {
    status.hidden = false
    status.textContent = '渲染失败，请检查硬件加速，使用支持 WebGPU 或 WebGL 2 的浏览器刷新页面。'
  }
}

async function start() {
  if (!canvas) throw new Error('Missing canvas')
  const view = await createView(
    canvas,
    new URLSearchParams(location.search).get('backend') === 'webgl',
  )
  if (signal.aborted) return view.dispose()
  let frame = 0
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(frame)
      view.dispose()
    },
    { once: true },
  )
  view.renderer.onDeviceLost = fail
  let world = createWorld()
  let previousX = world.x
  let previousZ = world.z
  let advance = createClock()
  let last: number | undefined
  let time = 0

  function reset() {
    world = createWorld()
    previousX = world.x
    previousZ = world.z
    advance = createClock()
    last = undefined
    time = 0
  }
  const readInput = createInput(signal, reset)
  const hud = createHud(view.backend, signal, reset)
  document.addEventListener(
    'visibilitychange',
    () => {
      last = undefined
    },
    { signal },
  )
  function animate(now: number) {
    try {
      const elapsed = Math.min(0.1, (now - (last ?? now)) / 1000)
      last = now
      time += elapsed
      const input = readInput()
      const alpha = advance(elapsed, (dt) => {
        previousX = world.x
        previousZ = world.z
        step(world, input, dt)
      })
      view.render(
        world,
        previousX + (world.x - previousX) * alpha,
        previousZ + (world.z - previousZ) * alpha,
        time,
        elapsed,
      )
      hud(world)
      frame = requestAnimationFrame(animate)
    } catch (error) {
      fail(error)
    }
  }
  if (status instanceof HTMLElement) status.hidden = true
  frame = requestAnimationFrame(animate)
}

import.meta.hot?.dispose(() => lifetime.abort())
void start().catch(fail)
