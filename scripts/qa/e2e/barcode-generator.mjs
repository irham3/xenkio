// Barcode Generator offline: type a value and download a PNG.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/barcode-generator`);
    await goOffline(context, page);
    await page.getByPlaceholder('Enter barcode value').fill('XENKIO-2026');
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 15_000 }),
        page.getByRole('button', { name: 'Download PNG' }).click(),
    ]);
    const bytes = Buffer.concat(await (await download.createReadStream()).toArray());
    check(
        'downloads a PNG barcode',
        bytes.subarray(1, 4).toString() === 'PNG' && download.suggestedFilename().endsWith('.png'),
        download.suggestedFilename(),
    );
};
