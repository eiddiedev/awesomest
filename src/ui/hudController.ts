import { monthLabel, type Startup } from '../game/simulation/startup'
import { esc, icon } from './interface'

export class HudController {
  private readonly month: HTMLElement
  private readonly stand: HTMLButtonElement

  constructor(
    private readonly nav: HTMLElement,
    company: string,
  ) {
    nav.innerHTML = `
      <header><div class="office-date">${icon('calendar')}<time></time><span>${esc(company)}</span></div>
      <div><button data-id="phone" aria-label="打开手机" aria-keyshortcuts="F" title="打开手机 (F)">${icon('phone')}</button>
      <button data-id="city" aria-label="城市地图" title="城市地图">${icon('map')}</button></div></header>
      <footer><aside><span class="pc">WASD 移动　·　拖动环视　·　C 打开电脑　·　F 打开手机</span><span class="touch">拖动环视　·　点击电脑</span></aside>
      <div><button data-id="stand">起身</button><button class="active" data-id="advance"><kbd>E</kbd>下个月 ${icon('arrow')}</button></div></footer>`
    this.month = nav.querySelector('time')!
    this.stand = nav.querySelector('[data-id="stand"]')!
  }

  update(state: Startup, seated: boolean, overlay: string) {
    this.month.textContent = monthLabel(state.date)
    this.month.setAttribute('datetime', state.date)
    this.stand.hidden = !seated
    this.nav.hidden = Boolean(overlay)
    document.body.dataset.mode = overlay || (seated ? 'seat' : 'walk')
  }

  dispose() {
    this.nav.replaceChildren()
  }
}
