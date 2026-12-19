import { expect, test } from '@playwright/test'

for (const fallback of [false, true]) {
  test(fallback ? 'forced WebGL 2' : 'automatic backend selection', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    await page.goto(fallback ? '/?backend=webgl' : '/')
    const hasAdapter =
      !fallback && (await page.evaluate(async () => Boolean(await navigator.gpu?.requestAdapter())))
    const canvas = page.locator('canvas')
    await expect(canvas).toHaveAttribute('data-backend', hasAdapter ? 'webgpu' : 'webgl2')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(canvas).toHaveAttribute('width', '390')
    await expect(canvas).toHaveAttribute('height', '844')
    expect(errors).toEqual([])
  })
}
