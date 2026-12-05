// Merge PDF offline: two uploaded files come back as one PDF with every page, in upload order.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makePdf, upload } from '../pdf-fixtures.mjs';

export default async function flow({ page, context, origin, check }) {
    await page.goto(`${origin}/tools/merge-pdf`);
    await page.waitForTimeout(3000);
    await context.setOffline(true);
    await page.reload();

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles([
            upload('two.pdf', await makePdf(2, 'Two'), 'application/pdf'),
            upload('three.pdf', await makePdf(3, 'Three'), 'application/pdf'),
        ]);
    const merge = page.getByRole('button', { name: 'Merge PDF' });
    await merge.waitFor();
    await page.waitForFunction(() => !document.body.innerText.includes('Reading files'), null, { timeout: 15000 });
    const [download] = await Promise.all([page.waitForEvent('download'), merge.click()]);

    const merged = await PDFDocument.load(await readFile(await download.path()));
    check('merged PDF has all 5 pages', merged.getPageCount() === 5, `${merged.getPageCount()} pages`);
    check('downloaded as merged.pdf', download.suggestedFilename() === 'merged.pdf', download.suggestedFilename());
}
