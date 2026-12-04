// Contrast checker offline: the default pair is measured and a known pair gives the WCAG ratio.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/contrast-checker`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    const hex = (id, value) => page.locator(`[id="${id}"]`).fill(value);
    await hex('contrast-foreground', '#767676');
    await hex('contrast-background', '#FFFFFF');
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.waitForTimeout(300);
    const text = await page.locator('body').innerText();
    check('#767676 on white is 4.54:1', text.includes('4.54:1'));
};
