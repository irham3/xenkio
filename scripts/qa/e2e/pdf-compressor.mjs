// PDF Compressor offline: an uncompressed PDF comes back smaller and still opens with its page.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makeBulkyPdf, upload } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    const input = await makeBulkyPdf();
    await page.goto(`${origin}/tools/pdf-compressor`);
    await goOffline(context, page);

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

    await page.getByText('Advanced', { exact: true }).click();
    const target = page.getByLabel('Get under (MB)');
    // A click waits for the fold to finish opening; typing alone does not.
    await target.click();
    await target.pressSequentially('0.05');
    check('target keeps the zeros typed into it', (await target.inputValue()) === '0.05');
    await page.getByRole('button', { name: 'Reset to defaults' }).click();
    check('reset clears the target', (await target.inputValue()) === '');
}
