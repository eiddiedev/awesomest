import { expect, test } from '@playwright/test'

for (const fallback of [false, true]) {
  test(
    fallback ? 'WebGL 2 • touch controls' : 'default backend • keyboard controls',
    async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      if (fallback) await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(fallback ? '/?backend=webgl' : '/')
      const hasAdapter =
        !fallback &&
        (await page.evaluate(async () => Boolean(await navigator.gpu?.requestAdapter())))
      await expect(page.locator('#backend')).toHaveText(hasAdapter ? 'WebGPU' : 'WebGL 2')
      const score = page.locator('#score')
      await expect(score).toHaveText('0 / 5')
      if (fallback) {
        await page.getByRole('button', { name: '前' }).hover()
        await page.mouse.down()
      } else await page.keyboard.down('w')
      await expect(score).toHaveText('1 / 5')
      if (fallback) await page.mouse.up()
      else await page.keyboard.up('w')
      await page.getByRole('button', { name: '重新开始' }).click()
      await expect(score).toHaveText('0 / 5')
      await expect(page.locator('#status')).toBeHidden()
      expect(errors).toEqual([])
    },
  )
}
