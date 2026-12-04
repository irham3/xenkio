// Link shortener offline: says v.gd cannot be reached.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/link-shortener`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    await page.getByPlaceholder(/example\.com\/path/).fill('https://example.com/a');
    await page.getByRole('button', { name: 'Shorten URL' }).click();
    const alert = page.getByRole('alert').filter({ hasText: /./ }).first();
    await alert.waitFor({ timeout: 20000 });
    check('shows an offline message', /could not reach v\.gd/i.test(await alert.innerText()));
};
