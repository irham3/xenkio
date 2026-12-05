// IPv4 Subnet Calculator offline: /26 block boundaries and the /31 special case.
const flow = async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/ipv4-subnet-calculator`);
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.reload();

    await page.locator('#ipv4-address').fill('192.168.1.100');
    await page.locator('#cidr-prefix').fill('26');
    let body = await page.locator('body').innerText();
    check(
        '/26 network and broadcast',
        body.includes('192.168.1.64') && body.includes('192.168.1.127'),
        '192.168.1.64 to .127',
    );
    check('/26 has 62 usable hosts', /(^|\n)62(\n|$)/.test(body));

    await page.locator('#ipv4-address').fill('10.0.0.1');
    await page.locator('#cidr-prefix').fill('31');
    body = await page.locator('body').innerText();
    check('/31 has no broadcast', body.includes('No broadcast on a /31'));

    await page.locator('#ipv4-address').fill('300.1.1.1');
    check('invalid address is flagged', await page.locator('[role="alert"]').first().isVisible());
};

export default flow;
