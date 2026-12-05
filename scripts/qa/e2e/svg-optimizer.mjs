// SVG Optimizer offline: paste a bloated SVG, optimise it, and get a smaller download.
export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/svg-optimizer`);
    const svg = `<?xml version="1.0"?>\n<!-- drop me -->\n<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><metadata>junk</metadata><rect x="0.000" y="0.000" width="100.000" height="100.000" fill="#ff0000"/></svg>`;
    const input = page.locator('textarea').first();
    const optimize = page.getByRole('button', { name: 'Optimize SVG' });
    // Only open the page online: its own code (SVGO) must already be saved, so the first use works offline.
    await page.waitForTimeout(6000);
    await context.setOffline(true);
    await page.reload();
    await input.fill(svg);
    await optimize.click();
    const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 15_000 }),
        page.getByRole('button', { name: 'Download' }).first().click(),
    ]);
    const text = Buffer.concat(await (await download.createReadStream()).toArray()).toString();
    check(
        'output is smaller and has no comment or metadata',
        text.length < svg.length && !text.includes('drop me') && !text.includes('metadata'),
        `${text.length} < ${svg.length}`,
    );
};
