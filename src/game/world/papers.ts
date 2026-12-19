import { seed, tex } from './geo'

// Original reading notes and sketches. Dates refer to the first public preprints.
export const papers = [
  [
    '1706.03762',
    'Attention Is All You Need',
    'Vaswani et al.',
    '2017.06',
    '每个词都能直接联系其他词。先把多头注意力的计算过程画清楚。',
  ],
  [
    '1802.05751',
    'Image Transformer',
    'Parmar et al.',
    '2018.02',
    '把图像当作序列来生成。只看附近的像素，能省下多少计算？',
  ],
  [
    '1803.02155',
    'Self-Attention with Relative Position Representations',
    'Shaw et al.',
    '2018.03',
    '两个词相隔多远？把相对位置也交给注意力层。',
  ],
  [
    '1803.07416',
    'Tensor2Tensor for Neural Machine Translation',
    'Vaswani et al.',
    '2018.03',
    '有了参考实现，先跑通一组小规模翻译实验。',
  ],
  [
    '1804.00247',
    'Training Tips for the Transformer Model',
    'Popel & Bojar',
    '2018.04',
    '记下每次训练的批量大小、学习率和耗时，再比较翻译质量。',
  ],
  [
    '1804.04235',
    'Adafactor: Adaptive Learning Rates with Sublinear Memory Cost',
    'Shazeer & Stern',
    '2018.04',
    '用行列统计量近似二阶矩，看看优化器能少占多少显存。',
  ],
  [
    '1804.09849',
    'The Best of Both Worlds: Combining Recent Advances in Neural Machine Translation',
    'Chen et al.',
    '2018.04',
    '试一试把 Transformer 编码器接到循环网络解码器上。',
  ],
  [
    '1805.00631',
    'Accelerating Neural Transformer via an Average Attention Network',
    'Zhang et al.',
    '2018.05',
    '在解码时用累积平均处理历史信息。下一次演示得让人少等几秒。',
  ],
] as const

const eraModels: readonly (readonly [string, string, number])[] = [
  ['Gemini 2.5 Pro', 'Google', 1446],
  ['o3', 'OpenAI', 1414],
  ['GPT-4.5', 'OpenAI', 1402],
  ['Claude Opus 4', 'Anthropic', 1394],
  ['DeepSeek R1', 'DeepSeek', 1389],
  ['Qwen3-235B', 'Alibaba', 1374],
  ['Grok 3', 'xAI', 1370],
  ['GPT-4o', 'OpenAI', 1366],
  ['DeepSeek V3', 'DeepSeek', 1362],
]

export function leaderboardBoard(company: string) {
  return tex(1600, 1170, (p, w, h) => {
    const dark = '#1f2832'
    const blue = '#164d9c'
    const red = '#a83422'
    const muted = '#53626c'
    const write = (
      text: string,
      x: number,
      y: number,
      size: number,
      color = dark,
      weight = 600,
      angle = -0.008,
      maxWidth = w - x - 60,
    ) => {
      p.save()
      p.translate(x, y)
      p.rotate(angle)
      p.fillStyle = color
      p.font = `${weight} ${size}px "Chalkboard SE", "Kaiti SC", "PingFang SC", sans-serif`
      p.fillText(text, 0, 0, maxWidth)
      p.restore()
    }
    const strokeLine = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color = dark,
      width = 4,
    ) => {
      p.strokeStyle = color
      p.lineWidth = width
      p.beginPath()
      p.moveTo(x1, y1)
      p.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 + 2.5, x2, y2)
      p.stroke()
    }

    p.fillStyle = '#e5e8e1'
    p.fillRect(0, 0, w, h)
    // Subtle whiteboard sheen and erased marker ghosting.
    const sheen = p.createLinearGradient(0, 0, w, h)
    sheen.addColorStop(0, '#ffffff38')
    sheen.addColorStop(0.5, '#00000000')
    sheen.addColorStop(1, '#1d2b330e')
    p.fillStyle = sheen
    p.fillRect(0, 0, w, h)

    write('大模型排行榜', 82, 124, 84, dark, 720, -0.01)
    write('LLM ARENA  ·  ELO', 980, 88, 40, blue, 700, -0.006)
    write('2025 . 06', 1175, 138, 40, blue, 600, -0.006)
    strokeLine(76, 158, w - 76, 146, dark, 5)

    write('排名', 92, 232, 40, muted, 600, -0.004)
    write('模型', 224, 230, 40, muted, 600, -0.004)
    write('机构', 810, 226, 40, muted, 600, -0.004)
    write('评分', 1295, 222, 42, blue, 700, -0.004)
    strokeLine(80, 256, w - 80, 248, '#858f93', 2)

    const rows: readonly (readonly [string, string, number])[] = [
      ...eraModels,
      [`${company} o1`, company, 1355],
    ]
    rows.forEach(([name, org, score], i) => {
      const y = 318 + i * 72
      const isTop = i === 0
      const isPlayer = i === rows.length - 1
      if (isTop) {
        p.fillStyle = '#c9dbe888'
        p.fillRect(74, y - 46, w - 148, 64)
      } else if (isPlayer) {
        p.fillStyle = '#f0dcd399'
        p.fillRect(74, y - 46, w - 148, 64)
      }
      const accent = isTop || isPlayer ? red : blue
      write(String(i + 1).padStart(2, '0'), 100, y, 40, accent, 700, -0.005)
      write(
        name,
        224,
        y,
        44,
        isTop || isPlayer ? dark : '#26323c',
        isTop || isPlayer ? 720 : 620,
        -0.006,
        560,
      )
      write(org, 810, y - 2, 34, isPlayer ? red : muted, 520, -0.005, 260)
      const barX = 1090
      const barW = Math.max(24, ((score - 1340) / 120) * 180)
      p.fillStyle = isTop || isPlayer ? '#c9563c88' : '#2a6bb566'
      p.fillRect(barX, y - 26, barW, 18)
      write(String(score), 1298, y, 44, accent, 700, -0.005)
      strokeLine(86, y + 20, w - 86, y + 14, '#9aa3a6', 1.5)
    })

    // Red marker goal note at bottom.
    write(`${company}  →  目标：登上顶峰！`, 112, 1088, 56, red, 680, -0.012, w - 220)
    strokeLine(108, 1106, 980, 1090, red, 4)
  })
}

