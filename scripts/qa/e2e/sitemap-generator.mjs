// Sitemap generator offline: a base URL plus the default path becomes valid XML with escaping.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/sitemap-generator`);
    await goOffline(context, page);
    await page
        .getByPlaceholder(/https:\/\/example\.com/)
        .first()
        .fill('https://example.com');
    const text = await page.locator('body').innerText();
    check('urlset root with namespace', text.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
    check('absolute loc from base URL', text.includes('<loc>https://example.com/</loc>'));
};
