// JSON Formatter works offline and keeps integers beyond 2^53 exact.
const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/json-formatter`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    await page.getByPlaceholder(/Paste JSON/).fill('{"id":12345678901234567890,"pi":1.00000000000000000001}');
    await page.getByRole('button', { name: 'Apply formatting' }).click();
    const text = await page.locator('body').innerText();
    check('big integer keeps every digit', text.includes('12345678901234567890'));
    check('long decimal keeps every digit', text.includes('1.00000000000000000001'));

    await page.getByPlaceholder(/Paste JSON/).fill('{"a":1,}');
    await page.getByRole('button', { name: 'Apply formatting' }).click();
    check('reports the syntax error position', /line 1, column/.test(await page.locator('body').innerText()));
};

export default flow;
