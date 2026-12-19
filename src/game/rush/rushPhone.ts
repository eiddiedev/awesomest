import { MathUtils, type Mesh, type Ray, Raycaster, type Texture, Vector3 } from 'three/webgpu'
import type { SoundPlayer } from '../../engine/core/AudioEngine'
import { tex } from '../world/geo'
import type { Point2, Point3 } from '../world/walk'
import type { RushDeviceHandle, RushDeviceView, RushPointerEventType, RushState } from './rushModel'

interface MappedMaterial {
  map: Texture | null
  needsUpdate: boolean
}

export interface CreatePhoneOptions {
  space: { handsetScreen?: Mesh }
  state: Pick<RushState, 'company'>
  sound?: SoundPlayer
  done: (level: number) => void
}

// Use the glass already on the CEO's charging stand. Screen coordinates
// always come from the actual triangle hit, including in portrait.
export function createPhone({
  space,
  state,
  sound = () => {},
  done,
}: CreatePhoneOptions): RushDeviceHandle {
  const screen = space.handsetScreen
  if (!screen) throw new Error('Missing handsetScreen on office room')
  const screenMat = (Array.isArray(screen.material)
    ? screen.material[0]
    : screen.material) as unknown as MappedMaterial
  const original = screenMat.map
  const map = tex(1170, 2490)
  map.anisotropy = 8
  const center = screen.getWorldPosition(new Vector3())
  const normal = screen.getWorldDirection(new Vector3())
  const pick = new Raycaster()
  let level = 1
  let dragging = false
  let posted = false
  let finished = false
  let clock = 0
  const blue = '#1d9bf0'
  const white = '#eff3f4'
  const grey = '#8c99a3'
  const green = '#00d69b'

  function draw(): void {
    map.draw((c) => {
      c.scale(3, 3)
      c.clearRect(0, 0, 390, 830)
      function panel(x: number, y: number, w: number, h: number, r: number, color: string): void {
        c.beginPath()
        c.roundRect(x, y, w, h, r)
        c.fillStyle = color
        c.fill()
      }
      function label(
        txt: string,
        x: number,
        y: number,
        size: number,
        color = white,
        weight = 500,
        align: CanvasTextAlign = 'left',
        max = 350,
      ): void {
        c.font = `${weight} ${size}px "Helvetica Neue",Arial,"PingFang SC",sans-serif`
        c.textAlign = align
        c.fillStyle = color
        c.fillText(txt, x, y, max)
      }
      panel(0, 0, 390, 830, 43, '#000')
      label('19:55', 37, 32, 16, white, 700)
      panel(139, 10, 112, 31, 18, '#0c0d0e')
      label('5G', 295, 32, 14, white, 650)
      panel(323, 19, 26, 13, 4, white)
      panel(350, 23, 2, 5, 1, grey)
      label(posted ? '已发送' : '发帖', 22, 90, 21, white, 700)
      label('𝕏', 195, 92, 29, white, 650, 'center')
      panel(255, 57, 115, 49, 28, posted ? green : blue)
      label(posted ? '已发布 ✓' : '发布', 313, 89, 22, 'white', 700, 'center')
      panel(0, 123, 390, 1, 0, '#2f3336')
      panel(20, 150, 52, 52, 26, '#f1d4a8')
      label('F', 46, 187, 31, '#111', 900, 'center')
      label(state.company, 85, 173, 20, white, 700, 'left', 204)
      label('@chair_ai', 85, 196, 16, grey)
      label('公开', 348, 183, 16, blue, 650, 'right')
      label('今晚，CHAIR-2。', 24, 251, 25, white, 650)
      label(
        ['先上实测，不立 flag。', '智能指数保底 66。', '低于 72，我当场瘫坐。'][level]!,
        24,
        293,
        26,
        white,
        650,
      )
      label(['等你们来挑刺。', '欢迎截图，开榜见。', '前排已经摆好折叠椅。'][level]!, 24, 333, 22)
      label('#AI  #发布夜', 24, 377, 20, blue)
      panel(19, 410, 352, 266, 23, '#2f3336')
      panel(20, 411, 350, 264, 22, '#0a1016')
      label('承诺智能指数', 40, 455, 19, white, 700)
      label('当前 60', 350, 455, 18, grey, 500, 'right')
      panel(59, 502, 272, 7, 4, '#435464')
      if (level) panel(59, 502, 136 * level, 7, 4, blue)
      for (let i = 0; i < 3; i++) {
        const x = 59 + i * 136
        panel(x - 6, 499, 13, 13, 7, '#7e92a4')
        if (i === level) {
          panel(x - 22, 483, 45, 45, 25, '#1d9bf049')
          panel(x - 14, 491, 29, 29, 15, blue)
        }
        label(
          ['不报分', '66', '72'][i]!,
          x,
          559,
          i ? 24 : 19,
          i === level ? blue : white,
          700,
          'center',
        )
      }
      panel(38, 584, 312, 1, 0, '#2f3336')
      label(level ? '授信解锁' : '开发者反馈', 39, 635, 18, grey)
      label(['信用 +8', '+4.5 亿美元', '+9 亿美元'][level]!, 350, 636, 23, green, 700, 'right')
      label(
        level ? '兑现好评 +8，差 1 分总榜扣 2 分' : '实测预告额外获得 4% 好评',
        195,
        713,
        18,
        level ? '#ffbc70' : grey,
        550,
        'center',
      )
      panel(0, 742, 390, 1, 0, '#2f3336')
      label('◎  所有人可以回复', 25, 784, 17, blue, 600)
      label('◉     ＋', 355, 784, 23, blue, 600, 'right')
      panel(131, 814, 128, 5, 3, white)
    })
  }

  draw()
  screenMat.map = map
  screenMat.needsUpdate = true

  function set(n: number): void {
    if (n === level || posted) return
    level = n
    draw()
    sound('tick')
  }

  function send(): void {
    if (posted) return
    posted = true
    dragging = false
    draw()
    sound('news')
  }

  return {
    point: center.toArray() as Point3,
    approach: [-0.18, -7.81] as Point2,
    view(aspect: number): RushDeviceView {
      const fov = 41
      const h = Math.max(0.326, 0.145 / aspect)
      const position = center
        .clone()
        .addScaledVector(normal, h / (2 * Math.tan((fov * Math.PI) / 360)))
      return { eye: position.toArray() as Point3, look: center.toArray() as Point3, fov }
    },
    pointer(type: RushPointerEventType, ray: Ray | null): undefined {
      if (type === 'up' || type === 'cancel') {
        dragging = false
        return
      }
      if (posted || !ray || (type !== 'down' && !dragging)) return
      pick.ray.copy(ray)
      const uv = pick.intersectObject(screen, false)[0]?.uv
      if (!uv) return
      const x = uv.x * 390
      const y = (1 - uv.y) * 830
      if (type === 'down') {
        if (y < 126 && x > 227) {
          send()
          return
        }
        dragging = y >= 410 && y <= 666
      }
      if (dragging) set(x < 127 ? 0 : x < 263 ? 1 : 2)
    },
    key(k: string): undefined {
      if (k === 'arrowleft' || k === 'arrowright') {
        set(MathUtils.clamp(level + (k === 'arrowleft' ? -1 : 1), 0, 2))
      }
      if (['e', 'enter', ' '].includes(k)) send()
    },
    tick(_t: number, dt: number): void {
      if (posted && !finished) {
        clock += dt
        if (clock > 0.41) {
          finished = true
          done(level)
        }
      }
    },
    hint(): string {
      return posted ? '发送成功，投资人已截图' : '拖动蓝点定承诺，点手机右上角「发布」'
    },
    destroy(): void {
      screenMat.map = original
      screenMat.needsUpdate = true
      map.dispose()
    },
  }
}
