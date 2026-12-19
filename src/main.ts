import './ui/styles/desktop.css'
import './ui/styles/phone.css'
import './ui/styles/view.css'
import './ui/styles/frontier.css'
import './ui/styles/impact.css'
import './ui/styles/rush.css'

import { type GameAppHandle, startGameApp } from './game/GameApp'

let activeApp: GameAppHandle | null = null

void startGameApp()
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
  activeApp?.dispose()
  activeApp = null
})
