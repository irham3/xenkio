// Speed test offline: reports that speed.cloudflare.com cannot be reached and can be retried.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/speed-test`);
    await goOffline(context, page);
    await page.getByRole('button', { name: 'Start test' }).click();
    const alert = page.getByRole('alert').filter({ hasText: /./ }).first();
    await alert.waitFor({ timeout: 25000 });
    check('shows an offline message', /could not reach speed\.cloudflare\.com/i.test(await alert.innerText()));
    check('start button is back', await page.getByRole('button', { name: 'Start test' }).isVisible());
};
