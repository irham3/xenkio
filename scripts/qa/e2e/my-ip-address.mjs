// My IP address offline: lookup fails with a message and a retry button.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/my-ip-address`);
    await goOffline(context, page);
    await page.getByRole('button', { name: /Show my IP address/ }).click();
    const alert = page.getByRole('alert').filter({ hasText: /./ }).first();
    await alert.waitFor({ timeout: 25000 });
    check('shows a could-not-reach message', /could not be reached/i.test(await alert.innerText()));
};
