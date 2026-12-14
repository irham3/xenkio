// Goes offline only once the app has finished saving the open page. It does that in the background after
// the first visit (src/components/shared/pwa-register.tsx), so a fixed wait loses the race on a slow runner.
export async function goOffline(context, page) {
    // Not waitForFunction: it takes the promise of an async predicate as true and returns at once.
    await page.evaluate(async () => {
        const saved = async () => {
            if (!navigator.serviceWorker.controller || !(await caches.match(location.href))) return false;
            const lists = await (await fetch('/offline-tools.json')).json();
            const urls = lists[location.pathname] ?? [];
            return (await Promise.all(urls.map((url) => caches.match(url)))).every(Boolean);
        };
        const deadline = Date.now() + 30_000;
        while (!(await saved())) {
            if (Date.now() > deadline) throw new Error('The page was not saved for offline use in 30 s');
            await new Promise((resolve) => setTimeout(resolve, 250));
        }
    });
    await context.setOffline(true);
    await page.reload();
    // Text typed before React has taken over the controls never reaches its state.
    // Hidden inputs are left out: the Turnstile script adds its own, which React does not own.
    await page.waitForFunction(() => {
        const controls = [...document.querySelectorAll('main :is(button, input:not([type=hidden]), textarea, select)')];
        return (
            controls.length > 0 &&
            controls.every((control) => Object.keys(control).some((key) => key.startsWith('__reactProps')))
        );
    });
}
