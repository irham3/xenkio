// Word to PDF offline: an uploaded .docx converts to a downloadable PDF with at least one page.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makeDocx, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/word-to-pdf`);
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('letter.docx', await makeDocx(['Dear reader,', 'Ünïcode body text.']), DOCX));
    await page.getByRole('button', { name: 'Convert to PDF' }).click();
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 60000 }),
        page.getByRole('button', { name: /^Download/ }).click(),
    ]);
    const bytes = await readFile(await download.path());
    const pdf = await PDFDocument.load(bytes);
    check('result is a PDF with a page', pdf.getPageCount() >= 1, download.suggestedFilename());
    const size = pdf.getPage(0).getSize();
    check(
        'page is A4-sized',
        Math.abs(size.width - 595) < 5 && Math.abs(size.height - 842) < 5,
        `${size.width.toFixed(0)}x${size.height.toFixed(0)}`,
    );
}
