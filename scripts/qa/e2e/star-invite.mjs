// The GitHub star invitation: shown after a saved result, and never before one.
import { makePdf, upload } from '../pdf-fixtures.mjs';

export default async function flow({ page, origin, check }) {
    await page.goto(`${origin}/tools/merge-pdf`);
    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles([
            upload('one.pdf', await makePdf(1, 'One'), 'application/pdf'),
            upload('two.pdf', await makePdf(1, 'Two'), 'application/pdf'),
        ]);
    const merge = page.getByRole('button', { name: 'Merge PDF' });
    await merge.waitFor();
    await page.waitForFunction(() => !document.body.innerText.includes('Reading files'), null, { timeout: 15000 });
    const invite = page.locator('[data-placement="star_invite"]');
    check('not shown before a result', (await invite.count()) === 0);

    await Promise.all([page.waitForEvent('download'), merge.click()]);
    await invite.waitFor({ timeout: 10000 });
    check('links to the repository', (await invite.getAttribute('href')) === 'https://github.com/irham3/xenkio');
}
