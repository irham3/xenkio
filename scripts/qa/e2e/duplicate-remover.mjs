// Duplicate Remover offline: exact-case dedupe with trimming and NFC matching.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/duplicate-remover`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    await page.getByLabel('Input', { exact: true }).fill('Apple\n apple \nApple\n\nbanana\nbanana\ncafé\ncafe\u0301');
    await page.getByRole('button', { name: 'Remove duplicates' }).click();
    const output = page.getByLabel('Output', { exact: true });
    await page.waitForFunction(() => document.querySelector('textarea[aria-label="Output"]')?.value.length > 0);
    const lines = (await output.inputValue()).split('\n').join('|');
    check('duplicates removed', lines === 'Apple|apple||banana|café', lines);
};
