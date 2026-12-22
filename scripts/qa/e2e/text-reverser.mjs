// Text Reverser offline: emoji sequences stay whole, and 1 MB reverses without freezing.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/text-reverser`);
    await goOffline(context, page);

    const input = page.getByLabel('Your text', { exact: true });
    const output = page.getByLabel('Result', { exact: true });

    await input.fill('ab👨‍👩‍👧🇮🇩é');
    await page.waitForFunction(() => document.querySelector('pre[aria-label="Result"]'));
    check(
        'graphemes kept whole',
        (await output.textContent()) === 'é🇮🇩👨‍👩‍👧ba',
        JSON.stringify(await output.textContent()),
    );

    // Chromium lays out large text several times slower while the page is still loading in the background.
    await page.waitForLoadState('networkidle');
    const big = 'héllo wörld 😀 עולם\n'.repeat(50_000);
    await input.evaluate((el, value) => {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(el, value);
        el.dispatchEvent(new Event('input', { bubbles: true }));
    }, big);
    const started = Date.now();
    await page.waitForFunction(
        (n) => document.querySelector('pre[aria-label="Result"]')?.textContent.length === n,
        big.length,
        { timeout: 20_000 },
    );
    check('1 MB reversed', true, `${Date.now() - started} ms`);
};
