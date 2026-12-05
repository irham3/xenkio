// ZIP Extractor offline: a single file inside an uploaded archive downloads with its exact content.
import { readFile } from 'node:fs/promises';
import { makeZip, upload } from '../pdf-fixtures.mjs';

export default async function flow({ page, context, origin, check }) {
    await page.goto(`${origin}/tools/zip-extractor`);
    await page.waitForTimeout(3000);
    await context.setOffline(true);
    await page.reload();

    const zip = await makeZip({ 'notes/Résumé ünïcode.txt': 'héllo wörld', 'plain.txt': 'plain' });
    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('archive.zip', zip, 'application/zip'));
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: /^Download .*ünïcode/ }).click(),
    ]);
    check('unicode name kept', download.suggestedFilename() === 'Résumé ünïcode.txt', download.suggestedFilename());
    check('content is exact', (await readFile(await download.path(), 'utf8')) === 'héllo wörld');
}
