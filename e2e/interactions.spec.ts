import { expect, test } from '@playwright/test'

test.describe('creative interactions (desktop)', () => {
  test('page transition: triangles close, page changes, triangles open', async ({ page }) => {
    await page.goto('/projects')
    await page.waitForTimeout(500)
    const rt = page.locator('.rt')
    await page.locator('main ul li a').first().click()
    await expect(rt).toHaveAttribute('data-state', 'cover')
    const duration = await page.locator('.rt-tri--top').evaluate((el) => getComputedStyle(el).animationDuration)
    expect(duration).toBe('0.56s')
    await expect(page).toHaveURL(/\/projects\/.+/, { timeout: 15_000 })
    await expect(rt).toHaveAttribute('data-state', 'reveal')
    await expect(rt).toHaveAttribute('data-state', 'idle', { timeout: 5_000 })
  })

  test('custom cursor recovers after hovering the skills', async ({ page }) => {
    await page.goto('/#contact')
    await page.locator('#skills-title').evaluate((el) => el.closest('section')!.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(800)
    const html = page.locator('html')

    const chip = page.locator('li[data-cursor="skill"]', { hasText: 'React' }).first()
    const box = (await chip.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 })
    await expect(html).toHaveAttribute('data-cursor-mode', 'skill')

    await page.mouse.move(1420, 450, { steps: 8 })
    await expect(html).toHaveAttribute('data-cursor-mode', 'default')
    await expect(page.locator('.cc-dot')).toHaveCSS('opacity', '1')
  })
  test('3D head is rendered without any click, 5 quick clicks unlock the disco mode', async ({ page }) => {
    await page.goto('/#contact')
    await page.locator('#skills-title').evaluate((el) => el.closest('section')!.scrollIntoView({ block: 'center' }))
    const head = page.locator('canvas[role="button"]')
    await expect(head).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(2500)

    const shot = await head.screenshot()
    expect(shot.length).toBeGreaterThan(8_000)

    await head.click()
    await expect(page.locator('.head-bubble')).toHaveCount(0)
    for (let i = 0; i < 5; i++) await head.click({ delay: 20 })
    await expect(page.locator('.head-bubble')).toContainText('Disco')
  })
  test('custom cursor stays exactly centred on the pointer (hover, click, 3D head, project card)', async ({ page }) => {
    const offset = (x: number, y: number) =>
      page.evaluate(([px, py]) => {
        const centre = (sel: string) => {
          const r = document.querySelector(sel)!.getBoundingClientRect()
          return { dx: +(r.left + r.width / 2 - px).toFixed(2), dy: +(r.top + r.height / 2 - py).toFixed(2) }
        }
        return { frame: centre('.cc-frame'), dot: centre('.cc-dot'), mode: document.documentElement.dataset.cursorMode }
      }, [x, y])
    const expectCentred = async (x: number, y: number, label: string) => {
      await expect
        .poll(
          async () => {
            const o = await offset(x, y)
            return Math.max(Math.abs(o.frame.dx), Math.abs(o.frame.dy), Math.abs(o.dot.dx), Math.abs(o.dot.dy))
          },
          { message: label, timeout: 3000 }
        )
        .toBeLessThan(0.5)
    }

    await page.goto('/#contact')
    await expect(page.locator('html')).toHaveClass(/has-custom-cursor/)
    await page.mouse.move(1300, 700, { steps: 5 })
    await expectCentred(1300, 700, 'default')
    await page.mouse.down()
    await expectCentred(1300, 700, 'mouse down')
    await page.mouse.up()

    await page.locator('#skills-title').evaluate((el) => el.closest('section')!.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await page.waitForTimeout(300)
    const head = (await page.locator('canvas[role="button"]').boundingBox())!
    const hx = Math.round(head.x + head.width / 2)
    const hy = Math.round(head.y + head.height / 2)
    await page.mouse.move(hx, hy, { steps: 5 })
    await expect(page.locator('html')).toHaveAttribute('data-cursor-mode', 'link')
    await expectCentred(hx, hy, 'over head')
    await page.mouse.down()
    await expectCentred(hx, hy, 'clicking head')
    await page.mouse.up()

    await page.goto('/projects')
    await expect(page.locator('html')).toHaveClass(/has-custom-cursor/)
    const card = (await page.locator('main ul li a').first().boundingBox())!
    const cx = Math.round(card.x + card.width / 2)
    const cy = Math.round(card.y + 120)
    await page.mouse.move(cx, cy, { steps: 5 })
    await expectCentred(cx, cy, 'project card')
  })
})
