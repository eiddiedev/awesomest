import type { FloorId } from '../game/world/lift'
import { esc, icon } from './interface'

const EYE_ICON =
  '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M4 4l16 16M9 5Q16 3 22 12l-3.6 4M6 6Q4 8 2 12q7 10 15 6"/><path d="M9.3 10a3.4 3.4 0 0 0 4.5 4.5"/></svg>'

export interface HudAction {
  id: string
  content: string
  title?: string
  className?: string
}

export interface HudViewModel {
  level: FloorId
  floorName: string
  mode: string
  inLift: boolean
  action: { id: string; name: string } | null
  app: string | null
  hidden: boolean
  muted: boolean
  walking: boolean
  z: number
  paperRead: boolean
  headline: string
  guide: string
  floors: Record<FloorId, string>
}

interface ButtonCache {
  content: string
  title: string
  className: string
}

function makeButton(id: string, content: string, title = '', className = ''): HTMLButtonElement {
  const btn = document.createElement('button')
  btn.dataset.id = id
  btn.className = className
  if (title) {
    btn.title = title
    btn.setAttribute('aria-label', title)
  }
  btn.innerHTML = content
  return btn
}

/**
 * 局部 DOM 更新的 HUD 控制器。
 * 初始化时一次性构建稳定的 `#hud` DOM 骨架，后续状态变更仅对受影响节点做属性与 keyed 子节点更新，
 * 保留 `<header>` 固定按钮及未变更操作按钮的 DOM 实例，避免点击静音/切换状态时丢失焦点。
 */
export class HudController {
  private readonly nav: HTMLElement
  private readonly bubble: HTMLElement

  private readonly header: HTMLElement
  private readonly placeBtn: HTMLButtonElement
  private readonly paperBtn: HTMLButtonElement
  private readonly paperHeadline: HTMLSpanElement
  private readonly headerRight: HTMLDivElement
  private readonly muteBtn: HTMLButtonElement
  private readonly hideBtn: HTMLButtonElement

  private readonly footer: HTMLElement
  private readonly aside: HTMLElement
  private readonly pcHint: HTMLSpanElement
  private readonly touchHint: HTMLSpanElement
  private readonly actionsBox: HTMLDivElement

  private readonly actionPool = new Map<string, HTMLButtonElement>()
  private readonly buttonCache = new WeakMap<HTMLButtonElement, ButtonCache>()

  private lastKey = ''
  private lastPlaceSig = ''
  private lastMuted: boolean | null = null
  private lastBulletinVisible: boolean | null = null
  private lastPaperRead: boolean | null = null
  private lastHeadline = ''
  private lastInLift: boolean | null = null
  private lastHintSitting: boolean | null = null
  private disposed = false

  constructor(nav: HTMLElement, bubble: HTMLElement) {
    this.nav = nav
    this.bubble = bubble

    this.header = document.createElement('header')
    this.placeBtn = makeButton('lift', '', '', 'place')
    this.paperBtn = document.createElement('button')
    this.paperBtn.dataset.id = 'press'
    this.paperBtn.title = '查看新闻与研究院'
    this.paperBtn.setAttribute('aria-label', '查看新闻与研究院')
    this.paperBtn.hidden = true
    const paperTitle = document.createElement('b')
    paperTitle.textContent = '前沿日报'
    this.paperHeadline = document.createElement('span')
    const paperKbd = document.createElement('kbd')
    paperKbd.textContent = 'N'
    this.paperBtn.append(paperTitle, this.paperHeadline, paperKbd)

    this.headerRight = document.createElement('div')
    this.muteBtn = makeButton('mute', icon('volume'), '静音')
    this.hideBtn = makeButton('hide', EYE_ICON, '隐藏界面 · H')
    this.headerRight.append(this.muteBtn, this.hideBtn)

    this.header.append(this.placeBtn, this.paperBtn, this.headerRight)

    this.footer = document.createElement('footer')
    this.aside = document.createElement('aside')
    this.pcHint = document.createElement('span')
    this.pcHint.className = 'pc'
    this.touchHint = document.createElement('span')
    this.touchHint.className = 'touch'
    this.aside.append(this.pcHint, this.touchHint)

    this.actionsBox = document.createElement('div')
    this.footer.append(this.aside, this.actionsBox)

    this.nav.replaceChildren(this.header, this.footer)
  }

  update(vm: HudViewModel): void {
    if (this.disposed) return

    const far8 = vm.z < -8
    const far20 = vm.z < -20
    const showBulletin = !vm.inLift && vm.level === '36F' && vm.mode !== 'focus'

    const key = [
      vm.level,
      vm.floorName,
      vm.mode,
      vm.inLift,
      vm.action?.id ?? '',
      vm.action?.name ?? '',
      vm.app ?? '',
      vm.hidden,
      vm.muted,
      vm.walking,
      far8,
      far20,
      showBulletin ? Number(vm.paperRead) : -1,
      showBulletin && !vm.paperRead ? vm.headline : '',
      vm.guide,
    ].join('|')

    if (this.lastKey === key) return
    this.lastKey = key

    document.body.dataset.mode = vm.app || vm.mode
    document.body.dataset.cabin = String(vm.inLift)
    document.body.dataset.walking = String(vm.walking)
    this.bubble.textContent = ''

    const shouldHide = Boolean(vm.app) || vm.hidden || vm.mode === 'ride' || vm.mode === 'film'
    if (this.nav.hidden !== shouldHide) this.nav.hidden = shouldHide
    if (shouldHide) return

    this.updatePlace(vm)
    this.updateBulletin(showBulletin, vm.paperRead, vm.headline)
    this.updateMute(vm.muted)
    this.updateFooter(vm, far8, far20)
  }

