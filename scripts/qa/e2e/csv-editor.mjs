// CSV editor formats: TSV, JSON Lines and Excel with quotes, tabs inside fields and empty lines.
import { readFile } from 'node:fs/promises';
import * as XLSX from 'xlsx';

export default async ({ page, origin, check }) => {
    const url = `${origin}/tools/csv-editor`;
    await page.goto(url);
    await page
        .getByRole('button', { name: /^Download/ })
        .first()
        .click();
    await page
        .getByRole('dialog')
        .getByRole('button', { name: /^Download \(/ })
        .click();
    await page
        .getByText(/Saved, \d/)
        .first()
        .waitFor({ timeout: 90_000 });

    const exportAs = async (format) => {
        await page.getByText(format, { exact: true }).click();
        const [download] = await Promise.all([
            page.waitForEvent('download'),
            page.getByRole('button', { name: /^Export / }).click(),
        ]);
        return (await readFile(await download.path(), 'utf8')).trim();
    };
    const open = async (name, content) => {
        // A download or export is on screen before its leave guard is down. Navigating in that gap raises
        // "leave this page?", which Playwright dismisses, and the navigation aborts.
        await page.waitForFunction(() => !history.state?.xkLeaveGuard);
        await page.goto(url);
        const file = { name, mimeType: 'application/octet-stream', buffer: Buffer.from(content) };
        await page.locator('input[type=file]').first().setInputFiles(file);
        await page.getByRole('button', { name: /^Export / }).waitFor({ timeout: 30_000 });
    };
    const same = (name, got, want) => check(name, got === want, JSON.stringify(got));

    await open('t.tsv', 'name\tnote\nann\ta,b,c,d\n\nbob\t"tab\there"\ncat\t5" pipe\n');
    same(
        'TSV to JSON Lines',
        await exportAs('JSON Lines'),
        '{"name":"ann","note":"a,b,c,d"}\n{"name":"bob","note":"tab\\there"}\n{"name":"cat","note":"5\\" pipe"}',
    );

    await open('l.jsonl', '{"a":1,"b":"t\\ta \\"q\\""}\n\n{"a":2}\n');
    same('JSON Lines to TSV', await exportAs('TSV'), 'a\tb\r\n1\t"t\ta ""q"""\r\n2');

    const book = XLSX.utils.book_new();
    const sheet = (rows, name) => XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet(rows), name);
    sheet([['city', 'code'], ['Bogor', 1], [], ['Depok', 'x2']], 'First');
    sheet([['only'], ['second']], 'Second');
    await open('b.xlsx', XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }));
    const tables = page.getByRole('list', { name: 'Tables' }).getByRole('listitem');
    await tables.filter({ hasText: 'b_first' }).click();
    same(
        'first sheet, past the empty row',
        await exportAs('JSON Lines'),
        '{"city":"Bogor","code":"1"}\n{"city":null,"code":null}\n{"city":"Depok","code":"x2"}',
    );
    await tables.filter({ hasText: 'b_second' }).click();
    same('second sheet', await exportAs('JSON Lines'), '{"only":"second"}');
};
