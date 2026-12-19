import { expect, test } from '@playwright/test'

function collectErrors(page: import('@playwright/test').Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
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

      await page.setViewportSize({ width: 390, height: 844 })
      await expect
        .poll(async () => Number(await canvas.getAttribute('width')))
        .toBeGreaterThanOrEqual(390)
      expect(errors).toEqual([])
    },
  )
}

test('36F core overlays (Impact, Frontier, Rush) and Debug HUD work without runtime errors', async ({
  page,
}) => {
  const errors = collectErrors(page)
  await page.goto('/?backend=webgl&debug=1')
  await expect(page.locator('#boot')).toBeHidden({ timeout: 30_000 })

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

  // Enter Rush Mode via shortcut Q and start playing on 36F
  await page.keyboard.press('q')
  await expect(page.locator('.rs[data-phase="home"]')).toBeVisible()
  await page.locator('[data-r="start"]').click()
  await expect(page.locator('.rs[data-phase="walk"]')).toBeVisible()
  await expect(page.locator('.rs[data-floor="36F"]')).toBeVisible()
  await page.locator('[data-r="pause"]').click()
  await page.locator('[data-r="quit"]').click()
  await page.locator('[data-r="exit"]').click()
  await expect(page.locator('#surface')).toBeHidden()

  // Jump across all 4 floors via Debug HUD to ensure every TSL shader compiles cleanly
  for (const floor of ['32F', '8F', 'B3', '36F']) {
    await debugHud.locator('button', { hasText: new RegExp(`^${floor}$`) }).click()
    await expect(page.locator('body')).toHaveAttribute('data-floor', floor)
    await page.waitForTimeout(250)
  }

  expect(errors).toEqual([])
})
