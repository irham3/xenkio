// Image to Base64 offline: upload a PNG and see its data URL snippet.
import { makePng } from '../png.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/image-to-base64`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles({ name: 'pixel.png', mimeType: 'image/png', buffer: makePng(32, 32) });
    check(
        'shows the encoded size',
        await page
            .getByText(/[\d,]+ characters/)
            .first()
            .waitFor({ timeout: 10_000 })
            .then(
                () => true,
                () => false,
            ),
    );
};
