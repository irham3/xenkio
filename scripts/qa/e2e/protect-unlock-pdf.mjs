// Protect/Unlock PDF offline: protecting encrypts the file, unlocking with the password gives back its pages.
import { readFile } from 'node:fs/promises';
import { PDFDocument, makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/protect-unlock-pdf`);
    await goOffline(context, page);

    const input = page.locator('input[type=file]').first();
    await input.setInputFiles(upload('plain.pdf', await makePdf(2), 'application/pdf'));
    await page.getByPlaceholder('Enter a strong password').fill('s3cret-password');
    await page.getByRole('button', { name: 'Protect 1 file' }).click();
    const link = page.getByRole('button', { name: 'Download', exact: true });
    await link.waitFor({ timeout: 30000 });
    const [protectedDownload] = await Promise.all([page.waitForEvent('download'), link.click()]);
    const locked = await readFile(await protectedDownload.path());
    check('protected file is encrypted', locked.includes('/Encrypt') && !locked.includes('plain page 1'));

    await page.reload();
    await page.getByRole('button', { name: 'Unlock', exact: true }).click();
    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('locked.pdf', locked, 'application/pdf'));
    await page.locator('#password').fill('s3cret-password');
    await page.getByRole('button', { name: 'Unlock 1 file' }).click();
    const unlockLink = page.getByRole('button', { name: 'Download', exact: true });
    await unlockLink.waitFor({ timeout: 30000 });
    const [unlocked] = await Promise.all([page.waitForEvent('download'), unlockLink.click()]);
    const pdf = await PDFDocument.load(await readFile(await unlocked.path()));
    check('unlocked file opens with both pages', pdf.getPageCount() === 2);
}
