// Split PDF offline: a page range of an uploaded PDF downloads as a PDF with only those pages.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/split-pdf`);
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('five.pdf', await makePdf(5), 'application/pdf'));
    await page.getByPlaceholder('e.g. 1-5, 8, 11-').fill('2-4');
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 30000 }),
        page.getByRole('button', { name: 'Split PDF' }).click(),
    ]);
    const part = await PDFDocument.load(await readFile(await download.path()));
    check(
        'split part has pages 2-4 only',
        part.getPageCount() === 3,
        `${part.getPageCount()} pages, ${download.suggestedFilename()}`,
    );
}
