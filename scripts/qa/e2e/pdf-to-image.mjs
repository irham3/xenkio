// PDF to Image offline: every page of an uploaded PDF becomes a PNG inside the downloaded ZIP.
import { readFile } from 'node:fs/promises';
import JSZip from 'jszip';
import { makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/pdf-to-image`);
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('three.pdf', await makePdf(3), 'application/pdf'));
    await page.getByRole('button', { name: 'png', exact: true }).click();
    await page.getByRole('button', { name: 'Convert 1 file' }).click();
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 30000 }),
        page.getByRole('button', { name: 'Download all (ZIP)' }).click(),
    ]);
    const zip = await JSZip.loadAsync(await readFile(await download.path()));
    const names = Object.keys(zip.files).sort();
    check(
        'ZIP holds one image per page',
        names.length === 3 && names.every((name) => name.endsWith('.png')),
        names.join(', '),
    );
    const header = await zip.files[names[0]].async('uint8array');
    check('image is a real PNG', header[0] === 0x89 && header[1] === 0x50 && header.length > 200);
}
