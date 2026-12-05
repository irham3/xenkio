// Slug Generator offline: accents fold, other scripts survive, 1 MB does not freeze.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/slug-generator`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    const input = page.locator('#slug-input');
    const output = page.locator('#slug-output');

    const generate = page.getByRole('button', { name: 'Generate slug' });

    await input.fill('Crème Brûlée & Straße 😀');
    await generate.click();
    await page.waitForFunction(() => document.querySelector('#slug-output')?.textContent?.includes('strasse'));
    check('latin folded', (await output.innerText()) === 'creme-brulee-strasse', await output.innerText());

    await input.fill('Привет, мой мир!');
    await generate.click();
    await page.waitForFunction(() => document.querySelector('#slug-output')?.textContent?.includes('привет'));
    check('cyrillic kept', (await output.innerText()) === 'привет-мой-мир', await output.innerText());

    const started = Date.now();
    await input.fill('Hello Wörld '.repeat(90_000));
    await generate.click();
    await page.waitForFunction(
        () => (document.querySelector('#slug-output')?.textContent?.length ?? 0) > 1_000_000,
        null,
        { timeout: 20_000 },
    );
    check('1 MB slugged', true, `${Date.now() - started} ms`);
};
