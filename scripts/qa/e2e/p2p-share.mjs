// P2P share offline: starting fails with a clear message within the timeout instead of hanging.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/p2p-share`);
    await goOffline(context, page);
    await page.getByRole('button', { name: /Start sharing/ }).click();
    const alert = page.getByRole('alert').filter({ hasText: /./ }).first();
    await alert.waitFor({ timeout: 25000 });
    check('says sharing needs the internet', /internet|PeerJS|library/i.test(await alert.innerText()));
};
