// Text Sorter offline: sorts lines, then 100k lines (1 MB) without freezing.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/text-sorter`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    const input = page.getByLabel('Input text');
    const output = page.getByLabel('Sorted output');
    const sort = page.getByRole('button', { name: 'Sort', exact: true });

    await input.fill('banana\ncherry\napple');
    await sort.click();
    check(
        'sorted',
        (await output.inputValue()).trim() === 'apple\nbanana\ncherry',
        JSON.stringify(await output.inputValue()),
    );

    const rows = Array.from({ length: 100_000 }, (_, i) => `line ${(i * 7919) % 100_003}`);
    await input.evaluate((el, value) => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }, rows.join('\n'));
    const started = Date.now();
    await sort.click();
    await page.waitForFunction(
        () => document.querySelector('textarea[aria-label="Sorted output"]')?.value.startsWith('line 0\n'),
        null,
        { timeout: 30_000 },
    );
    const sorted = (await output.inputValue()).trim().split('\n');
    check('100k lines sorted', sorted.length === 100_000 && sorted[1] === 'line 1', `${Date.now() - started} ms`);
};
