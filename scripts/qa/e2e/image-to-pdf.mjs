// Image to PDF offline: two uploaded PNGs become one PDF with a page each.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makePng, upload } from '../pdf-fixtures.mjs';

export default async function flow({ page, context, origin, check }) {
    await page.goto(`${origin}/tools/image-to-pdf`);
    await page.waitForTimeout(3000);
    await context.setOffline(true);
    await page.reload();

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles([
            upload('red.png', makePng(40, 30, [200, 40, 40]), 'image/png'),
            upload('blue.png', makePng(30, 40, [40, 40, 200]), 'image/png'),
        ]);
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 30000 }),
        page.getByRole('button', { name: 'Convert and download' }).click(),
    ]);
    const pdf = await PDFDocument.load(await readFile(await download.path()));
    check(
        'one page per image',
        pdf.getPageCount() === 2,
        `${pdf.getPageCount()} pages, ${download.suggestedFilename()}`,
    );
}
