// Discount Calculator offline: percent off plus tax, computed in whole cents.
const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/discount-calculator`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    await page.locator('#discount-price').fill('19.99');
    await page.locator('#discount-value').fill('15');
    await page.getByRole('button', { name: /Additional discount/ }).click();
    await page.locator('#discount-additional').fill('10');
    await page.locator('#discount-tax').fill('8.25');
    const body = await page.locator('body').innerText();
    // 1999 - 300 - 170 = 1529 cents, plus 126 tax = 16.55
    check('final price 16.55', body.includes('16.55'));
    check('total savings 4.70', body.includes('4.70'));
};

export default flow;
