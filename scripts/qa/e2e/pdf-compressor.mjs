// PDF Compressor offline: an uncompressed PDF comes back smaller and still opens with its page.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makeBulkyPdf, upload } from '../pdf-fixtures.mjs';

export default async function flow({ page, context, origin, check }) {
    const input = await makeBulkyPdf();
    await page.goto(`${origin}/tools/pdf-compressor`);
    await page.waitForTimeout(3000);
    await context.setOffline(true);
    await page.reload();

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('bulky.pdf', input, 'application/pdf'));
    await page.getByRole('button', { name: 'Compress 1 file' }).click();
    const link = page.getByRole('button', { name: 'Download', exact: true });
    await link.waitFor({ timeout: 30000 });
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    const output = await readFile(await download.path());
    const pdf = await PDFDocument.load(output);
    check('compressed PDF is smaller', output.length < input.length, `${input.length} -> ${output.length}`);
    check('compressed PDF keeps its page', pdf.getPageCount() === 1);
}
