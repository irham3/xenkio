// Sign PDF offline: a typed signature is placed on page 1 and the downloaded PDF carries it as an image.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/sign-pdf`);
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('contract.pdf', await makePdf(2), 'application/pdf'));
    await page.getByText('Type', { exact: true }).first().click();
    await page.getByPlaceholder('Signature text...').fill('Jane Doe');
    await page.getByRole('button', { name: 'Use text signature' }).click();
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 30000 }),
        page.getByRole('button', { name: 'Sign and download PDF' }).click(),
    ]);
    const bytes = await readFile(await download.path());
    const pdf = await PDFDocument.load(bytes);
    check('both pages kept', pdf.getPageCount() === 2);
    check(
        'signature image embedded',
        Buffer.from(bytes).includes('/Subtype/Image') || Buffer.from(bytes).includes('/Subtype /Image'),
    );
}
