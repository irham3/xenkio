// Document to Markdown offline: the Python converter is downloaded once while online, then a CSV
// converts to a Markdown table with the network off.
import { upload } from '../pdf-fixtures.mjs';

export default async function flow({ page, context, origin, check }) {
    const convert = page.getByRole('button', { name: 'Convert', exact: true });
    await page.goto(`${origin}/tools/doc-to-md`);
    await page.getByRole('button', { name: 'Download: Document engine, full (MarkItDown)' }).click();
    await page.getByRole('button', { name: 'Remove: Document engine, full (MarkItDown)' }).waitFor({ timeout: 240000 });
    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('warm.csv', 'a,b\n1,2\n', 'text/csv'));
    // Nothing downloads unasked: save the default (full) converter first.
    await page.getByRole('button', { name: 'Download: Document engine, full (MarkItDown)' }).click();
    await page.getByRole('button', { name: 'Remove: Document engine, full (MarkItDown)' }).waitFor({ timeout: 240000 });
    await convert.waitFor();
    await page.waitForFunction(() => !document.body.innerText.includes('Loading environment'), null, {
        timeout: 240000,
    });
    await page.waitForTimeout(2000);
    await context.setOffline(true);
    await page.reload();

    await page
        .locator('input[type=file]')
        .first()
        .setInputFiles(upload('people.csv', 'name,city\nAda,Zürich\nBo,Oslo\n', 'text/csv'));
    await page.waitForFunction(() => !document.body.innerText.includes('Loading environment'), null, {
        timeout: 120000,
    });
    await convert.click();
    const markdown = page.getByLabel('Markdown source');
    await markdown.waitFor({ timeout: 60000 });
    const text = await markdown.inputValue();
    check(
        'CSV became a Markdown table',
        /\|\s*name\s*\|\s*city\s*\|/.test(text) && /Zürich/.test(text),
        text.replace(/\n/g, ' / ').slice(0, 80),
    );
}
