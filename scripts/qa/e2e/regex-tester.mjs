// Regex Tester works offline and survives catastrophic backtracking (the worker is stopped).
const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/regex-tester`);
    // The matching worker is only saved once it has run, so run it once while online.
    await page.getByPlaceholder('Enter regex pattern...').fill('x');
    await page.getByText('Results').first().waitFor();
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    await page.getByPlaceholder('Enter regex pattern...').fill('\\d+');
    await page.getByPlaceholder('Enter text to test against...').fill('a1 b22 c333');
    await page.getByText('matches found').waitFor({ timeout: 5000 });
    check('counts matches', /3\s*matches found/.test(await page.locator('body').innerText()));

    await page.getByPlaceholder('Enter regex pattern...').fill('(a+)+$');
    await page.getByPlaceholder('Enter text to test against...').fill(`${'a'.repeat(40)}!`);
    check('stops catastrophic backtracking', await page.getByText(/Stopped after/).waitFor({ timeout: 10_000 }).then(() => true, () => false));
    check('page stays responsive', await page.evaluate(() => new Promise((resolve) => setTimeout(() => resolve(true), 50))));
};

export default flow;
