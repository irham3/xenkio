// Robots.txt generator offline: the default rule renders as real robots.txt text.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/robots-txt-generator`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    await page.waitForTimeout(500);
    const text = await page.locator('body').innerText();
    check('outputs a User-agent group offline', /User-agent: \*\s+Allow: \//.test(text));
};