  private updatePlace(vm: HudViewModel): void {
    const sig = `${vm.inLift ? '1' : '0'}|${vm.level}|${vm.floorName}`
    if (this.lastPlaceSig === sig) return
    this.lastPlaceSig = sig

    if (vm.inLift) {
      this.placeBtn.dataset.id = 'exit'
      this.placeBtn.innerHTML = `${icon('lift')}<strong>${esc(vm.level)}</strong>　走出电梯`
    } else {
      this.placeBtn.dataset.id = 'lift'
      this.placeBtn.innerHTML = `${icon('lift')}<strong>${esc(vm.level)}</strong><span>${esc(vm.floorName)}</span><b>去电梯</b>`
    }
  }

  private updateBulletin(visible: boolean, paperRead: boolean, headline: string): void {
    if (this.lastBulletinVisible !== visible) {
      this.lastBulletinVisible = visible
      this.paperBtn.hidden = !visible
      this.paperBtn.className = visible ? 'paper-entry' : ''
    }
    if (!visible) return

    if (this.lastPaperRead !== paperRead) {
      this.lastPaperRead = paperRead
      this.paperHeadline.hidden = paperRead
    }
    if (!paperRead && this.lastHeadline !== headline) {
      this.lastHeadline = headline
      this.paperHeadline.textContent = headline
    }
  }

  private updateMute(muted: boolean): void {
    if (this.lastMuted === muted) return
    this.lastMuted = muted

    const label = muted ? '打开声音' : '静音'
    this.muteBtn.title = label
    this.muteBtn.setAttribute('aria-label', label)
    this.muteBtn.innerHTML = icon(muted ? 'silent' : 'volume')
  }

  private updateFooter(vm: HudViewModel, far8: boolean, far20: boolean): void {
    const sitting = vm.mode === 'seat'
    const reading = vm.mode === 'focus'

    if (this.lastInLift !== vm.inLift) {
      this.lastInLift = vm.inLift
      this.footer.className = vm.inLift ? 'floors' : ''
      this.aside.hidden = vm.inLift
    }

    if (!vm.inLift) {
      const staticLook = sitting || reading
      if (this.lastHintSitting !== staticLook) {
        this.lastHintSitting = staticLook
        this.pcHint.textContent = staticLook
          ? '拖动环视　·　滚轮缩放　·　Esc 返回'
          : 'WASD 移动　·　拖动环视　·　点击地面行走'
        this.touchHint.textContent = staticLook ? '拖动环视' : '左侧移动　·　右侧环视'
      }
    }

    const actions = this.buildActions(vm, sitting, reading, far8, far20)
    this.reconcileActions(actions)
  }

  private buildActions(
    vm: HudViewModel,
    sitting: boolean,
    reading: boolean,
    far8: boolean,
    far20: boolean,
  ): HudAction[] {
    if (vm.inLift) {
      return (Object.entries(vm.floors) as [FloorId, string][]).map(([fid, name]) => ({
        id: fid,
        content: `<b>${esc(fid)}</b>${esc(name)}`,
        className: fid === vm.level ? 'selected' : '',
      }))
    }
    if (sitting) {
      return [
        { id: 'phone', content: `${icon('x')} 手机` },
        { id: 'desktop', content: `${icon('desktop')} 电脑` },
        { id: 'stand', content: '起身', className: 'active' },
      ]
    }
    if (reading) {
      return [{ id: 'stand', content: '返回', className: 'active' }]
    }
    if (vm.walking) {
      return [{ id: 'stop', content: '停止行走' }]
    }
    if (vm.action) {
      const list: HudAction[] = []
      if (vm.level === '8F' && vm.action.id === 'play') {
        list.push({ id: 'impact', content: '<kbd>I</kbd>试算瘫坐指数' })
      }
      list.push({
        id: vm.action.id,
        content: `<kbd>E</kbd>${esc(vm.action.name)}`,
        className: 'active',
      })
      return list
    }
    if (vm.level === 'B3' && far8) {
      return [far20 ? { id: 'return', content: '回到楼梯' } : { id: 'far', content: '前往冷却区' }]
    }
    return [{ id: 'guide', content: `${esc(vm.guide)}${icon('arrow')}` }]
  }

  private reconcileActions(actions: HudAction[]): void {
    const keep = new Set<string>()
    let cursor = this.actionsBox.firstElementChild

    for (const spec of actions) {
      keep.add(spec.id)
      const title = spec.title ?? ''
      const className = spec.className ?? ''
      let btn = this.actionPool.get(spec.id)

      if (!btn) {
        btn = makeButton(spec.id, spec.content, title, className)
        this.actionPool.set(spec.id, btn)
        this.buttonCache.set(btn, { content: spec.content, title, className })
      } else {
        const prev = this.buttonCache.get(btn)
        if (!prev || prev.content !== spec.content) {
          btn.innerHTML = spec.content
        }
        if (!prev || prev.className !== className) {
          btn.className = className
        }
        if (!prev || prev.title !== title) {
          if (title) {
            btn.title = title
            btn.setAttribute('aria-label', title)
          } else {
            btn.removeAttribute('title')
            btn.removeAttribute('aria-label')
          }
        }
        this.buttonCache.set(btn, { content: spec.content, title, className })
      }

      if (btn !== cursor) {
        this.actionsBox.insertBefore(btn, cursor)
      } else {
        cursor = cursor.nextElementSibling
      }
    }

    for (const [id, btn] of this.actionPool) {
      if (!keep.has(id)) {
        btn.remove()
        this.actionPool.delete(id)
      }
    }
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.actionPool.clear()
    this.header.remove()
    this.footer.remove()
  }
}
