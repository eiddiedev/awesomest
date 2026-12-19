import { angle, dist, lerp, offset, scene, T } from './core.js'
import { canvas, crossings, streets, widths } from './map.js'

// Adjacent blocks run clockwise, sharing opposite sides of a street. Cars turn
// from the curb lane. The three through routes use independent inner lanes.
const blocks = [
  [0, 5, 1, 6],
  [0, 6, 1, 7],
  [1, 9, 2, 5],
  [1, 5, 2, 6],
  [1, 6, 2, 7],
  [2, 5, 3, 6],
  [2, 6, 3, 7],
  [0, 7, 3, 8],
  [3, 5, 4, 7],
]
const wrap = (s, L) => ((s % L) + L) % L
const junction = (a, b) => crossings.find((c) => c.roads.includes(a) && c.roads.includes(b))
const lengths = (line) => {
  let length = 0
  return line.map((p, i) => {
    if (i) length += dist(p, line[i - 1])
    return length
  })
}
function roadOffset(line, cumulative, p) {
  let best = Infinity,
    result = 0
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      l = cumulative[i] - cumulative[i - 1]
    const t = Math.min(
      1,
      Math.max(0, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (l * l)),
    )
    const d = dist(p, lerp(a, b, t))
    if (d < best) {
      best = d
      result = cumulative[i - 1] + t * l
    }
  }
  return result
}
function measure(line) {
  const cumulative = lengths(line),
    length = cumulative.at(-1)
  function at(s) {
    s = Math.min(length, Math.max(s, 0))
    let i = 1,
      j = line.length - 1
    while (i < j) {
      const m = (i + j) >> 1
      if (cumulative[m] < s) i = m + 1
      else j = m
    }
    return lerp(line[i - 1], line[i], (s - cumulative[i - 1]) / (cumulative[i] - cumulative[i - 1]))
  }
  return { at, length, project: (p) => roadOffset(line, cumulative, p) }
}

function createLane(ids, reverse = false) {
  const loop = ids.length > 1
  const legs = ids.map((id, i) => {
    const start = loop ? junction(ids.at(i - 1), id) : null
    const end = loop ? junction(id, ids[(i + 1) % ids.length]) : null
    const center = measure(streets[id])
    const backward = loop ? center.project(end.p) < center.project(start.p) : reverse
    const line = backward ? streets[id].slice().reverse() : streets[id]
    const road = measure(line)
    const from = loop ? road.project(start.p) + 28 : 0
    const to = loop ? road.project(end.p) - 28 : road.length
    const points = []
    const n = Math.ceil((to - from) / 4)
    for (let j = 0; j <= n; j++) {
      const d = from + ((to - from) * j) / n
      const heading = angle(road.at(d - 5), road.at(d + 5))
      points.push(
        offset(road.at(d), 0, widths[id] * (loop ? (id === 4 ? 0.387 : 0.368) : 0.126), heading),
      )
    }
    return { id, points, from, to, road }
  })
  const path = [],
    corners = []
  for (let i = 0; i < legs.length; i++) {
    const { points } = legs[i]
    path.push(...points)
    if (!loop) break
    const next = legs[(i + 1) % legs.length].points
    const a = points.at(-1),
      b = next[0],
      span = dist(a, b) * 0.32
    const ca = offset(a, span, 0, angle(points.at(-3), a))
    const cb = offset(b, -span, 0, angle(b, next[2]))
    for (let k = 1; k < 14; k++) {
      const t = k / 14
      const control = lerp(ca, cb, t)
      const p = lerp(lerp(lerp(a, ca, t), control, t), lerp(control, lerp(cb, b, t), t), t)
      path.push(p)
      if (k === 7) corners.push(p)
    }
  }
  if (loop) path.push(path[0])
  const lane = measure(path)
  lane.turns = corners.map(lane.project)
  lane.stops = []
  for (const { id, from, to, road } of legs) {
    for (const cross of crossings) {
      if (!cross.roads.includes(id)) continue
      const d = road.project(cross.p)
      if (d < from + 15 || d > to - 15) continue
      const other = cross.roads.find((j) => j !== id)
      // The stop is measured at the front bumper, before the pedestrian crossing.
      const stop = lane.project(cross.p) - widths[other] / 2 - 17
      const phase = crossings.indexOf(cross) * 3.3 + (id === cross.roads[0] ? 0 : 10)
      lane.stops.push({ stop, phase })
    }
  }
  lane.loop = loop
  return lane
}

