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

for (const forceWebGL of [false, true]) {
  test(
    forceWebGL
      ? 'forced WebGL 2 fallback loads 36F HQ cleanly'
      : 'automatic WebGPU/WebGL 2 backend loads 36F HQ cleanly',
    async ({ page }) => {
      const errors = collectErrors(page)
      await page.goto(forceWebGL ? '/?backend=webgl' : '/')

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

test('36F opens directly and supports Impact, Frontier and all four floors', async ({ page }) => {
  const errors = collectErrors(page)
  // Old bookmarks and the former shortcut must leave the player in the office.
  await page.goto('/?backend=webgl&debug=1&mode=rush#rush')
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

  // Open Frontier Press overlay via shortcut N
  await page.keyboard.press('n')
  await expect(page.locator('#surface')).toBeVisible()
  await expect(page.locator('#surface')).toContainText('前沿日报')
  await page.keyboard.press('Escape')
  await expect(page.locator('#surface')).toBeHidden()

  // Open Impact Simulator via shortcut I
  await page.keyboard.press('i')
  await expect(page.locator('#surface')).toBeVisible()
  await expect(page.locator('#surface')).toContainText('瘫坐指数')
  await page.keyboard.press('Escape')
  await expect(page.locator('#surface')).toBeHidden()

  // Jump across all 4 floors via Debug HUD to ensure every TSL shader compiles cleanly
  for (const floor of ['32F', '8F', 'B3', '36F']) {
    await debugHud.locator('button', { hasText: new RegExp(`^${floor}$`) }).click()
    await expect(page.locator('body')).toHaveAttribute('data-floor', floor)
    if (floor === '8F') {
      await page.locator('#hud [data-id="guide"]').click()
      await page.locator('#hud [data-id="play"]').click()
      await expect(page.locator('#film')).toContainText('现场彩排')
      await page.keyboard.press('Escape')
      await expect(page.locator('#film')).toBeHidden()
      await expect(page.locator('#hud')).toBeVisible()
    }
    await page.waitForTimeout(250)
  }

  expect(errors).toEqual([])
})
