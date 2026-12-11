import { expect, test } from '@playwright/test'

test('mobile: swiping unlocks the header, no horizontal overflow', async ({ page }) => {
  await page.goto('/')
  const header = page.locator('header')
  await expect(header).toHaveClass(/-translate-y-full/)
  await page.waitForTimeout(500)

  const cdp = await page.context().newCDPSession(page)
  for (let i = 0; i < 4; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 650 }] })
    for (let y = 650; y >= 250; y -= 40) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y }] })
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  await expect(header).toHaveClass(/translate-y-0/, { timeout: 3000 })

  for (const path of ['/', '/en/projects']) {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    expect(overflow, `horizontal overflow on ${path}`).toBe(false)
  }
})
