import {
  canStudy,
  computeLease,
  firstAchievement,
  type Startup,
  technologies,
} from '../game/simulation/startup'
import { icon } from './interface'
import './styles/research.css'

const glyphs = [
  'M2 12Q12 -4 22 12Q12 28 2 12Z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  'M4 6h16M4 12h16M4 18h16M7 3v6M12 9v6M17 15v6',
  'M2 12Q7 -5 12 12T22 12M2 12Q7 29 12 12T22 12',
  'M12 2 2 7l10 5 10-5-10-5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  'M20 10a8 8 0 1 0-1 7m1-13v6h-6M10 8l6 4-6 4Z',
  'M12 2Q12 12 2 12Q12 12 12 22Q12 12 22 12Q12 12 12 2ZM3 5h4M5 3v4',
  'M9 6H3v12h6M15 6h6v12h-6M7 12h10',
]
const positions = [
  [1, 2],
  [2, 1],
  [2, 3],
  [3, 2],
  [4, 2],
  [5, 1],
  [5, 3],
]
const trophy =
  '<svg viewBox="0 0 24 24" width="25" height="25" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 3h12v6a6 6 0 0 1-12 0zM6 5H2q0 7 5 7m11-7h4q0 7-5 7M12 15v5m-5 1h10"/></svg>'

export function research(state: Startup, achievement: boolean) {
  const count = state.researched.length
  const ready = state.compute === 'available'
  const nodes = technologies
    .map((tech, i) => {
      const known = state.researched.includes(tech.id)
      const eligible = canStudy(state, tech)
      const active = eligible && ready
      const [x, y] = positions[i]!
      const status = known ? '已点亮' : active ? '点击点亮' : eligible ? '需要算力' : '未解锁'
      return `<button data-office="study-${tech.id}" class="tech ${known ? 'known' : eligible ? 'next' : ''}" style="grid-column:${x};grid-row:${y}/span 2" ${active ? '' : 'disabled'}>
      <i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${glyphs[i]}"/></svg></i>
      <b>${tech.name}</b><small>${status}</small>
    </button>`
    })
    .join('')
  const done = count === technologies.length
  const action = done
    ? '全部科技已点亮'
    : ready
      ? '选择一项科技，使用本月算力点亮。'
      : state.compute === 'used'
        ? '本月算力已用完。下个月可以继续研究。'
        : '到中关谷找咕噜咕噜租用算力。'
  return `<article class="research">
    <header><h2>大语言模型科技树</h2><span>${count} / ${technologies.length}</span>
    <button data-office="home">返回桌面</button></header>
    <div class="tree">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M10 50H20V25H40V75H20V50 M40 50H80V25H90 M80 50V75H90"/>
        <path class="lit" d="${count ? 'M10 50H20V25H30 M20 50V75H30' : ''} ${state.researched.includes('heads') ? 'M30 25H40V50H50' : ''} ${state.researched.includes('position') ? 'M30 75H40V50H50' : ''} ${count >= 4 ? 'M50 50H70' : ''} ${count >= 5 ? 'M70 50H80V25H90 M80 50V75H90' : ''}"/>
      </svg>${nodes}
    </div>
    <footer>${icon('chip')}<div><b>可用算力　${ready ? computeLease.capacity : '0 GW'}</b><span>${action}</span></div>
      ${state.compute === 'none' && !done ? `<button data-office="supplier">前往地图 ${icon('arrow')}</button>` : ''}
      ${count ? `<strong class="badge ${achievement ? 'unlock' : ''}" role="status">${trophy}<span>${achievement ? '成就解锁' : '已获成就'}<b>${firstAchievement}</b></span></strong>` : ''}
    </footer>
  </article>`
}
