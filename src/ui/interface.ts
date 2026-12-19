const paths = {
  map: 'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16',
  lift: 'M5 9V3h14v18H5V9zm7-6v18M2 8l-1 2m21 6 1-2',
  volume: 'M3 9v6h4l5 4V5L7 9H3m13 0q3 3 0 6m3-9q6 6 0 12',
  silent: 'M3 9v6h4l5 4V5L7 9H3m13 0 6 6m-6 0 6-6',
  menu: 'M4 7h16M4 12h16M4 17h16',
  desktop: 'M3 4h18v13H3V4m9 13v3m-5 0h10',
  phone: 'M9 2h6q3 0 3 3v14q0 3-3 3H9q-3 0-3-3V5q0-3 3-3zm2 17h2M10 5h4',
  release: 'M3 19l4-4m-3 1v-4l4-2q5-8 13-7-1 10-8 13l-2 5H7m1-11 5 6m1-8 2 2',
  calendar: 'M4 5h16v15H4V5zm0 5h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2',
  advance: 'M4 6v12l8-6-8-6zm9 0v12l8-6-8-6z',
  pause: 'M6 5h3v14H6zm9 0h3v14h-3z',
  close: 'M6 6l12 12m0-12L6 18',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  money: 'M3 5h18v14H3zM7 9h.1M17 15h.1M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  expand: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5',
  book: 'M12 6Q6 3 2 5v14q4-2 10 0 6-2 10 0V5q-4-2-10 1v13',
  pen: 'M4 20h4L21 7l-4-4L4 16v4zm10-14 4 4m-5 10h8',
  chip: 'M5 5h14v14H5zM8 2v3m8-3v3M8 19v3m8-3v3M2 8h3M2 16h3m14-8h3m-3 8h3M9 9h6v6H9z',
  x: 'M3 3l13 18h5L8 3H3zm17 0-7 8m-3 3-7 7',
} as const

export type IconId = keyof typeof paths

export const icon = (id: IconId): string =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="${id === 'advance' || id === 'pause' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[id]}"/></svg>`

const ESC_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  "'": '&#39;',
  '"': '&quot;',
}

export const esc = (v: unknown): string =>
  String(v ?? '').replace(/[&<>'"]/g, (c) => ESC_MAP[c] ?? c)