export function researchBoard(wide: boolean) {
  const random = seed(wide ? 97 : 43)
  return tex(wide ? 2360 : 1720, 1240, (p, w, h) => {
    p.fillStyle = '#d1d6cf'
    p.fillRect(0, 0, w, h)
    const cols = wide ? 5 : 4
    for (let i = 0; i < cols * 2; i++) {
      const idx = (i + (wide ? 4 : 0)) % papers.length
      const [id, title, author, date] = papers[idx]!
      p.save()
      p.translate((((i % cols) + 0.5) * w) / cols, i < cols ? 320 : 913)
      p.rotate((random() - 0.5) * 0.17)
      p.scale(wide ? 1.07 : 1, 1)
      p.shadowColor = '#10141977'
      p.shadowOffsetY = 10
      p.shadowBlur = 18
      p.fillStyle = i % 3 ? '#fffff9' : '#fff9eb'
      p.fillRect(-192, -267, 384, 534)
      p.shadowColor = 'transparent'
      p.textAlign = 'center'
      p.font = '15px monospace'
      p.fillStyle = '#535b61'
      p.fillText(`arXiv:${id}   /   ${date}`, 0, -227)
      p.fillStyle = '#172532'
      p.font = 'bold 27px Georgia'
      const lines: string[] = []
      let line = ''
      for (const word of title.split(' ')) {
        if (line.length + word.length > 26) {
          lines.push(line)
          line = ''
        }
        line += (line ? ' ' : '') + word
      }
      lines.push(line)
      lines.forEach((s, j) => {
        p.fillText(s, 0, -182 + j * 30, 340)
      })
      p.font = 'italic 18px Georgia'
      p.fillText(author, 0, -166 + lines.length * 30)
      const accent = ['#e28656', '#519aa1', '#6085ac', '#e1af42'][idx % 4]!
      for (const x of [-160, 8]) {
        for (let row = 0; row < 23; row++) {
          if (row > 5 && row < 16 && x < 0) continue
          const y = -56 + row * 13
          if (row === 4 + idx) {
            p.fillStyle = '#ffdb65'
            p.fillRect(x, y - 3, 147, 11)
          }
          p.fillStyle = '#61636a'
          p.fillRect(x, y, 148 - random() * (row % 5 === 4 ? 89 : 16), 4)
        }
      }
      p.fillStyle = accent
      p.strokeStyle = '#273a5c'
      p.lineWidth = 2
      if (idx % 3 === 0) {
        for (let j = 0; j < 4; j++) {
          p.fillStyle = j % 2 ? accent : '#b3cbd3'
          p.fillRect(-135, 24 + j * 32, 98, 19)
          p.strokeRect(-135, 24 + j * 32, 98, 19)
          if (j < 3) p.fillRect(-88, 43 + j * 32, 4, 13)
        }
      } else if (idx % 3 === 1) {
        for (let k = 0; k < 49; k++) {
          p.globalAlpha = random() * 0.8 + 0.2
          p.fillRect(-145 + (k % 7) * 17, 23 + Math.floor(k / 7) * 17, 15, 15)
        }
        p.globalAlpha = 1
      } else {
        for (let j = 0; j < 6; j++) {
          p.beginPath()
          p.moveTo(-158, 133)
          p.quadraticCurveTo(-155, 5 + j * 19, -17, 30 + j * 16)
          p.stroke()
        }
      }
      if (i % 3 === 1) {
        p.fillStyle = '#efd9a4cc'
        p.fillRect(-66, -286, 132, 48)
      } else {
        p.fillStyle = i % 2 ? '#b43e28' : '#235691'
        p.beginPath()
        p.arc(0, -254, 13, 0, Math.PI * 2)
        p.fill()
      }
      p.restore()
    }
    for (const [x, y, s, color] of [
      [0.26, 0.45, '先跑通！', '#f8d37a'],
      [0.75, 0.64, '显存？', '#99cdba'],
    ] as const) {
      p.save()
      p.translate(w * x, h * y)
      p.rotate(x - 0.41)
      p.shadowColor = '#1d273555'
      p.shadowBlur = 13
      p.fillStyle = color
      p.fillRect(-96, -76, 192, 152)
      p.fillStyle = '#263439'
      p.font = 'bold 39px "Kaiti SC",serif'
      p.fillText(s, -78, 14)
      p.restore()
    }
  })
}
