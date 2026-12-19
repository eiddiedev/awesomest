import {
  burn,
  computeLease,
  dollars,
  monthLabel,
  monthlyCosts,
  runway,
  type Startup,
} from '../game/simulation/startup'
import { papers } from '../game/world/papers'
import { silk } from './displays'
import { esc, icon } from './interface'
import { officeApps } from './officeApps'
import { research } from './research'
import './styles/startup.css'

export type View = 'desktop' | 'papers' | 'bankrupt'

const closeButton = `<button class="dismiss" aria-label="关闭" data-office="close">${icon('close')}</button>`
const row = (label: string, value: string) =>
  `<div class="ledger-line"><span>${label}</span><b>${value}</b></div>`

function finance(state: Startup) {
  const compute = state.compute === 'none' ? 0 : computeLease.price
  return `<small>剩余现金 · 美元</small>
    <strong class="balance">$${state.cash.toLocaleString('en-US')}</strong>
    <p>按固定开支，还能维持 ${runway(state)} 个月。</p>
    ${row('每月房租', dollars(monthlyCosts.rent))}
    ${row('人员开支', dollars(monthlyCosts.payroll))}
    ${row(compute ? '算力支出（已付）' : '算力支出', dollars(compute))}
    ${row('本月合计', dollars(burn + compute))}`
}

function desktop(state: Startup, app: string, achievement: boolean) {
  const name = officeApps.find(([id]) => id === app)?.[1]
  const icons = officeApps
    .map(
      ([id, title, color, path]) => `
    <button data-office="${id}"><span style="--tint:${color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${path}"/></svg></span>${title}</button>`,
    )
    .join('')
  const content =
    app === 'finance'
      ? finance(state)
      : app === 'mail'
        ? `<small>中关谷物业　·　${monthLabel(state.date)}</small><h3>本月租金通知</h3>
   <p>${esc(state.company)}，您好！</p><p>本月办公室租金为 10 万美元，月底从公司账户扣除。请留足余额。</p>`
        : ''
  return `<section class="workstation" aria-label="电脑桌面">
    <header><b>${esc(state.company)}</b><time>${monthLabel(state.date)}</time>${closeButton}</header>
    <main>${app === 'research' ? research(state, achievement) : name ? `<article class="app-window"><header><h2>${name}</h2><button data-office="home">返回桌面</button></header>${content}</article>` : `<div class="launchers">${icons}</div>`}</main>
  </section>`
}

export function renderStartup(
  host: HTMLElement,
  state: Startup,
  view: View,
  app: string,
  achievement = false,
) {
  host.hidden = false
  host.className = `startup ${view}`
  if (view === 'desktop') {
    const wall = host.querySelector('canvas') ?? silk()
    host.innerHTML = desktop(state, app, achievement)
    host.querySelector('section')!.prepend(wall)
  } else if (view === 'papers') {
    host.innerHTML = `<section class="papers-list" aria-label="论文白板">
    <header><h2>Transformer　/　论文笔记</h2>${closeButton}</header>
    <div>${papers
      .map(
        ([
          id,
          title,
          authors,
          date,
          note,
        ]) => `<a href="https://arxiv.org/abs/${id}" rel="noopener noreferrer" target="_blank">
      <small>${date}　·　${esc(authors)} ↗</small><strong>${esc(title)}</strong><p>${note}</p></a>`,
      )
      .join('')}</div></section>`
  } else {
    host.innerHTML = `<section class="insolvent" role="alert"><time>${monthLabel(state.date)}</time><h2>${esc(state.company)} 破产了</h2><p>最后一笔房租付完，账上的钱也用光了。</p><button data-office="restart">重新开始</button></section>`
  }
}
