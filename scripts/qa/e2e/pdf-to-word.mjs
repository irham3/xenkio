// PDF to Word offline: the Python converter is downloaded once while online, then a text PDF
// converts to a .docx whose body holds the PDF's text, with the network off.
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    const convert = page.getByRole('button', { name: 'Convert to Word' });
    await warmTool(page, `${origin}/tools/pdf-to-word`);
    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('warm.pdf', await makePdf(1), 'application/pdf'));
    await convert.waitFor({ timeout: 240000 });
    await page.waitForTimeout(3000); // let the OCR language data finish saving
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('report.pdf', await makePdf(2, 'Quarterly'), 'application/pdf'));
    await convert.waitFor({ timeout: 120000 });
    await convert.click();
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 120000 }),
        page.getByRole('button', { name: 'Download Word file' }).click({ timeout: 120000 }),
    ]);
    const docx = await JSZip.loadAsync(await readFile(await download.path()));
    const text = (await docx.file('word/document.xml').async('string')).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    check(
        'docx keeps the text of both pages',
        text.includes('Quarterly page 1') && text.includes('Quarterly page 2'),
        download.suggestedFilename(),
    );
}
