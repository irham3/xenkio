// Base64 Encoder works offline: encodes to RFC 4648 text and decodes URL-safe input back.
import { goOffline } from '../offline-ready.mjs';

const shown = (locator) =>
    locator.waitFor({ timeout: 5000 }).then(
        () => true,
        () => false,
    );

const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/base64-encoder`);
    await goOffline(context, page);

    await page.locator('textarea').first().fill('héllo 👋');
    check('encodes UTF-8', await shown(page.getByText('aMOpbGxvIPCfkYs=', { exact: true })));

    await page.getByRole('radio', { name: 'Decode', exact: true }).check();
    await page.locator('textarea').first().fill('aMOpbGxvIPCfkYs');
    check('decodes unpadded input', await shown(page.getByText('héllo 👋', { exact: true })));

    await page.locator('textarea').first().fill('@@@');
    check('rejects invalid Base64', await shown(page.getByText('Invalid Base64 string')));
};

export default flow;
