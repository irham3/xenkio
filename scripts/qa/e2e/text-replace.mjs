// Text Replace offline: regex characters stay literal in plain mode, the worker runs offline,
// and a catastrophic pattern is stopped instead of freezing the tab.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/text-replace`);
    // The replace worker is only saved once it has run, so run it once while online.
    await page.locator('#replace-input').fill('x');
    await page.locator('#search-text').fill('x');
    await page.locator('#replace-text').fill('y');
    await page.waitForFunction(() => document.querySelector('#replace-output')?.textContent === 'y');
    await goOffline(context, page);

    const input = page.locator('#replace-input');
    const output = page.locator('#replace-output');

    await input.fill('a.b(c) $1 axb(c)');
    await page.locator('#search-text').fill('a.b(c)');
    await page.locator('#replace-text').fill('$&');
    await page.waitForFunction(() => document.querySelector('#replace-output')?.textContent.includes('axb'));
    check(
        'plain mode is literal',
        (await output.textContent()) === '$& $1 axb(c)',
        JSON.stringify(await output.textContent()),
    );

    const big = 'foo bar baz\n'.repeat(90_000);
    // fill() types a 1 MB string so slowly in Chromium (quadratic) that it times out on any textarea; set the value directly.
    await input.evaluate((el, value) => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }, big);
    await page.locator('#search-text').fill('bar');
    await page.locator('#replace-text').fill('qux');
    await page.waitForFunction(
        () => document.querySelector('#replace-output')?.textContent.includes('foo qux baz'),
        null,
        {
            timeout: 20_000,
        },
    );
    check('1 MB replaced', (await output.textContent()).length === big.length);

    await page.getByRole('radio', { name: 'Use regex' }).click();
    await input.fill(`${'a'.repeat(40)}!`);
    await page.locator('#search-text').fill('(a+)+$');
    await page.getByRole('alert').waitFor({ timeout: 10_000 });
    check('catastrophic regex is stopped', true);
};
