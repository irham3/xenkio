// Link shortener offline: says the human check cannot load instead of staying silently disabled.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/link-shortener`);
    await goOffline(context, page);
    const alert = page.getByRole('alert').filter({ hasText: 'human check' });
    await alert.waitFor({ timeout: 20000 });
    check('shows an offline message', /internet connection/i.test(await alert.innerText()));
};
