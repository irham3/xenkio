// Offline smoke flow for Case Converter: page loads with the network off and accepts input.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/case-converter`);
    await goOffline(context, page);
    await page.locator('textarea').first().fill('hello world');
    check('page loads offline', await page.locator('h1').first().isVisible());
};
