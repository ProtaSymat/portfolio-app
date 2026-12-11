import { expect, test } from '@playwright/test'

test.describe('SEO', () => {
  test('canonical, hreflang and JSON-LD on a project page', async ({ page, request }) => {
    const list = await request.get('/api/projects')
    const projects = (await list.json()) as { slug: string }[]
    test.skip(projects.length === 0, 'no project')
    const slug = projects[0].slug

    await page.goto(`/en/projects/${slug}`)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`/en/projects/${slug}$`))
    await expect(page.locator('link[rel="alternate"][hreflang="fr"]')).toHaveAttribute('href', new RegExp(`[^n]/projects/${slug}$`))
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1)

    const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
    const types = blocks.flatMap((b) => (JSON.parse(b)['@graph'] as { '@type': string }[]).map((n) => n['@type']))
    expect(types).toEqual(expect.arrayContaining(['WebPage', 'BreadcrumbList', 'Person']))
  })

  test('sitemap lists both languages, robots blocks the admin', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain('/en/projects</loc>')
    expect(sitemap).toContain('hreflang="en"')
    const robots = await (await request.get('/robots.txt')).text()
    expect(robots).toContain('Disallow: /admin')
  })

  test('security headers', async ({ request }) => {
    const res = await request.get('/')
    expect(res.headers()['content-security-policy']).toContain("frame-ancestors 'self'")
    expect(res.headers()['x-content-type-options']).toBe('nosniff')
  })
})
