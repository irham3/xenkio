import { useCallback, useEffect, useState } from 'react';

/** Shows a value for a while. A new one restarts the wait; `cancel` drops the pending reset. */
export function createFlash<T>(set: (value: T | null) => void, ms: number) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = () => clearTimeout(timer);
    const show = (value: T) => {
        cancel();
        set(value);
        timer = setTimeout(() => set(null), ms);
    };
    return { show, cancel };
}

/** State that goes back to null by itself, such as a "Copied" mark. */
export function useFlash<T>(ms = 2000): [T | null, (value: T) => void] {
    const [value, setValue] = useState<T | null>(null);
    const [flash] = useState(() => createFlash<T>(setValue, ms));
    useEffect(() => flash.cancel, [flash]);
    const show = useCallback((next: T) => flash.show(next), [flash]);
    return [value, show];
}
