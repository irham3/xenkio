export interface Variable {
    name: string;
    value: string;
}

/**
 * The lines `getvar:all` answers with, such as `product: sunfish` or `partition-size:boot_a: 0x4000000`.
 * The name can contain colons, so the value starts at the last ": ".
 */
export function parseVariables(text: string): Variable[] {
    return text.split('\n').flatMap((line) => {
        const clean = line.replace(/^\(bootloader\)\s*/, '').trim();
        const split = clean.lastIndexOf(': ');
        if (split <= 0) return [];
        return [{ name: clean.slice(0, split), value: clean.slice(split + 2).trim() }];
    });
}

/** Partition names are letters, digits, dashes and underscores; anything else could be read as a command. */
export const isPartitionName = (name: string) => /^[A-Za-z0-9_-]{1,36}$/.test(name);

/** What the user has to type before a partition is written. */
export const flashPhrase = (partition: string) => `flash ${partition}`;

/** The charge percentage in the output of `dumpsys battery`. */
export function batteryLevel(dumpsys: string): number | null {
    const level = /^\s*level:\s*(\d+)/m.exec(dumpsys);
    return level ? Number(level[1]) : null;
}

/** Where a file pushed to a folder lands. A path that does not end in a slash is taken as the file itself. */
export const remoteTarget = (path: string, fileName: string) => (path.endsWith('/') ? `${path}${fileName}` : path);

export const baseName = (path: string) => path.split('/').filter(Boolean).pop() ?? 'file';

/** A sentence a person can act on for the errors USB connections usually fail with. */
export function connectionError(error: unknown): string {
    const name = error instanceof Error ? error.name : '';
    const message = error instanceof Error ? error.message : String(error);
    if (name === 'NotFoundError') return 'No device was chosen.';
    if (name === 'DeviceBusyError' || /unable to claim|in use/i.test(message)) {
        return 'Another program is using the device. Close Android Studio and run "adb kill-server", then connect again.';
    }
    return message;
}
