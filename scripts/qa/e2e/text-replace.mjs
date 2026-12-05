// Text Replace offline: regex characters stay literal in plain mode, the worker runs offline,
// and a catastrophic pattern is stopped instead of freezing the tab.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/text-replace`);
    // The replace worker is only saved once it has run, so run it once while online.
    await page.locator('#replace-input').fill('x');
    await page.locator('#search-text').fill('x');
    await page.locator('#replace-text').fill('y');
    await page.getByRole('button', { name: 'Replace', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('#replace-output')?.value === 'y');
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    const input = page.locator('#replace-input');
    const output = page.locator('#replace-output');
    const replace = page.getByRole('button', { name: 'Replace', exact: true });

    await input.fill('a.b(c) $1 axb(c)');
    await page.locator('#search-text').fill('a.b(c)');
    await page.locator('#replace-text').fill('$&');
    await replace.click();
    await page.waitForFunction(() => document.querySelector('#replace-output')?.value.length > 0);
    check(
        'plain mode is literal',
        (await output.inputValue()) === '$& $1 axb(c)',
        JSON.stringify(await output.inputValue()),
    );

    const big = 'foo bar baz\n'.repeat(90_000);
    // fill() types a 1 MB string so slowly in Chromium (quadratic) that it times out on any textarea; set the value directly.
    await input.evaluate((el, value) => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }, big);
    await page.locator('#search-text').fill('bar');
    await page.locator('#replace-text').fill('qux');
    await replace.click();
    await page.waitForFunction(() => document.querySelector('#replace-output')?.value.includes('foo qux baz'), null, {
        timeout: 20_000,
    });
    check('1 MB replaced', (await output.inputValue()).length === big.length);

    await page.getByRole('button', { name: 'Use regex' }).click();
    await input.fill(`${'a'.repeat(40)}!`);
    await page.locator('#search-text').fill('(a+)+$');
    await replace.click();
    await page.getByRole('alert').waitFor({ timeout: 10_000 });
    check('catastrophic regex is stopped', true);
};
