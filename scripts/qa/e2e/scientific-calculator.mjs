// Scientific Calculator offline: keyboard input is parsed by the built-in evaluator.
const flow = async ({ page, context, origin, check }) => {
    const url = `${origin}/tools/scientific-calculator`;
    await page.goto(url);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();
    await page.locator('button[aria-label="Copy result"]').waitFor();

    const shows = async (keys, expected) => {
        await page.keyboard.press('Escape');
        await page.keyboard.type(keys);
        await page.keyboard.press('Enter');
        const body = await page.locator('body').innerText();
        check(`${keys} = ${expected}`, new RegExp(`(^|\\n)${expected}(\\n|$)`).test(body));
    };
    await shows('2+3*4', '14');
    await shows('2^10', '1024');
    await page.keyboard.press('Escape');
    await page.keyboard.type('1/0');
    await page.keyboard.press('Enter');
    check('1/0 reports an error', (await page.locator('body').innerText()).includes('Cannot divide by zero'));
};

export default flow;
