// JSON Formatter works offline and keeps integers beyond 2^53 exact.
import { goOffline } from '../offline-ready.mjs';

const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/json-formatter`);
    await goOffline(context, page);

    await page.getByPlaceholder(/Paste JSON/).fill('{"id":12345678901234567890,"pi":1.00000000000000000001}');
    await page.getByText('Valid.').waitFor({ timeout: 5000 });
    const text = await page.locator('.tool-sheet').innerText();
    check('big integer keeps every digit', text.includes('12345678901234567890'));
    check('long decimal keeps every digit', text.includes('1.00000000000000000001'));

    await page.getByPlaceholder(/Paste JSON/).fill('{"a":1,}');
    await page.getByRole('alert').filter({ hasText: 'line' }).waitFor({ timeout: 5000 });
    check('reports the syntax error position', /line 1, column/.test(await page.locator('body').innerText()));
};

export default flow;
