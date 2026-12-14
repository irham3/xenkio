// PDF Reader offline: an uploaded PDF renders its text on a canvas and next page moves on.
import { makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

const inkPixels = (page) =>
    page.evaluate(() => {
        const canvas = document.querySelector('main canvas');
        const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        let dark = 0;
        for (let i = 0; i < data.length; i += 4) if (data[i] < 100 && data[i + 3] > 0) dark++;
        return dark;
    });

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/pdf-reader`);
    await goOffline(context, page);

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('three.pdf', await makePdf(3), 'application/pdf'));
    await page.getByLabel('Page 1', { exact: true }).waitFor({ timeout: 30000 });
    await page.waitForFunction(() => document.querySelector('main canvas')?.width > 0);
    await page.waitForTimeout(1000);
    check('page text is drawn on the canvas', (await inkPixels(page)) > 100);

    await page.getByRole('button', { name: 'Next page' }).click();
    await page.getByLabel('Page 2', { exact: true }).waitFor({ timeout: 15000 });
    check(
        'next page moves to page 2 of 3',
        (await page.getByLabel('Current page').inputValue()) === '2' &&
            /\b3\b/.test(await page.locator('main').innerText()),
    );
}
