// Image Steganography offline: hide a message in a PNG, then reveal it from the downloaded file.
import { makePng } from '../png.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/image-steganography`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    const secret = 'rahasia ñ 🌏';
    await page
        .locator('#steg-upload')
        .setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: makePng(120, 120) });
    await page.getByPlaceholder('Message to hide').fill(secret);
    await page.getByRole('button', { name: 'Hide message in image' }).click();
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 15_000 }),
        page.getByRole('button', { name: 'Download image' }).click(),
    ]);
    const buffer = Buffer.concat(await (await download.createReadStream()).toArray());
    check('hidden image is a PNG', buffer.subarray(1, 4).toString() === 'PNG');

    await page.getByRole('tab', { name: 'Reveal message' }).click();
    await page.locator('#steg-upload').setInputFiles({ name: 'hidden.png', mimeType: 'image/png', buffer });
    await page.getByRole('button', { name: 'Reveal hidden message' }).click();
    check(
        'reveals the same message',
        await page
            .getByText(secret)
            .first()
            .waitFor({ timeout: 10_000 })
            .then(
                () => true,
                () => false,
            ),
    );
};
