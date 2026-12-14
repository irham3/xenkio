// DNS lookup offline: needs the internet, so it must say so and stay usable instead of hanging.
import { goOffline } from '../offline-ready.mjs';

export default async ({ page, context, origin, check }) => {
    await page.goto(`${origin}/tools/dns-lookup`);
    await goOffline(context, page);
    await page.getByPlaceholder(/example\.com/).fill('example.com');
    await page
        .getByRole('button', { name: /Look ?up/i })
        .first()
        .click();
    const alert = page.getByRole('alert').filter({ hasText: /./ }).first();
    await alert.waitFor({ timeout: 15000 });
    check('shows an offline message', /could not reach/i.test(await alert.innerText()));
    check(
        'button is usable again',
        await page
            .getByRole('button', { name: /Look ?up/i })
            .first()
            .isEnabled(),
    );
};
