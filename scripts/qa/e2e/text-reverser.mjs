// Text Reverser offline: emoji sequences stay whole, and 1 MB reverses without freezing.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/text-reverser`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    const input = page.getByLabel('Input', { exact: true });
    const output = page.getByLabel('Output', { exact: true });
    const reverse = page.getByRole('button', { name: 'Reverse', exact: true });

    await input.fill('ab👨‍👩‍👧🇮🇩é');
    await reverse.click();
    check('graphemes kept whole', (await output.inputValue()) === 'é🇮🇩👨‍👩‍👧ba', JSON.stringify(await output.inputValue()));

    const big = 'héllo wörld 😀 עולם\n'.repeat(50_000);
    await input.evaluate((el, value) => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }, big);
    const started = Date.now();
    await reverse.click();
    await page.waitForFunction(
        (n) => document.querySelector('textarea[aria-label="Output"]')?.value.length === n,
        big.length,
        { timeout: 20_000 },
    );
    check('1 MB reversed', true, `${Date.now() - started} ms`);
};
