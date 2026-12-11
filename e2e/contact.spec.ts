import { expect, test } from '@playwright/test'

test.describe('contact form', () => {
  test('client-side validation', async ({ page }) => {
    await page.goto('/en#contact')
    await page.locator('#contact').scrollIntoViewIfNeeded()
    await page.locator('.cf-send-btn').click()
    await expect(page.getByText('At least 2 characters')).toBeVisible()
    await expect(page.getByText('Invalid email address')).toBeVisible()
    await expect(page.getByText('At least 10 characters')).toBeVisible()
  })

  test('successful submission (API mocked, no email sent)', async ({ page }) => {
    let payload: Record<string, unknown> | null = null
    await page.route('**/api/contact', async (route) => {
      payload = route.request().postDataJSON()
      await route.fulfill({ json: { ok: true } })
    })
    await page.goto('/#contact')
    await page.locator('#contact').scrollIntoViewIfNeeded()
    await page.fill('#name', 'Testeur')
    await page.fill('#email', 'test@example.com')
    await page.fill('#message', 'Bonjour, ceci est un message de test.')
    await page.locator('.cf-send-btn').click()
    await expect(page.getByText('ENVOYÉ ✓')).toBeVisible()
    expect(payload).toMatchObject({ name: 'Testeur', email: 'test@example.com', locale: 'fr' })
  })

  test('API validates input and ignores bots', async ({ request }) => {
    const invalid = await request.post('/api/contact', { data: { name: 'a', email: 'nope', message: 'short' } })
    expect(invalid.status()).toBe(400)
    expect((await invalid.json()).fields).toEqual(expect.arrayContaining(['name', 'email', 'message']))

    const bot = await request.post('/api/contact', {
      data: { name: 'Bot', email: 'bot@example.com', message: 'Buy cheap stuff now!!!', website: 'http://spam' },
    })
    expect(bot.status()).toBe(200)
  })
})
