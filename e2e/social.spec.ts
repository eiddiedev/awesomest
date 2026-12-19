import { expect, type Page, test } from '@playwright/test'

const control = (page: Page, action: string) => page.locator(`[data-xp="${action}"]`).first()
const click = (page: Page, action: string) => control(page, action).click()

test('36F X opens real conversations and keeps player actions across handset sessions', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/?backend=webgl&quality=low')
  await expect(page.locator('#boot')).toBeHidden({ timeout: 30_000 })
  await page.keyboard.press('x')
  const phone = page.locator('.xp-phone')
  await expect(phone).toBeVisible()
  const post = page.locator('.xp-post').first()
  await expect(post).toContainText('@thsottix')
  const translation = post.locator('.xp-copy[lang=en] > .xp-zh[lang=zh-CN]')
  await expect(translation).toBeVisible()
  await expect(translation).toContainText('重置')
  await expect(phone.getByRole('button', { name: /翻译|译文/ })).toHaveCount(0)
  expect(
    await translation.evaluate((element) => {
      const english = getComputedStyle(element.parentElement!)
      const chinese = getComputedStyle(element)
      return (
        chinese.display === 'block' &&
        chinese.fontSize === english.fontSize &&
        chinese.color === english.color &&
        chinese.lineHeight === english.lineHeight
      )
    }),
  ).toBe(true)
  await click(page, 'likes:reset-1')
  await expect(control(page, 'likes:reset-1')).toHaveClass(/xp-hot/)
  await click(page, 'books:reset-1')
  await click(page, 'reposts:reset-1')
  await click(page, 'repost:reset-1')
  await expect(control(page, 'reposts:reset-1')).toHaveClass(/xp-shared/)
  await click(page, 'reply:reset-1')
  await page.getByRole('textbox').fill('什么时候重置？')
  await click(page, 'publish')
  await expect(page.locator('.xp-scroller')).toContainText('什么时候重置？')
  await expect(page.locator('.xp-notice')).toContainText('Tibo 回复了你')
  await page.locator('.xp-notice button').click()
  await expect(page.locator('.xp-detail')).toContainText('@thsottix')
  await expect(page.locator('.xp-detail .xp-zh')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('.xp-detail')).toContainText('Reset Codex')
  await page.keyboard.press('Escape')
  await click(page, 'nav:bell')
  await expect(phone).toContainText('回复了你')
  await click(page, 'nav:home')
  await click(page, 'share:reset-1')
  await click(page, 'dmshare:tip')
  await expect(page.locator('.xp-thread .xp-quote')).toContainText('Reset Codex')
  await page.getByLabel('私信内容').fill('什么时候？')
  await click(page, 'send')
  await expect(page.locator('.xp-thread .xp-mine')).toHaveCount(2)
  await expect(page.locator('.xp-dm-zh').last()).toContainText('@potetoy')
  await click(page, 'close')
  await expect(phone).toHaveCount(0)
  await page.keyboard.press('x')
  await click(page, 'menu')
  await click(page, 'books')
  await expect(control(page, 'likes:reset-1')).toHaveClass(/xp-hot/)
  await click(page, 'books:reset-1')
  await expect(phone).toContainText('收藏帖子，稍后阅读')
  expect(errors).toEqual([])
})

