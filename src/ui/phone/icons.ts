import { esc } from '../interface'

export { esc }

export const compact = (x: number): string =>
  x >= 10000
    ? Math.round(x / 1000) / 10 + '万'
    : x >= 1000
      ? Math.round(x / 100) / 10 + 'k'
      : String(Math.round(x))

export const paths = {
  x: 'M2 2h6.6l5.04 6.72L19.57 2H22l-7.24 8.2L22.75 22h-6.61l-5.42-7.54L4.05 22H1.59l8.01-9.04ZM5.3 3.65l11.69 16.72h2.57L7.71 3.65Z',
  plus: 'M3 12h18M12 3v18',
  close: 'M5 5l14 14m0-14L5 19',
  back: 'M4 12h16M11 5l-7 7 7 7',
  more: 'M5 10.4a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2m7 0a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2m7 0a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 1 1 0-3.2',
  home: 'M2.9 9.2 12 2l9.1 7.2V21h-6.4v-5.8a2.7 2.7 0 1 0-5.4 0V21H2.9Z',
  homeOn: 'M2 8.8 12 1l10 7.8v13h-7.5v-6a2.5 2.5 0 1 0-5 0v6H2Z',
  search: 'M17 17l4.5 4.5M19.2 10.9a8.3 8.3 0 1 1-16.6 0 8.3 8.3 0 1 1 16.6 0Z',
  grok: 'M19.3 2.1 21.9.9l-1.5 2.9L4.6 21.8l-2.8 1.4 1.6-3.1ZM16.7 3.3l-1.62 1.84A7.55 7.55 0 0 0 5 14.98l-1.7 1.91A9.94 9.94 0 0 1 16.7 3.3M7.4 20.8l1.56-1.9a7.55 7.55 0 0 0 10.07-9.86l1.63-1.91A9.94 9.94 0 0 1 7.4 20.8',
  bell: 'M3.2 18.1c1.6-2.3 2-3.4 2-7.5 0-3.9 2.7-7.8 6.8-7.8s6.8 3.9 6.8 7.8c0 4.1.4 5.2 2 7.5ZM9.7 20.6a2.7 2.7 0 0 0 4.6 0',
  bellOn:
    'M2 19c1.6-2.4 2.3-4.3 2.3-8.9C4.3 5.5 7.6 2 12 2s7.7 3.5 7.7 8.1c0 4.6.7 6.5 2.3 8.9ZM9 20.3h6c-.8 3.3-5.2 3.3-6 0',
  mail: 'M5 4.5h14q2.4 0 2.4 2.5v10q0 2.5-2.4 2.5H5q-2.4 0-2.4-2.5V7q0-2.5 2.4-2.5ZM3 7l9 6 9-6',
  mailOn:
    'M4 4h16a2.3 2.3 0 0 1 2.2 1.6L12 12 1.8 5.6A2.3 2.3 0 0 1 4 4M1.5 7.7 12 14.4 22.5 7.7V18a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2Z',
  reply: 'M11 3h2.3a8 8 0 0 1 8 8c0 4.3-3.7 8-11.8 11l.32-3.08A8 8 0 0 1 11 3Z',
  repeat: 'M2 9l4-4 4 4M6 5v10q0 3 3 3h4M22 15l-4 4-4-4m4 4V9q0-3-3-3h-4',
  heart: 'M12 21S2 15.1 2 9.2c0-6.1 6.5-7.6 10-3.1 3.5-4.5 10-3 10 3.1C22 15.1 12 21 12 21Z',
  book: 'M5 3.7q0-1 1-1h12q1 0 1 1V22l-7-4.8L5 22Z',
  share: 'M4 15v4a1.5 1.5 0 0 0 1.5 1.5h13A1.5 1.5 0 0 0 20 19v-4M12 15V3M7 8l5-5 5 5',
  stats: 'M4 20V10M9.4 20V3M14.6 20V12M20 20V7',
  filter:
    'M3 7h9m5 0h4M3 17h3m5 0h10M17 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM11 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  check: 'M4 12l5 5L20 6',
  send: 'M3 3l19 9-19 9 2-9Zm2 9h16',
  user: 'M16.6 7a4.6 4.6 0 1 1-9.2 0 4.6 4.6 0 1 1 9.2 0ZM3 21a9 7 0 0 1 18 0Z',
  chart: 'M3 20h18M5 15l5-6 4 3 6-8m-6 0h6v6',
  star: 'M12 1Q13 11 23 12 13 13 12 23 11 13 1 12 11 11 12 1',
  pin: 'M7 3h10l-1 7 3 4H5l3-4ZM12 14v8',
  cash: 'M2 5h20v14H2ZM15.3 12a3.3 3.3 0 1 1-6.6 0 3.3 3.3 0 1 1 6.6 0ZM5 12h.2m13.6 0h.2',
} as const

