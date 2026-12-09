import { expect, test, type Page } from '@playwright/test'

const email = process.env.E2E_ADMIN_EMAIL
const password = process.env.E2E_ADMIN_PASSWORD
const allowWrites = process.env.E2E_ALLOW_WRITES === 'true'

async function login(page: Page) {
  await page.goto('/admin/login')
  await page.fill('#email', email!)
  await page.fill('#password', password!)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page.getByRole('heading', { name: 'Projets', level: 1 })).toBeVisible()
}

test.describe('admin', () => {
  test('admin pages and write APIs require a session', async ({ page, request }) => {
    await page.goto('/admin/dashboard')
    await expect(page).toHaveURL(/\/admin\/login$/)

    expect((await request.post('/api/projects', { data: {} })).status()).toBe(401)
    expect((await request.delete('/api/projects/1')).status()).toBe(401)
    expect((await request.post('/api/projects/reorder', { data: { ids: [1] } })).status()).toBe(401)
    expect((await request.post('/api/admin/upload-signature')).status()).toBe(401)
  })

  test('wrong password is rejected', async ({ page }) => {
    await page.goto('/admin/login')
    await page.fill('#email', 'nobody@example.com')
    await page.fill('#password', 'wrong-password')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page.getByRole('alert')).toBeVisible()
  })

  test('draft → publish → delete a project', async ({ page }) => {
    test.skip(!email || !password || !allowWrites, 'needs E2E_ADMIN_EMAIL/PASSWORD and E2E_ALLOW_WRITES=true (test database only)')
    const slug = `e2e-${Date.now()}`

    await login(page)
    await page.getByRole('link', { name: '+ Nouveau projet' }).click()
    await page.fill('#title', 'E2E project')
    await page.fill('#slug', slug)
    await page.getByText('○ Brouillon').click()
    await page.locator('#description').click()
    await page.keyboard.type('Created by an end-to-end test.')
    await page.getByRole('button', { name: 'Ajouter le projet' }).click()
    await expect(page.getByRole('heading', { name: 'Projets', level: 1 })).toBeVisible()
    await expect(page.locator('li', { hasText: 'E2E project' }).getByText('Brouillon')).toBeVisible()

    expect((await page.request.get(`/projects/${slug}`)).status()).toBe(404)

    await page.locator('li', { hasText: 'E2E project' }).getByRole('link', { name: 'Modifier' }).click()
    await page.getByText('● Publié').click()
    await page.getByRole('button', { name: 'Sauvegarder' }).click()
    await expect(page.getByRole('heading', { name: 'Projets', level: 1 })).toBeVisible()
    await expect.poll(async () => (await page.request.get(`/projects/${slug}`)).status(), { timeout: 15_000 }).toBe(200)

    page.once('dialog', (d) => d.accept())
    await page.locator('li', { hasText: 'E2E project' }).getByRole('button', { name: 'Supprimer' }).click()
    await expect(page.locator('li', { hasText: 'E2E project' })).toHaveCount(0)
  })
})
