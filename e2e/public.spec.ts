import { expect, test } from '@playwright/test'

test.describe('public site', () => {
  test('home in French by default, unlocked with the keyboard', async ({ page }) => {
    await page.goto('/')
    await expect(page).toHaveTitle(/Développeur & Géomatique/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Mathys')

    const header = page.locator('header')
    await expect(header).toHaveClass(/-translate-y-full/)
    await page.waitForTimeout(500)
    for (let i = 0; i < 4; i++) await page.keyboard.press('PageDown')
    await expect(header).toHaveClass(/translate-y-0/, { timeout: 3000 })
  })

  test('English version and language switch', async ({ page }) => {
    await page.goto('/en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page).toHaveTitle(/Developer & Geomatics/)

    await page.goto('/en/projects')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('PROJECTS')
    await page.getByRole('link', { name: 'Version française' }).click()
    await expect(page).toHaveURL(/\/projects$/)
    await expect(page).not.toHaveURL(/\/en\//)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('PROJETS')
  })

  test('/fr/* redirects to the canonical un-prefixed URL', async ({ page }) => {
    const response = await page.goto('/fr/projects')
    expect(response?.url()).toMatch(/\/projects$/)
    expect(new URL(response!.url()).pathname).toBe('/projects')
  })

  test('projects list → project page → next project', async ({ page }) => {
    await page.goto('/projects')
    const cards = page.locator('main ul li a')
    await expect(cards.first()).toBeVisible()
    const firstTitle = (await cards.first().locator('h2').textContent())?.trim()
    await cards.first().click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(firstTitle!, { timeout: 10_000 })

    const next = page.getByRole('link', { name: /^Suivant : / })
    if (await next.count()) {
      const before = page.url()
      await next.click()
      await expect(page).not.toHaveURL(before, { timeout: 10_000 })
    }
  })

  test('category filter', async ({ page }) => {
    await page.goto('/projects')
    const all = await page.locator('main ul li').count()
    await page.getByRole('button', { name: 'Professionnel' }).click()
    await expect(page.getByRole('button', { name: 'Professionnel' })).toHaveAttribute('aria-pressed', 'true')
    expect(await page.locator('main ul li').count()).toBeLessThanOrEqual(all)
  })

  test('unknown pages return a localized 404', async ({ page }) => {
    const fr = await page.goto('/this-page-does-not-exist')
    expect(fr?.status()).toBe(404)
    await expect(page.getByText('Cette page n’existe pas')).toBeVisible()

    const en = await page.goto('/en/projects/nope-nope')
    expect(en?.status()).toBe(404)
    await expect(page.getByText('This page doesn’t exist')).toBeVisible()
  })

  test('gallery lightbox opens and closes with the keyboard', async ({ page }) => {
    await page.goto('/projects')
    const links = await page.locator('main ul li a').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname))
    for (const path of links) {
      await page.goto(path)
      const thumb = page.locator('section[aria-labelledby="gallery-title"] button').first()
      if (!(await thumb.count())) continue
      await thumb.click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toHaveCount(0)
      return
    }
    test.skip(true, 'no project with images')
  })
})