export type PathId = keyof typeof paths

export function icon(k: PathId, fill = false): string {
  const solid = fill || k.endsWith('On') || ['x', 'more', 'grok', 'star'].includes(k)
  return `<span class="xp-glyph" aria-hidden="true"><svg viewBox="0 0 24 24" class="${solid ? 'xp-fill' : ''}"><path d="${paths[k]}" fill-rule="evenodd"/></svg></span>`
}

export const verified =
  '<span class="xp-verified" aria-label="已认证"><svg viewBox="0 0 24 24" style="stroke:none;fill:currentColor"><path d="M12 1a4 4 0 0 1 3.3 1.8 4 4 0 0 1 5 4.7 4.9 4.9 0 0 1 .1 9 4.2 4.2 0 0 1-5.1 4.7 4.1 4.1 0 0 1-6.6 0 4.2 4.2 0 0 1-5.1-4.7 4.9 4.9 0 0 1 .1-9 4 4 0 0 1 5-4.7A4 4 0 0 1 12 1"/><path d="m7 12 3.2 3.1 6.6-6.7" fill="none" stroke="#000" stroke-width="2.3"/></svg></span>'

export const signals =
  '<svg viewBox="0 0 74 16" aria-hidden="true"><rect x="0" y="9" width="3.5" height="5" rx=".9"/><rect x="5" y="7" width="3.5" height="7" rx=".9"/><rect x="10" y="4" width="3.5" height="10" rx=".9"/><rect x="15" y="2" width="3.5" height="12" rx=".9"/><path d="M23 5a13.5 13.5 0 0 1 18 0l-2.1 2.1a10.5 10.5 0 0 0-13.8 0Zm3.4 3.4a8.4 8.4 0 0 1 11.2 0l-2 2.1a5.5 5.5 0 0 0-7.2 0ZM30 12a3.3 3.3 0 0 1 4.3 0L32 14.5Z"/><rect x="45.8" y="1.8" width="24.4" height="12.4" rx="3.4" stroke="currentColor" opacity=".5" stroke-width="1" fill="none"/><path d="M72 6v4a2.4 2.4 0 0 0 0-4" opacity=".55"/><rect x="47.5" y="3.5" width="20.5" height="9" rx="2"/></svg>'

