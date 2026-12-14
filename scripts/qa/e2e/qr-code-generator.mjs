// QR Code Generator offline: encode text and download a full-size PNG.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/qr-code-generator`);
    await goOffline(context, page);
    await page.getByPlaceholder('Enter text or URL').fill('https://example.com/halo?x=1');
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 15_000 }),
        page.getByRole('button', { name: 'PNG', exact: true }).click(),
    ]);
    const bytes = Buffer.concat(await (await download.createReadStream()).toArray());
    check('downloads a PNG', bytes.subarray(1, 4).toString() === 'PNG');
    check('PNG is print size', bytes.readUInt32BE(16) >= 512, String(bytes.readUInt32BE(16)));
};
