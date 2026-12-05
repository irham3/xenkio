// Image Converter offline: PNG in, JPG download out, decoded in the browser with the network off.
import { makePng } from '../png.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/image-converter`);
    const source = { name: 'tëst café.png', mimeType: 'image/png', buffer: makePng(80, 60) };
    const convert = page.getByRole('button', { name: 'Convert images' });
    // The conversion code loads on first use and is saved then, so convert once while online.
    await page.locator('input[type=file]').first().setInputFiles(source);
    await Promise.all([page.waitForEvent('download', { timeout: 15_000 }), convert.click()]);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    await page.locator('input[type=file]').first().setInputFiles(source);
    await convert.waitFor({ timeout: 10_000 });
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15_000 }), convert.click()]);
    check(
        'downloads a jpg named after the source',
        download.suggestedFilename() === 'tëst café.jpg',
        download.suggestedFilename(),
    );
    const bytes = Buffer.concat(await (await download.createReadStream()).toArray());
    check('output is a JPEG', bytes[0] === 0xff && bytes[1] === 0xd8);
};
