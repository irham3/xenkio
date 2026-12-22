// Image to PDF offline: two uploaded PNGs become one PDF with a page each, turned as asked.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makePng, upload } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    await page.goto(`${origin}/tools/image-to-pdf`);
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles([
            upload('red.png', makePng(40, 30, [200, 40, 40]), 'image/png'),
            upload('blue.png', makePng(30, 40, [40, 40, 200]), 'image/png'),
        ]);
    await page.getByRole('button', { name: 'Actions for red.png', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Rotate' }).click();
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
    const { width, height } = pdf.getPage(0).getSize();
    check('the turned image is saved upright', width === 30 && height === 40, `${width} x ${height}`);
}
