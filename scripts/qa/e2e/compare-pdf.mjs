// Compare PDF offline: two PDFs with different text and page counts report differences on all 3 pages.
import { makePdf, upload, warmTool } from '../pdf-fixtures.mjs';
import { goOffline } from '../offline-ready.mjs';

export default async function flow({ page, context, origin, check }) {
    await warmTool(page, `${origin}/tools/compare-pdf`);
    await goOffline(context, page);

    const input = page.locator('input[type=file]');
    await input.first().setInputFiles(upload('alpha.pdf', await makePdf(2, 'Alpha'), 'application/pdf'));
    await page.getByRole('button', { name: 'Remove alpha.pdf' }).waitFor();
    await input.first().setInputFiles(upload('beta.pdf', await makePdf(3, 'Beta'), 'application/pdf'));
    await page.getByRole('button', { name: 'Compare PDFs' }).click();
    await page.getByText(/Page 1 of 3 \(3 with differences\)/).waitFor({ timeout: 30000 });
    check('all 3 pages (one only in B) report differences', true);
    check('a changed-pixel percentage is shown', /[1-9][\d.]*% changed/.test(await page.locator('main').innerText()));
}