// Each lane is a FIFO ring. At the edge of the model the highway endpoints
// are both outside the city view, so recycling never requires reversing a car.
export function fleet() {
  const lanes = blocks.map((ids) => createLane(ids))
  for (const id of [0, 4, 5]) for (const rev of [false, true]) lanes.push(createLane([id], rev))
  const cars = []
  let seed = 127
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (const lane of lanes) {
    const count = Math.floor(lane.length / (lane.loop ? 109 : 125)),
      spacing = lane.length / count
    const members = []
    for (let i = 0; i < count; i++) {
      const cruise = (lane.loop ? 16 : 22) + random() * 6.5
      const car = {
        lane,
        cruise,
        s: spacing * (i + 0.13 + random() * 0.62),
        v: cruise,
        paint: random(),
        scale: 0.91 + random() * 0.17,
      }
      members.push(car)
      cars.push(car)
    }
    members.forEach((car, i) => {
      car.lead = members[(i + 1) % count]
    })
  }
  let time = -24
  function advance(dt) {
    time += dt
    for (const car of cars) {
      const { lane, s, lead, cruise, v } = car,
        L = lane.length
      const clearance = wrap(lead.s - s, L) - 16.6
      let limit = cruise
      for (const turn of lane.turns) {
        const ahead = wrap(turn - s + 17, L) - 17
        if (ahead < 52) limit = Math.min(limit, Math.sqrt(8.8 ** 2 + 14 * Math.max(0, ahead - 14)))
      }
      let space = clearance
      for (const { stop, phase } of lane.stops) {
        const ahead = wrap(stop - s, L)
        if (ahead > 92) {
          if (car.committed === stop) car.committed = null
          continue
        }
        const clock = wrap(time + phase, 20)
        if (clock > 6.35) {
          // A driver already inside the braking distance at amber clears the junction.
          if (clock < 6.4 && ahead < (v * v) / 18 + 1) car.committed = stop
          if (car.committed !== stop) space = Math.min(space, Math.max(0, ahead - 0.25))
        } else if (car.committed === stop) car.committed = null
      }
      limit = Math.min(
        limit,
        lead.v + Math.max(-lead.v, (clearance - v * 0.68) * 0.85),
        Math.sqrt(16 * Math.max(0, space)),
      )
      car.next = Math.max(0, Math.min(v + 5.5 * dt, Math.max(v - 10 * dt, limit), space / dt))
    }
    for (const c of cars) {
      c.brake = c.next < c.v - 0.04 || c.next < 1
      c.v = c.next
      c.s = wrap(c.s + c.v * dt, c.lane.length)
    }
  }
  function update(t) {
    while (time < t - 1e-8) advance(Math.min(t - time, 1 / 30))
    for (const c of cars) {
      const { lane, s } = c
      const at = (d) => lane.at(lane.loop ? wrap(d, lane.length) : d)
      c.p = at(s)
      c.heading = angle(at(s - 4), at(s + 4))
    }
  }
  update(0)
  return { cars, update }
}

const paint = [
  0xf4f2ea, 0x314658, 0xc8d3dd, 0x263d51, 0xd0cdc7, 0x9e3428, 0xffffff, 0x355c76, 0xc6a35a,
  0xced6de, 0xc5cfd6,
]
export function traffic() {
  const { cars, update } = fleet()
  const body = new T.MeshLambertMaterial()
  const lamps = new T.MeshBasicMaterial()
  const cube = new T.BoxGeometry(),
    tire = new T.CylinderGeometry(1, 1, 1, 12).rotateX(Math.PI / 2)
  const batches = []
  function batch(parts, geometry = cube, material = body) {
    const mesh = new T.InstancedMesh(geometry, material, parts.length * cars.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    scene.add(mesh)
    const local = parts.map(([x, y, z, w, h, d]) =>
      new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z),
    )
    cars.forEach((car, i) => {
      parts.forEach((part, j) => {
        mesh.setColorAt(
          i * parts.length + j,
          new T.Color(part[6] ?? paint[Math.floor(car.paint * paint.length)]),
        )
      })
    })
    batches.push({ mesh, local })
    return mesh
  }
  batch([
    [0, 1.56, 0, 12.4, 1.86, 5.16],
    [-0.35, 4.05, 0, 5.68, 0.38, 4.49],
    [-0.56, 3.16, 0, 0.34, 1.62, 4.96],
    [0, 0.75, 0, 11.9, 0.5, 4.9, 0x30323a],
    [-0.35, 2.87, 0, 7.53, 0.88, 4.92, 0x202f38],
    [-0.35, 3.57, 0, 6.45, 0.7, 4.66, 0x263843],
    [6.2, 1.54, 0, 0.14, 0.67, 2.48, 0x19212a],
    [-6.21, 1.25, 0, 0.12, 0.53, 1.42, 0xe6e6da],
  ])
  batch(
    [-1, 1].flatMap((i) =>
      [-1, 1].map((j) => [i * 3.84, 0.97, j * 2.42, 1.05, 1.05, 0.68, 0x202024]),
    ),
    tire,
  )
  batch(
    [-1, 1].map((i) => [6.24, 1.98, i * 1.75, 0.18, 0.56, 1.24, 0xfff1c4]),
    cube,
    lamps,
  )
  const rear = batch(
    [-1, 1].map((i) => [-6.23, 1.92, i * 1.74, 0.18, 0.64, 1.45, 0x9c2317]),
    cube,
    lamps,
  )
  const ctx = canvas(64)
  const shade = ctx.createRadialGradient(32, 32, 5, 32, 32, 32)
  shade.addColorStop(0, '#ffffffca')
  shade.addColorStop(0.65, '#ffffff88')
  shade.addColorStop(1, '#ffffff00')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 64, 64)
  batch(
    [[0.96, 0.12, -0.38, 21, 1, 11, 0x13161b]],
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(ctx.canvas),
      depthWrite: false,
      transparent: true,
    }),
  )
  const matrix = new T.Matrix4(),
    part = new T.Matrix4(),
    color = new T.Color(),
    scale = new T.Vector3()
  return (time) => {
    update(time)
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i]
      matrix
        .makeRotationY(-car.heading)
        .scale(scale.set(car.scale, 1, 1))
        .setPosition(car.p[0], 0, car.p[1])
      for (const { mesh, local } of batches)
        for (let j = 0; j < local.length; j++)
          mesh.setMatrixAt(i * local.length + j, part.multiplyMatrices(matrix, local[j]))
      color.set(car.brake ? 0xff361d : 0x901c15)
      rear.setColorAt(2 * i, color)
      rear.setColorAt(2 * i + 1, color)
    }
    rear.instanceColor.needsUpdate = true
    for (const { mesh } of batches) mesh.instanceMatrix.needsUpdate = true
  }
}
