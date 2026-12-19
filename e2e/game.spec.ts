import { expect, test } from '@playwright/test'

function collectErrors(page: import('@playwright/test').Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

async function sampleCanvasRegionLuma(
  page: import('@playwright/test').Page,
  region: readonly [number, number, number, number],
): Promise<{ avgLuma: number; litRatio: number }> {
  const png = await page.locator('canvas#world').screenshot()
  return page.evaluate(
    async ({ base64, rect }) => {
      const img = new Image()
      img.src = `data:image/png;base64,${base64}`
      await img.decode()
      const offscreen = document.createElement('canvas')
      offscreen.width = img.width
      offscreen.height = img.height
      const ctx = offscreen.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      const [x0, y0, x1, y1] = rect
      const sx = Math.floor(x0 * offscreen.width)
      const sy = Math.floor(y0 * offscreen.height)
      const sw = Math.max(1, Math.floor((x1 - x0) * offscreen.width))
      const sh = Math.max(1, Math.floor((y1 - y0) * offscreen.height))
      const { data } = ctx.getImageData(sx, sy, sw, sh)
      let sum = 0
      let lit = 0
      const pixels = sw * sh
      for (let i = 0; i < data.length; i += 4) {
        const luma = (data[i]! + data[i + 1]! + data[i + 2]!) / 3
        sum += luma
        if (luma > 35) lit++
      }
      return { avgLuma: sum / pixels, litRatio: lit / pixels }
    },
    { base64: png.toString('base64'), rect: region },
  )
}

test('新游戏先命名，横竖屏切换保留输入，空白和超长名称不能开局', async ({ page }) => {
  await page.goto('/')
  const name = page.getByRole('textbox', { name: '公司名称' })
  const create = page.getByRole('button', { name: '创立公司' })
  await expect(name).toHaveValue('')
  await expect(create).toBeDisabled()
  await name.fill('　 \u200b')
  await name.press('Enter')
  await expect(create).toBeDisabled()
  await name.fill('星'.repeat(17))
  await expect(create).toBeDisabled()
  await name.fill('星'.repeat(16))
  await expect(create).toBeEnabled()
  await name.fill('WASD')
  await name.press('Escape')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.locator('#landscape')).toBeVisible()
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(name).toHaveValue('WASD')
  await expect(create).toBeInViewport()
  await expect(page.locator('#hud button')).toHaveCount(0)
  await expect(page.locator('#world')).not.toHaveAttribute('data-backend')
})

test('开场旁白与画面同步，旋转暂停，片尾揭晓公司名后自动进入总部', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/?backend=webgl')
  await page.getByRole('textbox', { name: '公司名称' }).fill(' 北极光 & AI ')
  await page.getByRole('button', { name: '创立公司' }).click()
  const film = page.locator('#prologue')
  const audio = film.locator('audio')
  await expect(film).toContainText('CloseAI 总部')
  await expect(film.locator('p')).toContainText('2024 年')
  await expect(page.locator('#hud button')).toHaveCount(0)
  await film.getByRole('button', { name: '静音' }).click()
  await expect(audio).toHaveJSProperty('muted', true)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(audio).toHaveJSProperty('paused', true)
  await page.setViewportSize({ width: 844, height: 390 })
  await expect(audio).toHaveJSProperty('paused', false)

  for (const [time, line] of [
    [8, '让每个人都能用上我们的模型'],
    [21, '我辞职'],
    [34, '第一次训练'],
    [42, '谁都能下载'],
    [55, '公司满一岁'],
    [63, '2025 年 6 月'],
  ] as const) {
    await audio.evaluate((track: HTMLAudioElement, second) => {
      track.currentTime = second
    }, time)
    await expect(film).toContainText(line)
  }
  await expect(film.locator('strong')).toHaveText('北极光 & AI')
  await expect(film.locator('strong')).toBeVisible()
  await expect(film).toHaveCount(0)
  await expect(page.locator('body')).toHaveAttribute('data-floor', '36F')
  expect(errors).toEqual([])
})

for (const forceWebGL of [false, true]) {
  test(
    forceWebGL
      ? 'forced WebGL 2 fallback loads 36F HQ cleanly'
      : 'automatic WebGPU/WebGL 2 backend loads 36F HQ cleanly',
    async ({ page }) => {
      const errors = collectErrors(page)
      await page.goto(forceWebGL ? '/?backend=webgl' : '/')
      await page.getByRole('textbox', { name: '公司名称' }).fill('星海科技')
      await page.getByRole('button', { name: '创立公司' }).click()
      await page.getByRole('button', { name: '跳过剧情' }).click()

      await expect(page.locator('#boot')).toBeHidden({ timeout: 30_000 })
      const canvas = page.locator('canvas#world')
      const hasAdapter =
        !forceWebGL &&
        (await page.evaluate(async () => {
          const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } })
            .gpu
          return Boolean(await gpu?.requestAdapter())
        }))

      await expect(canvas).toHaveAttribute('data-backend', hasAdapter ? 'webgpu' : 'webgl2')
      await expect(page.locator('body')).toHaveAttribute('data-floor', '36F')

      // Verify PBR interior lighting is rendered (guard against NaN light / pitch-black regression).
      await expect
        .poll(async () => (await sampleCanvasRegionLuma(page, [0, 0.62, 1, 0.92])).avgLuma, {
          timeout: 10_000,
        })
        .toBeGreaterThan(40)
      const interior = await sampleCanvasRegionLuma(page, [0, 0.62, 1, 0.92])
      expect(interior.litRatio).toBeGreaterThan(0.5)

      await page.setViewportSize({ width: 390, height: 844 })
      await expect
        .poll(async () => Number(await canvas.getAttribute('width')))
        .toBeGreaterThanOrEqual(390)
      expect(errors).toEqual([])
    },
  )
}