test('mobile X has a bilingual directory, functional feed, polls, quotes and financing', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/?backend=webgl&quality=low&mode=x')
  const phone = page.locator('.xp-phone')
  await expect(phone).toBeVisible({ timeout: 30000 })
  const overflow = await page
    .locator('.xp-post')
    .evaluateAll((rows) =>
      rows.filter((p) => p.scrollWidth > p.clientWidth).map((p) => p.getAttribute('data-xp')),
    )
  expect(overflow).toEqual([])
  await click(page, 'tab:2')
  await expect(page.locator('.xp-post')).toHaveCount(6)
  await expect(page.locator('.xp-post .xp-zh')).toHaveCount(6)
  await click(page, 'nav:search')
  await click(page, 'tab:1')
  await expect(phone).toContainText('@kimmonist')
  await click(page, 'tab:2')
  await expect(phone).toContainText('@j4kdev')
  await page.getByLabel('搜索 X').fill('@elonmusk')
  await expect(phone.locator('.xp-cell .xp-user').first()).toHaveText('@elonmars')
  await page.getByLabel('搜索 X').fill('马斯克')
  await click(page, 'follow:elon')
  await click(page, 'nav:home')
  await click(page, 'tab:1')
  await expect(page.locator('.xp-post')).not.toHaveCount(0)
  await expect(phone).toContainText('@elonmars')
  await click(page, 'tab:0')
  await click(page, 'image:comparison-1')
  const closeImage = page.getByLabel('关闭图片')
  await expect(closeImage.locator('svg')).not.toHaveCSS('stroke', 'none')
  await closeImage.click()
  await click(page, 'image:demo-1:0')
  await page.getByLabel('切换图片').click()
  await expect(page.locator('.xp-preview img')).toHaveAttribute('alt', '工位与桌面手机')
  await page.keyboard.press('Escape')
  await click(page, 'vote:poll-1:1')
  await expect(page.locator('.xp-voted')).toContainText('降价')
  await click(page, 'refresh')
  await expect(page.locator('.xp-post').first()).toContainText('@potetoy')
  await expect(page.locator('.xp-voted')).toContainText('降价')
  await click(page, 'reposts:reset-1')
  await click(page, 'quote:reset-1')
  const draft = '测一下 <img src=x> #重置'
  await page.getByRole('textbox').fill(draft)
  await click(page, 'publish')
  await expect(page.locator('.xp-post').first()).toContainText(draft)
  const quotedPost = page.locator('.xp-post').first()
  await expect(quotedPost.locator('.xp-avatar > img')).toHaveCount(2)
  await expect(quotedPost.locator('.xp-copy img')).toHaveCount(0)
  await expect(page.locator('.xp-quote').first()).toContainText('Reset Codex')
  await expect(quotedPost.locator('.xp-quote .xp-zh')).toContainText('重置')
  await click(page, 'compose')
  await click(page, 'offer:65')
  await click(page, 'publish')
  await expect(phone).toContainText('资金已到账')
  await expect(page.locator('.xp-context').first()).toContainText('置顶')
  await click(page, 'compose')
  await expect(phone).toContainText('已承诺智能指数至少达到 65 分')
  await expect(page.locator('[data-xp^="offer:"]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test.describe('touch gestures and profile art', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('home swipes, pull-to-refresh and profile pictures work with reduced motion', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/?mode=x&backend=webgl&quality=low')
    const tabs = page.locator('.xp-selected')
    await expect(tabs).toHaveText('为你推荐', { timeout: 30000 })
    const cdp = await page.context().newCDPSession(page)
    const swipe = async (x: number, y: number, dx: number, dy: number) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      for (let step = 1; step <= 6; step++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + (dx * step) / 6, y: y + (dy * step) / 6 }],
        })
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    await swipe(300, 310, -180, 0)
    await expect(tabs).toHaveText('正在关注')
    await swipe(80, 310, 180, 0)
    await expect(tabs).toHaveText('为你推荐')
    await swipe(167, 265, 0, 180)
    await expect(page.locator('.xp-post').first()).toContainText('@potetoy')
    await cdp.detach()

    // Every portrait displayed in the feed is a bundled, decodable asset.
    const pictures = page.locator('.xp-avatar img')
    await pictures.evaluateAll((images) =>
      Promise.all(images.map((img) => (img as HTMLImageElement).decode())),
    )
    const first = control(page, 'profile:poteto')
    const source = await first.locator('img').getAttribute('src')
    expect(source).toBeTruthy()
    await first.tap()
    await control(page, 'portrait:poteto').tap()
    const preview = page.getByRole('dialog', { name: '图片预览' })
    await expect(preview).toContainText('@potetoy')
    await expect(preview.locator('img')).toHaveAttribute('src', source!)
    await expect(preview).toHaveCSS('animation-name', 'none')
    await page.getByLabel('关闭图片').tap()
    await expect(preview).toHaveCount(0)
    await expect(page.locator('.xp-profile')).toBeVisible()
  })
})
