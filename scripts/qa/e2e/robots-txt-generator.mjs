// Robots.txt generator offline: the default rule renders as real robots.txt text.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/robots-txt-generator`);
    await goOffline(context, page);
    await page.waitForTimeout(500);
    const text = await page.locator('body').innerText();
    check('outputs a User-agent group offline', /User-agent: \*\s+Allow: \//.test(text));
};
