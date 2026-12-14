// Stamp PDF offline: an Approved stamp added to page 1 lands in the downloaded PDF as an image.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/stamp-pdf`);
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('memo.pdf', await makePdf(2), 'application/pdf'));
    await page.getByRole('button', { name: /^Approved/ }).click();
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 30000 }),
        page.getByRole('button', { name: 'Download', exact: true }).click(),
    ]);
    const bytes = await readFile(await download.path());
    const pdf = await PDFDocument.load(bytes);
    check('both pages kept', pdf.getPageCount() === 2);
    check(
        'stamp image embedded',
        Buffer.from(bytes).includes('/Subtype/Image') || Buffer.from(bytes).includes('/Subtype /Image'),
    );
}
