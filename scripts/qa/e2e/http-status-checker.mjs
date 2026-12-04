// HTTP status checker offline: shows an error instead of hanging.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/http-status-checker`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    await page.getByPlaceholder(/example\.com/).fill('https://example.com');
    await page.getByRole('button', { name: /Check/i }).first().click();
    const alert = page.getByRole('alert').filter({ hasText: /./ }).first();
    await alert.waitFor({ timeout: 20000 });
    check('shows an error message', (await alert.innerText()).length > 10);
};
