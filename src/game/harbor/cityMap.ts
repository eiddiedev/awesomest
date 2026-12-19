import { OrthographicCamera, Vector3 } from 'three/webgpu'
import { esc, icon } from '../../ui/interface'
import '../../ui/styles/city.css'
import {
  burn,
  computeLease,
  dollars,
  monthLabel,
  rentCompute,
  type Startup,
} from '../simulation/startup'
import type { startHarborCity } from './HarborCity'
import preview from './zhongguangu.jpg'

// Match tower() and pavilion() in buildings.js. The preview uses the same 1760 × 1080 world bounds.
const sites = [
  { id: 'hq', x: 518, z: 515, height: 215 },
  { id: 'gulu', x: 926, z: 256, height: 42 },
  { id: 'gemini', x: 1099, z: 322, height: 42 },
] as const

export function createCityMap(state: Startup | null, back: (research: boolean) => void) {
  const names = { hq: state?.company ?? '公司总部', gulu: '咕噜咕噜', gemini: '双子座' }
  const layer = document.createElement('section')
  layer.id = 'city-layer'
  layer.hidden = true
  layer.ariaLabel = '中关谷地图'
  layer.innerHTML = `
    <img alt="" src="${preview}" draggable="false">
    <canvas aria-label="中关谷 3D 地图"></canvas>
    <div id="city-map">
      <div class="city-brand glass">中关谷<small></small></div>
      <div class="city-tools">
        <button class="glass" data-view="fullscreen" aria-label="全屏">${icon('expand')}</button>
        <button class="glass" data-view="back">${icon('arrow')}返回总部</button>
      </div>
      ${sites
        .map(
          (s) => `<button class="site" data-site="${s.id}" aria-label="${esc(names[s.id])}">
        <span>${esc(names[s.id])}${s.id === 'gulu' ? '<b>租算力</b>' : ''}</span>
      </button>`,
        )
        .join('')}
      <article class="site-card glass" hidden></article>
      <footer>点击公司查看详情　·　拖动环视　·　滚轮缩放　·　R 重置</footer>
    </div>`
  document.body.append(layer)
  const panel = layer.querySelector<HTMLElement>('#city-map')!
  const card = panel.querySelector<HTMLElement>('article')!
  const full = panel.querySelector<HTMLButtonElement>('[data-view=fullscreen]')!
  full.hidden = !document.fullscreenEnabled
  const canvas = layer.querySelector('canvas')!
  const photo = layer.querySelector('img')!
  const center = new Vector3(672, 0, 378 / 0.45)
  const camera = new OrthographicCamera(-880, 880, 540, -540, 1, 6500)
  camera.position.copy(center).add(new Vector3(0, 3000 * 0.52, 3000 * Math.sqrt(1 - 0.52 ** 2)))
  camera.lookAt(center)
  const markers = sites.map((site) => ({
    node: panel.querySelector<HTMLButtonElement>(`[data-site="${site.id}"]`)!,
    point: new Vector3(site.x, site.height, site.z / 0.45),
  }))
  const point = new Vector3()
  function project() {
    camera.updateMatrixWorld()
    const scale = (innerWidth * camera.zoom) / (camera.right - camera.left)
    for (const { node, point: anchor } of markers) {
      point.copy(anchor).project(camera)
      const x = ((1 + point.x) * innerWidth) / 2
      const y = ((1 - point.y) * innerHeight) / 2
      const hq = node.dataset.site === 'hq'
      const hitHeight = (hq ? 242 : 110) * scale
      node.style.left = `${x}px`
      node.style.top = `${y}px`
      node.style.width = `${154 * scale}px`
      node.style.height = `${hitHeight}px`
      node.style.setProperty('--label-shift', `${Math.min(0, innerWidth - x - 58)}px`)
    }
  }
  function resize() {
    const aspect = innerWidth / innerHeight
    const w = Math.min(1760, Math.max(1080, 860 * aspect))
    camera.left = -w / 2
    camera.right = w / 2
    camera.top = w / 2 / aspect
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    photo.style.width = `${(1760 * innerWidth) / w}px`
    project()
  }
  const events = new AbortController()
  const options = { signal: events.signal }
  window.addEventListener('resize', resize, options)
  let city: Awaited<ReturnType<typeof startHarborCity>> | undefined
  let started = false
  async function load() {
    if (started || layer.hidden || !card.hidden || events.signal.aborted) return
    started = true
    try {
      const { startHarborCity } = await import('./HarborCity')
      if (events.signal.aborted) return
      city = await startHarborCity(
        canvas,
        camera,
        () => !layer.hidden,
        () => {
          layer.classList.add('live')
        },
        project,
      )
      if (events.signal.aborted) city.dispose()
    } catch (error) {
      console.warn('中关谷 3D 加载失败，保留可交互的预览地图', error)
    }
  }
  function update() {
    panel.querySelector('small')!.textContent = state
      ? `${monthLabel(state.date)}　·　${dollars(state.cash)}`
      : '城市地图'
    panel.querySelector('.site b')!.textContent =
      state && state.compute !== 'none' ? '已租用' : '租算力'
  }
  function showSite(id: keyof typeof names) {
    update()
    let content = ''
    if (id === 'hq') {
      content = `<p>我的公司　·　中关谷办公室</p><button data-view="back">返回总部</button>`
    } else if (id === 'gemini') {
      content = '<p>这家实验室暂时不对外出租算力。</p>'
    } else {
      const leased = state && state.compute !== 'none'
      const enough = state && state.cash >= computeLease.price + burn
      content = `<p class="offer"><b>${computeLease.capacity}</b> ${dollars(computeLease.price)} / 月</p>`
      if (!state) content += '<p>创立公司后即可租用算力。</p>'
      else if (leased)
        content += `<p>${state.compute === 'used' ? '本月算力已用于科研。' : '本月算力已到账，可以点亮科技。'}月底到期。</p><button data-view="research">前往科研 ${icon('arrow')}</button>`
      else if (!enough) content += '<p>预留本月房租后，现金不足以支付租金。</p>'
      else
        content +=
          '<p>立即扣款，本月可点亮一项科技。月底到期，不自动续租。</p><button data-view="rent">租用一个月</button>'
    }
    card.innerHTML = `<header><h2>${esc(names[id])}</h2><button data-view="dismiss" aria-label="关闭详情">${icon('close')}</button></header>${content}`
    card.hidden = false
  }
  function dismissSite() {
    card.hidden = true
    void load()
  }
  const visible = () => !layer.hidden
  function close(research = false) {
    layer.hidden = true
    if (document.fullscreenElement === layer) void document.exitFullscreen()
    back(research)
  }
  layer.addEventListener(
    'click',
    (e) => {
      const target = (e.target as Element).closest('button')?.dataset
      if (target?.site) {
        showSite(target.site as keyof typeof names)
        return
      }
      switch (target?.view) {
        case 'rent':
          if (state) rentCompute(state)
          showSite('gulu')
          break
        case 'back':
          close()
          break
        case 'research':
          close(true)
          break
        case 'dismiss':
          dismissSite()
          break
        case 'fullscreen':
          if (document.fullscreenElement) void document.exitFullscreen()
          else void layer.requestFullscreen()
          break
      }
    },
    options,
  )
  document.addEventListener(
    'fullscreenchange',
    () => {
      full.ariaLabel = document.fullscreenElement ? '退出全屏' : '全屏'
    },
    options,
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        !visible() ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        document.querySelector('#landscape[open]')
      )
        return
      e.stopImmediatePropagation()
      if (e.repeat) return
      switch (e.key.toLowerCase()) {
        case 'escape':
          if (!card.hidden) dismissSite()
          else close()
          break
        case 'h':
          panel.hidden = !panel.hidden
          break
        case 'home':
        case 'r':
          city?.reset()
          break
      }
    },
    { ...options, capture: true },
  )
  return {
    visible,
    open(supplier = false) {
      layer.hidden = false
      card.hidden = true
      panel.hidden = false
      update()
      resize()
      if (supplier) showSite('gulu')
      // A rental can finish entirely on the preview. Give the first tap priority over scene construction.
      window.setTimeout(() => void load(), 350)
    },
    dispose() {
      events.abort()
      city?.dispose()
      layer.remove()
    },
  }
}