test('开业月的纸条和论文可读，电脑按月扣租，十个月后破产', async ({ page }) => {
  const errors = collectErrors(page)
  // Old bookmarks and the former shortcut must leave the player in the office.
  await page.goto('/?backend=webgl&debug=1&mode=rush#rush')
  const name = page.getByRole('textbox', { name: '公司名称' })
  await name.fill('  星海 & <AI>  ')
  await name.press('Enter')
  await expect(page).toHaveTitle('星海 & <AI> · 震惊瘫坐模拟器')
  await expect(page.locator('#prologue')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#boot')).toBeHidden({ timeout: 30_000 })

  await expect(page.locator('body')).toHaveAttribute('data-floor', '36F')
  await expect(page.locator('#hud')).toBeVisible()
  await expect(page.locator('#hud [data-id="rush"]')).toHaveCount(0)
  await page.keyboard.press('q')
  await expect(page.locator('body')).toHaveAttribute('data-mode', 'walk')
  await expect(page.locator('#surface')).toBeHidden()

  // Debug HUD is visible and reports live stats
  const debugHud = page.locator('#debug-hud')
  await expect(debugHud).toBeVisible()
  await expect(debugHud).toContainText('ENGINE DEBUG')

  const hud = page.locator('#hud')
  const date = hud.locator('time')
  await expect(date).toHaveAttribute('datetime', '2025-06-01')
  await expect(hud).toContainText('星海 & <AI>')
  await expect(hud).not.toContainText(/电梯|前沿日报|坐到工位/)
  await expect(hud.locator('[data-id="mute"], [data-id="hide"], [data-id="lift"]')).toHaveCount(0)
  for (const key of ['n', 'h', 'm']) await page.keyboard.press(key)
  await expect(hud).toBeVisible()
  await expect(page.locator('#surface')).toBeHidden()
  await page.mouse.click(390, 310)
  await expect(page.locator('.papers-list a')).toHaveCount(8)
  await expect(page.getByRole('link', { name: /Attention Is All You Need/ })).toHaveAttribute(
    'href',
    'https://arxiv.org/abs/1706.03762',
  )
  await page.keyboard.press('Escape')
  // The monitor is interactive from the starting camera as well.
  await page.mouse.click(785, 364)
  await expect(page.locator('.launchers button')).toHaveText(['财务', '邮件', '科研', '地图'])
  await page.getByRole('button', { name: '邮件' }).click()
  await expect(page.locator('.app-window')).toContainText('星海 & <AI>')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '科研' }).click()
  await expect(page.getByRole('heading', { name: '大语言模型科技树' })).toBeVisible()
  await expect(page.getByRole('button', { name: /自注意力机制/ })).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '财务' }).click()
  await expect(page.locator('.balance')).toHaveText('$1,000,000')
  await expect(page.locator('.ledger-line b')).toHaveText(['$10 万', '$0', '$0', '$10 万'])
  await page.keyboard.down('e')
  await page.keyboard.down('e')
  await page.keyboard.up('e')
  await expect(page.locator('.balance')).toHaveText('$900,000')
  await expect(page.locator('.workstation time')).toHaveText('2025 年 7 月')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(date).toHaveAttribute('datetime', '2025-07-01')
  await page.keyboard.press('c')
  await expect(page.locator('.launchers')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: /下个月/ }).click()
  await expect(date).toHaveAttribute('datetime', '2025-08-01')
  for (let i = 0; i < 8; i++) await page.keyboard.press('e')
  await page.keyboard.press('Escape')
  await page.keyboard.press('e')
  await expect(page.getByRole('alert')).toContainText('2026 年 4 月')
  await expect(page.getByRole('alert')).toContainText('破产')
  await page.getByRole('button', { name: '重新开始' }).click()
  await expect(name).toHaveValue('')
  expect(errors).toEqual([])
})

test('F 打开和收起手机，输入不触发游戏快捷键，跨月保留帖子', async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto('/?backend=webgl')
  await page.getByRole('textbox', { name: '公司名称' }).fill('星海 & AI')
  await page.getByRole('button', { name: '创立公司' }).click()
  await page.getByRole('button', { name: '跳过剧情' }).click()
  await expect(page.locator('#boot')).toBeHidden({ timeout: 30000 })

  const phone = page.getByRole('dialog', { name: '手机 · X' })
  await page.keyboard.down('f')
  await page.keyboard.down('f')
  await page.keyboard.up('f')
  await expect(phone).toBeVisible()
  await expect(phone).toContainText('2025 年 6 月')
  await expect(phone).toContainText('星海 & AI')
  await phone.getByRole('button', { name: '发布新帖' }).click()
  const draft = phone.getByRole('textbox')
  await draft.pressSequentially('coffee')
  await expect(draft).toHaveValue('coffee')
  await phone.getByRole('button', { name: '发帖', exact: true }).click()
  await page.keyboard.press('f')
  await expect(phone).toHaveCount(0)
  await expect(page.locator('#hud time')).toHaveAttribute('datetime', '2025-06-01')

  await page.keyboard.press('e')
  await page.getByRole('button', { name: '打开手机' }).click()
  await expect(phone).toContainText('coffee')
  await phone.getByRole('button', { name: 'Grok' }).click()
  await expect(phone).toContainText('2025 年 7 月')
  await expect(phone).toContainText('$90 万')
  await phone.getByRole('button', { name: '查看公司财务' }).click()
  await expect(page.locator('.balance')).toHaveText('$900,000')
  await page.keyboard.press('f')
  await expect(phone).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Shift+f')
  await expect(phone).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#hud')).toBeVisible()
  expect(errors).toEqual([])
})