export const avatars = {
  me: ['#f0f5f8', '<path d="M21 20h43v18H40v29H21Zm25 26h34v17H63v16H46Z" fill="#10171e"/>'],
  lab: [
    '#125ef5',
    '<g fill="none" stroke="white" stroke-width="5"><ellipse cx="50" cy="50" rx="38" ry="16" transform="rotate(-40 50 50)"/><ellipse cx="50" cy="50" rx="38" ry="16" transform="rotate(40 50 50)"/></g><circle cx="50" cy="50" r="8" fill="white"/>',
  ],
  tip: [
    '#ffd269',
    '<path d="M0 92 11 15l24 14a60 90 0 0 1 32 0l20-14 12 77Z" fill="#263645"/><path d="M6 75 29 63l31 7 33-7-3 47H5Z" fill="#fff7da"/><g fill="#faf7db"><ellipse cx="30" cy="49" rx="11" ry="13"/><ellipse cx="70" cy="49" rx="11" ry="13"/></g><g fill="#14181e"><circle cx="35" cy="49" r="6"/><circle cx="75" cy="49" r="6"/></g><path d="M38 65q10-13 25-2L52 74Z" fill="#ff9832"/>',
  ],
  fin: ['#074d41', '<path d="M14 69 34 33h23L37 69Zm31 0 20-36h23L68 69Z" fill="#caffa3"/>'],
  leak: [
    '#fde1c2',
    '<path d="M13 86V17l24 22q17-5 28 0l20-22 4 69Z" fill="#f28329"/><path d="M13 55q20 2 37 17 17-15 39-17v37H13Z" fill="white"/><path d="M39 67h23L51 78Z" fill="#20242b"/><circle cx="30" cy="53" r="5" fill="#20242b"/><circle cx="73" cy="53" r="5" fill="#20242b"/>',
  ],
  dev: [
    '#22252e',
    '<path d="M30 20h40v10h10v10h10v40H10V40h10V30h10Z" fill="#9db1ff"/><path d="M30 50h10v15H30Zm30 0h10v15H60Z" fill="#171c26"/><path d="M10 85h80" stroke="#fff" stroke-width="5"/>',
  ],
  gong: [
    '#f25637',
    '<circle cx="50" cy="50" r="32" fill="#fbefde"/><path d="m35 39 12 12-12 12m16 2h15" stroke="#841c1c" stroke-width="7"/>',
  ],
  cafe: [
    '#323133',
    '<path d="M15 44q-3 40 33 39 29 2 32-39Z" fill="#f5e1be"/><path d="M80 49Q101 51 72 67M43 12Q28 22 45 35M60 19q-8 5 0 12" stroke="#f5e1be" stroke-width="6"/>',
  ],
  news: [
    '#e9e5f6',
    '<path d="M18 21h63v16H49v44H29V37H18Z" fill="#2e225a"/><path d="M59 45h21v36H59Z" fill="#8263ed"/>',
  ],
} as const

export type PersonId = keyof typeof avatars

let serial = 0

export function art(model: string, rank: number, index: string, night = false): string {
  const id = 'xpArt' + ++serial
  const stars = Array.from(
    { length: 100 },
    (_, i) =>
      `<circle cx="${(i * i * 19 + 47 * i) % 768}" cy="${(i * 179 + 41) % 359}" r="${0.3 + (i % 7) * 0.16}" fill="white" opacity="${0.1 + (i % 5) * 0.15}"/>`,
  ).join('')
  const rings = Array.from({ length: 52 }, (_, i) => {
    const t = i / 51
    const a = Math.sin(t * 3.14)
    return `<ellipse cx="540" cy="204" rx="${130 + 52 * a}" ry="${109 - 82 * a}" transform="rotate(${-63 + 126 * t} 540 204)" stroke="url(#${id}a)" opacity="${0.4 + a * 0.58}" stroke-width="1.8"/>`
  }).join('')
  const colors: readonly [string, string, string] = night
    ? ['#602c08', '#ff7820', '#ffeb9e']
    : ['#082372', '#296cff', '#81f3ff']
  const description = model ? `${model} 瘫坐指数 ${index}，总榜第 ${rank}` : '个人页封面'
  return `<svg viewBox="0 0 760 390" role="img" aria-label="${esc(description)}"><defs><radialGradient id="${id}b" cx="73%" cy="49%" r="64%"><stop stop-color="${colors[1]}"/><stop offset=".34" stop-color="${colors[0]}"/><stop offset=".95" stop-color="#030817"/></radialGradient><linearGradient id="${id}a" x1="0" y1="0" x2=".88" y2="1"><stop stop-color="#fff"/><stop offset=".23" stop-color="${colors[2]}"/><stop offset=".51" stop-color="${colors[1]}"/><stop offset=".78" stop-color="#fff"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient></defs>
 <rect width="760" height="390" fill="url(#${id}b)"/>${stars}${rings}
 <g fill="white" font-family="Arial,sans-serif" visibility="${model ? 'visible' : 'hidden'}"><text x="41" y="59" font-size="22" letter-spacing="4" font-weight="700">AI INDEX</text>
 <text x="37" y="176" font-size="${Math.min(53, 570 / Math.max(1, model.length))}" font-weight="700" letter-spacing="-2">${esc(model.slice(0, 22))}</text>
 <text x="39" y="258" font-size="72" font-weight="700" fill="${colors[2]}">${esc(index)}</text><text x="40" y="344" font-size="30" font-weight="600">瘫坐指数总榜　/　NO. ${esc(rank)}</text></g></svg>`
}
