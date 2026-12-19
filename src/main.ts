import './ui/styles/view.css'

import type { GameAppHandle } from './game/GameApp'
import { chooseCompany } from './ui/founding'
import { playPrologue } from './ui/prologue/play'

// One orientation guard for the entire game. Keep the active scene mounted on rotation.
const portrait = matchMedia('(orientation: portrait)')
const landscape = document.querySelector<HTMLDialogElement>('#landscape')!
const orientationEvents = new AbortController()
const options = { signal: orientationEvents.signal }
function syncOrientation() {
  if (portrait.matches) landscape.showModal()
  else landscape.close()
}
landscape.addEventListener('cancel', (event) => event.preventDefault(), options)
landscape.addEventListener('keydown', (event) => event.stopPropagation(), options)
portrait.addEventListener('change', syncOrientation, options)
syncOrientation()

let activeApp: GameAppHandle | null = null

async function start(): Promise<GameAppHandle | null> {
  const status = document.getElementById('boot-status')!
  if (new URLSearchParams(location.search).get('mode') === 'city') {
    const { createCityMap } = await import('./game/harbor/cityMap')
    document.title = '中关谷 · 城市地图'
    const map = createCityMap(null, () => {
      const url = new URL(location.href)
      url.searchParams.delete('mode')
      location.assign(url)
    })
    document.getElementById('boot')!.hidden = true
    map.open()
    return map
  }

  const company = await chooseCompany(options.signal)
  document.title = `${company} · 震惊瘫坐模拟器`
  await playPrologue(company, portrait, options.signal)
  if (options.signal.aborted) return null
  const bootTitle = document.querySelector('#boot h1')
  if (bootTitle) bootTitle.textContent = `中关谷欢迎你，${company}总裁`
  status.hidden = false
  const { startGameApp } = await import('./game/GameApp')
  return startGameApp(company)
}

void start()
  .then((handle) => {
    activeApp = handle
  })
  .catch((error) => {
    console.error(error)
    const loading = document.getElementById('loading')
    if (loading) {
      loading.textContent = '渲染器初始化失败，请检查浏览器对 WebGPU 或 WebGL 2 的支持。'
    }
  })

import.meta.hot?.dispose(() => {
  orientationEvents.abort()
  landscape.close()
  activeApp?.dispose()
  activeApp = null
})
