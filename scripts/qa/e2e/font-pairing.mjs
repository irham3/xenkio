// Font Pairing offline: previews use bundled fonts, no Google Fonts request, and no failure notice.
export default async ({ page, context, origin, check }) => {
    const external = [];
    page.on(
        'request',
        (request) => /fonts\.(googleapis|gstatic)\.com/.test(request.url()) && external.push(request.url()),
    );
    await page.goto(`${origin}/tools/font-pairing`);
    await page.waitForTimeout(3000);
    await context.setOffline(true);
    await page.reload();
    await page.waitForTimeout(1500);

    const loaded = () =>
        page.evaluate(async () => {
            await document.fonts.ready;
            return [...document.fonts].filter((face) => face.status === 'loaded').length;
        });
    check('bundled font faces load offline', (await loaded()) > 0, `${await loaded()} faces`);
    check(
        'no Google Fonts link or request',
        external.length === 0 && (await page.locator('link[href*="googleapis"]').count()) === 0,
        external[0] ?? '',
    );
    check('no font failure notice', (await page.getByText('could not be loaded').count()) === 0);

    await page
        .getByRole('button', { name: /Luxury Brand/ })
        .first()
        .click();
    check(
        'selecting another pair works offline',
        (await page.getByText('Cormorant Garamond + Montserrat').count()) > 0,
    );
};
