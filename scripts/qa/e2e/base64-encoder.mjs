// Base64 Encoder works offline: encodes to RFC 4648 text and decodes URL-safe input back.
const shown = (locator) =>
    locator.waitFor({ timeout: 5000 }).then(
        () => true,
        () => false,
    );

const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/base64-encoder`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    await page.locator('textarea').first().fill('héllo 👋');
    await page.getByRole('button', { name: 'Encode to Base64' }).click();
    check('encodes UTF-8', await shown(page.getByText('aMOpbGxvIPCfkYs=', { exact: true })));

    await page.getByRole('tab', { name: 'Decode', exact: true }).click();
    await page.locator('textarea').first().fill('aMOpbGxvIPCfkYs');
    await page.getByRole('button', { name: 'Decode from Base64' }).click();
    check('decodes unpadded input', await shown(page.getByText('héllo 👋', { exact: true })));

    await page.locator('textarea').first().fill('@@@');
    await page.getByRole('button', { name: 'Decode from Base64' }).click();
    check('rejects invalid Base64', await shown(page.getByText('Invalid Base64 string')));
};

export default flow;
