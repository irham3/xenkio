// Word Counter offline: exact stats, then a 1 MB paste must not freeze the page.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/word-counter`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    const input = page.locator('#word-counter-input');
    const stat = (label) => page.locator(`div:has(> dt:text-is("${label}")) > dd`);

    await input.fill("Don't stop. 👨‍👩‍👧 café!");
    await page.waitForFunction(() => document.body.innerText.includes('Characters'));
    check('words', (await stat('Words').innerText()) === '3', await stat('Words').innerText());
    check(
        'graphemes count as one character',
        (await stat('Characters').innerText()) === '19',
        await stat('Characters').innerText(),
    );

    const lines = 40_000;
    const big = 'lorem ipsum dolor sit amet\n'.repeat(lines);
    const started = Date.now();
    await input.evaluate((el, value) => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }, big);
    await page.waitForFunction(
        (n) => document.querySelector('dt + dd')?.textContent?.replace(/\D/g, '') === String(n),
        lines * 5,
        { timeout: 20_000 },
    );
    check('1 MB text counted', true, `${Date.now() - started} ms`);
    const responsive = Date.now();
    await page.evaluate(() => 1);
    check('page stays responsive after 1 MB', Date.now() - responsive < 2000);
};
