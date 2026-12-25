// Going from tool to tool through the Tools menu, which stays open behind the page change.
// Two elements sharing one transition name abort the animation with an uncaught InvalidStateError.
const TOOLS = ['merge-pdf', 'crop-pdf', 'organize-pdf'];

export default async ({ page, origin, check }) => {
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.goto(origin);
    for (const slug of TOOLS) {
        const link = page.locator(`#tools-folder a[href="/tools/${slug}"]`);
        await page.getByRole('button', { name: 'Tools', exact: true }).click();
        await link.click();
        await page.waitForURL(`**/tools/${slug}`);
        await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    }
    check('opens each tool from the menu', new URL(page.url()).pathname === `/tools/${TOOLS.at(-1)}`);
};
