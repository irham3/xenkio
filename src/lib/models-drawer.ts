/** Opens the Models drawer from any page. The drawer itself lives in the navigation bar. */
const EVENT = 'xenkio:models';

export const openModelsDrawer = () => window.dispatchEvent(new Event(EVENT));

export function onModelsDrawer(open: () => void): () => void {
    window.addEventListener(EVENT, open);
    return () => window.removeEventListener(EVENT, open);
}
