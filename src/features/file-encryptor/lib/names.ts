/** "a.txt", "a.txt" becomes "a.txt", "a (2).txt". */
export function uniqueNames(names: string[]): string[] {
    const taken = new Set<string>();
    return names.map((name) => {
        let candidate = name;
        for (let n = 2; taken.has(candidate.toLowerCase()); n++) candidate = numbered(name, n);
        taken.add(candidate.toLowerCase());
        return candidate;
    });
}

export function numbered(name: string, n: number): string {
    const dot = name.lastIndexOf('.');
    return dot > 0 ? `${name.slice(0, dot)} (${n})${name.slice(dot)}` : `${name} (${n})`;
}

export const encryptedName = (name: string) => `${name}.age`;

export const decryptedName = (name: string) => (/.\.age$/i.test(name) ? name.slice(0, -4) : `${name}.decrypted`);
