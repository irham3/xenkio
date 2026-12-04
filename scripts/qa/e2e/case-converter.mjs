// Offline smoke flow for Case Converter: page loads with the network off and accepts input.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/case-converter`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    await page.locator('textarea').first().fill('hello world');
    check('page loads offline', await page.locator('h1').first().isVisible());
};
