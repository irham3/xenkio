// Crop PDF offline: a square crop preset shrinks every page's boxes in the downloaded PDF.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/crop-pdf`);
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('wide.pdf', await makePdf(2), 'application/pdf'));
    await page.getByLabel('Crop format').selectOption('square');
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 30000 }),
        page.getByRole('button', { name: 'Download cropped PDF' }).click(),
    ]);
    const pdf = await PDFDocument.load(await readFile(await download.path()));
    const { width, height } = pdf.getPage(0).getCropBox();
    check('every page kept', pdf.getPageCount() === 2);
    check(
        'page is cropped to a square inside the 300x200 original',
        Math.abs(width - height) < 1 && width < 300 && height < 200,
        `${width.toFixed(1)}x${height.toFixed(1)}`,
    );
}
