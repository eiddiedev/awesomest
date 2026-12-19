import {
  A,
  box,
  matte,
  offset,
  oval,
  PI,
  pole,
  pt,
  put,
  rnd,
  rod,
  samples,
  shiftPath,
  T,
} from './core.js'
import { along, tree } from './green.js'
import { disk, line, rect, shade, shore } from './map.js'
import { pedestrian } from './transit.js'

const stone = 0xe5d9c4
const wood = 0xa56a44

function bench(p, a) {
  for (const x of [-3, 3]) box(offset(p, x, 0, a), 0, 0.6, 1.1, 2, 0x424847, a)
  for (const z of [-0.73, 0, 0.73]) box(offset(p, 0, z, a), 1, 9, 0.38, 0.63, wood, a)
  box(offset(p, 0, -1, a), 1.3, 9, 1.3, 0.37, wood, a)
  shade(p, 6, 0.36)
}

function flowers(p, a, length, color) {
  box(p, 0, length, 1.25, 3.4, stone, a)
  box(p, 1.25, length - 0.8, 0.68, 2.7, 0x516d32, a)
  for (let j = 1; j < length - 0.5; j += 0.86) {
    const q = offset(p, j - length / 2, rnd(-0.89, 0.89), a)
    oval(q, rnd(1.9, 2.4), 0.76, 0.57, 0.72, rnd() < 0.25 ? 0xf6d78f : color, a)
  }
}

function market() {
  const at = (x, z) => offset(pt(196, 512), x, z, A)
  rect(at(0, 6), 140, 45, '#aba494')
  rect(at(0, 6), 137, 42, '#d4c8b1')
  for (let i = -66; i <= 66; i += 11) rect(at(i, 6), 0.65, 42, '#aaa18d')
  for (const [i, color] of [0xb94732, 0xd0923e, 0x27786e, 0xbf563d, 0x398185].entries()) {
    const pos = (x, z) => at((i - 2) * 23 + x, z)
    shade(pos(0, 0), 16)
    box(pos(0, 0), 0, 17, 0.6, 13, wood, A)
    box(pos(0, 5), 0.6, 16, 2.4, 3, 0xa16a48, A)
    box(pos(0, 5), 3, 16.5, 0.44, 3.5, stone, A)
    for (let k = -2; k <= 2; k++) {
      box(pos(k * 3, 5), 3.44, 2.72, 0.67, 2.7, 0x795539, A)
      box(pos(k * 3, 5), 4.1, 2.4, 0.48, 2.3, [0xcf5437, 0xe6b641, 0x80a44b][(k + i + 2) % 3], A)
    }
    for (const sign of [-1, 1]) {
      for (const x of [-8, 8]) pole(pos(x, sign * 5), 0, 0.35, 9, wood)
      const slope = new T.Quaternion().setFromEuler(new T.Euler(sign * 0.37, -A, 0, 'YXZ'))
      for (let j = -4; j <= 4; j++) {
        const fabric = j % 2 ? 0xfff0ca : color
        box(pos(j * 2.2, sign * 3.8), 9.1, 2.2, 0.5, 8.2, fabric, slope)
        box(pos(j * 2.2, sign * 7.55), 6.75, 2.2, 1.15, 0.34, fabric, A)
      }
    }
    pedestrian(pos(0, 2))
    for (let j = 0; j < 4; j++) pedestrian(pos(j * 5 - 7, rnd(9, 21)))
  }
  for (const sign of [-1, 1]) {
    tree(at(sign * 62, -3), 9)
    flowers(at(sign * 64, 14), A + PI / 2, 21, 0xd3594c)
    bench(at(sign * 59, 14), A + (sign * PI) / 2)
  }
}

const round = new T.CylinderGeometry(1, 1, 1, 48)
function fountain(p, r) {
  disk(p, r + 9, '#a49a89')
  disk(p, r + 8, '#dfd3bf')
  disk(p, r + 5, '#b39778')
  disk(p, r + 4, '#dfd3bf')
  const layer = (size, y, h, color) => put(round, matte, p, y + h / 2, size, h, size, color)
  layer(r + 1, 0, 0.6, 0xaba493)
  layer(r, 0.6, 1.5, stone)
  layer(r - 1.8, 2.1, 0.1, 0x489a9e)
  layer(3.5, 2.2, 1.35, 0xb3beb4)
  for (let k = 0; k < 12; k++) {
    const a = (k * PI) / 6
    const q = (t) => offset(p, r * (0.78 - 0.59 * t), 0, a)
    const h = (t) => 2.2 + r * 1.45 * t * (1 - t)
    for (let j = 0; j < 8; j++) {
      const t = j / 8
      rod(q(t), h(t), q(t + 0.125), h(t + 0.125), 0.23, 0xc5e7e5)
    }
    oval(q(0), 2.3, 1.1, 0.36, 0.9, 0xb4dada)
  }
  pole(p, 3.55, 0.78, 9, 0xe0f2ed)
  for (let j = 0; j < 14; j++) {
    const q = offset(p, rnd(0.6, 2), 0, j * 2.4)
    pole(q, 3.55, 0.3, rnd(5, 9.9), 0xb4e0e3)
  }
}

function courtyard() {
  const center = pt(980, 585)
  const at = (x, z) => offset(center, x, z, A)
  rect(center, 162, 188, '#b3ad9e')
  rect(center, 156, 182, '#d5cec0')
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      const q = at(i * 47, j * 55)
      rect(q, 50, 69, '#ada594')
      rect(q, 47, 66, '#899c50')
      for (const x of [35, 59]) {
        for (const z of [45, 74]) tree(at(i * x, j * z), rnd(8, 12))
      }
      flowers(at(i * 47, j * 24), A, 46, j > 0 ? 0xb84c52 : 0xe8a542)
      for (const z of [39, 69]) bench(at(i * 18, j * z), A + (i * PI) / 2)
    }
    for (let j = -3; j <= 3; j++) {
      pedestrian(at(i * rnd(30, 69), j * 4))
      pedestrian(at(j * 4, i * rnd(32, 85)))
    }
  }
  fountain(center, 19)
}

function promenade() {
  // Keep the two-way cycle path parallel to the quay with space for the railing and benches.
  const coast = shiftPath(shore, -16).filter(([x]) => x > 292)
  const approach = samples([pt(314, 545), pt(285, 558), pt(281, 566), coast[0], coast[1]], 20)
  const lane = [...approach, ...coast.slice(2)]
  line(lane, 11.2, '#ab9782')
  line(lane, 10, '#eee0c7')
  line(lane, 8.6, '#bc775e')
  line(lane, 0.48, '#f6e4c6', [4.5, 5])
  along(lane, 85, (p, a) => {
    for (const i of [-1, 1]) {
      const at = (x, z) => offset(p, i * x, i * (z + 2.15), a)
      line([at(-3, 0), at(2.6, 0)], 0.5, '#f5e8d3')
      line([at(0.8, -1), at(2.6, 0), at(0.8, 1)], 0.6, '#f5e8d3')
    }
  })
  fountain(pt(658, 606), 16)
  for (const a of [0.43, 1.18, 2.14, 3.7, 4.2, 5.18]) {
    const p = offset(pt(658, 606), 28, 0, a)
    bench(p, a + PI / 2)
    pedestrian(offset(p, -4, 2, a))
  }
}

export function publicSpace() {
  market()
  courtyard()
  promenade()
}
